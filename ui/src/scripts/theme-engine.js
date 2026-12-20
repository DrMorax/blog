import { updateFavicon } from "./favicon.js";

export const BASE_PALETTES = [
  "anemo",
  "geo",
  "electro",
  "dendro",
  "hydro",
  "pyro",
  "cryo",
];

export const SECRET_PALETTE = "abyss";
export const ELEMENT_PALETTES = [...BASE_PALETTES, SECRET_PALETTE];
export const PRESET_PALETTES = [
  "monochrome",
  "paper",
  "gruvbox",
  "nord",
  "catppuccin",
  "bubblegum",
  "phosphor",
  "synthwave",
  "matcha",
  "rose-pine",
  "tokyo-night",
  "solarized",
  "crimson",
  "kanagawa",
  "custom",
];
export const ALL_PALETTES = [...ELEMENT_PALETTES, ...PRESET_PALETTES];
export const DEFAULT_PALETTE = "bubblegum";

export const DEFAULT_CUSTOM_COLOR = "#e879f9";

export function normalizeHexColor(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const shortMatch = trimmed.match(/^#?([0-9a-f]{3})$/i);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const fullMatch = trimmed.match(/^#?([0-9a-f]{6})$/i);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }
  return null;
}

export function isElementPalette(palette) {
  return ELEMENT_PALETTES.includes(palette);
}

export function getPaletteCategory(palette) {
  return PRESET_PALETTES.includes(palette) ? "presets" : "elements";
}

const STORAGE_KEYS = {
  theme: "theme",
  palette: "palette",
  customColor: "custom-palette-color",
  abyssUnlocked: "abyss-unlocked",
  reactions: "discovered-reactions",
};

const BASE_REACTION_IDS = [
  "vaporize",
  "melt",
  "freeze",
  "overload",
  "electro-charged",
  "superconduct",
  "swirl",
  "crystallize",
  "burning",
  "bloom",
  "quicken",
];

const REACTIONS = {
  "hydro+pyro": {
    id: "vaporize",
    name: "Vaporize",
    flavor: "2x elemental heat - steam rises.",
    fx: "steam",
  },
  "cryo+pyro": {
    id: "melt",
    name: "Melt",
    flavor: "Frost meets fire.",
    fx: "ember",
  },
  "cryo+hydro": {
    id: "freeze",
    name: "Freeze",
    flavor: "Shattered stillness across the viewport.",
    fx: "freeze",
  },
  "electro+pyro": {
    id: "overload",
    name: "Overload",
    flavor: "Volatile discharge!",
    fx: "overload",
  },
  "electro+hydro": {
    id: "electro-charged",
    name: "Electro-Charged",
    flavor: "Static arcs across the DOM.",
    fx: "zap",
  },
  "cryo+electro": {
    id: "superconduct",
    name: "Superconduct",
    flavor: "Sub-zero shockwave.",
    fx: "superconduct",
  },
  "dendro+pyro": {
    id: "burning",
    name: "Burning",
    flavor: "Embers drift upwards.",
    fx: "ember",
  },
  "dendro+hydro": {
    id: "bloom",
    name: "Bloom",
    flavor: "A Dendro core pulses softly.",
    fx: "bloom",
  },
  "dendro+electro": {
    id: "quicken",
    name: "Quicken",
    flavor: "Synapses accelerated.",
    fx: "zap",
  },
};

const SWIRLABLE = new Set(["pyro", "hydro", "electro", "cryo"]);
const KONAMI_SEQ = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];
const SECRET_WORDS = ["abyss", "hacktheplanet"];

let toastTimer = null;
let fxBodyTimer = null;
let faviconTimer = null;
let initialized = false;
let applyPaletteRef = null;
let applyModeRef = null;
let applyCustomColorRef = null;

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function getDiscoveredReactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.reactions);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveDiscoveredReactions(set) {
  try {
    localStorage.setItem(STORAGE_KEYS.reactions, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota errors.
  }
}

export function isAbyssUnlocked() {
  return localStorage.getItem(STORAGE_KEYS.abyssUnlocked) === "1";
}

export function getActivePalette() {
  const root = document.documentElement;
  return (
    ALL_PALETTES.find((p) => root.classList.contains(p)) || DEFAULT_PALETTE
  );
}

export function getActiveMode() {
  return document.documentElement.classList.contains("light")
    ? "light"
    : "dark";
}

export function getCustomColor() {
  const saved = normalizeHexColor(
    localStorage.getItem(STORAGE_KEYS.customColor) || "",
  );
  return saved || DEFAULT_CUSTOM_COLOR;
}

export function setCustomColor(hex, opts = {}) {
  if (!applyCustomColorRef) return null;
  return applyCustomColorRef(hex, opts);
}

const REACTION_CATALOG = [
  { id: "vaporize", name: "Vaporize", formula: "Hydro + Pyro" },
  { id: "melt", name: "Melt", formula: "Cryo + Pyro" },
  { id: "freeze", name: "Freeze", formula: "Cryo + Hydro" },
  { id: "overload", name: "Overload", formula: "Electro + Pyro" },
  {
    id: "electro-charged",
    name: "Electro-Charged",
    formula: "Electro + Hydro",
  },
  { id: "superconduct", name: "Superconduct", formula: "Cryo + Electro" },
  { id: "swirl", name: "Swirl", formula: "Anemo + Pyro/Hydro/Electro/Cryo" },
  {
    id: "crystallize",
    name: "Crystallize",
    formula: "Geo + Pyro/Hydro/Electro/Cryo",
  },
  { id: "burning", name: "Burning", formula: "Dendro + Pyro" },
  { id: "bloom", name: "Bloom", formula: "Dendro + Hydro" },
  { id: "quicken", name: "Quicken", formula: "Dendro + Electro" },
];

export function getReactionCodex() {
  const discovered = getDiscoveredReactions();
  const entries = REACTION_CATALOG.map((item) => ({
    ...item,
    discovered: discovered.has(item.id),
  }));
  const count = entries.filter((e) => e.discovered).length;
  return {
    count,
    total: REACTION_CATALOG.length,
    abyssUnlocked: isAbyssUnlocked(),
    abyssReaction: discovered.has("abyssal-corrosion"),
    entries,
  };
}

export function setPalette(palette, opts = {}) {
  if (!applyPaletteRef) return false;
  return applyPaletteRef(palette, opts);
}

export function setMode(mode) {
  if (!applyModeRef) return false;
  return applyModeRef(mode);
}

function lookupReaction(prev, next) {
  if (!prev || !next || prev === next) return null;
  if (!isElementPalette(prev) || !isElementPalette(next)) return null;
  if (prev === SECRET_PALETTE || next === SECRET_PALETTE) {
    return {
      id: "abyssal-corrosion",
      name: "Abyssal Corrosion",
      flavor: "Forbidden knowledge leaks into the stylesheet.",
      fx: "glitch",
      secret: true,
    };
  }

  const pairKey = [prev, next].sort().join("+");
  if (REACTIONS[pairKey]) {
    return REACTIONS[pairKey];
  }

  if (
    (prev === "anemo" && SWIRLABLE.has(next)) ||
    (next === "anemo" && SWIRLABLE.has(prev))
  ) {
    return {
      id: "swirl",
      name: "Swirl",
      flavor: "Currents carry the resonance.",
      fx: "swirl",
    };
  }

  if (
    (prev === "geo" && SWIRLABLE.has(next)) ||
    (next === "geo" && SWIRLABLE.has(prev))
  ) {
    return {
      id: "crystallize",
      name: "Crystallize",
      flavor: "Morax approves - elemental shard formed.",
      fx: "shard",
    };
  }

  return null;
}

function showToast({ title, badge, subtitle }) {
  const toast = document.getElementById("reaction-toast");
  if (!toast) return;

  const titleEl = toast.querySelector("[data-reaction-title]");
  const badgeEl = toast.querySelector("[data-reaction-badge]");
  const subEl = toast.querySelector("[data-reaction-sub]");

  if (titleEl) titleEl.textContent = title;
  if (badgeEl) {
    badgeEl.textContent = badge || "";
    badgeEl.hidden = !badge;
  }
  if (subEl) subEl.textContent = subtitle;

  toast.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

function spawnParticles(
  layer,
  origin,
  { count, color, shape, spreadY, spreadX },
) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = `reaction-particle${shape === "diamond" ? " is-diamond" : ""}`;
    const dx = (Math.random() - 0.5) * spreadX;
    const dy = (Math.random() - 0.85) * spreadY;
    const size = 6 + Math.random() * 8;
    const dur = 580 + Math.random() * 420;
    el.style.left = `${origin.x}px`;
    el.style.top = `${origin.y}px`;
    el.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    el.style.setProperty("--dy", `${dy.toFixed(1)}px`);
    el.style.setProperty("--size", `${size.toFixed(1)}px`);
    el.style.setProperty("--dur", `${dur.toFixed(0)}ms`);
    if (color) el.style.setProperty("--fx-color", color);
    frag.append(el);
    setTimeout(() => el.remove(), dur + 80);
  }
  layer.append(frag);
}

function playReactionEffect(fx, origin, reducedMotion) {
  if (reducedMotion.matches) return;
  const layer = document.getElementById("reaction-fx");
  if (!layer) return;

  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue("--primary-color").trim();
  const pt = origin || {
    x: window.innerWidth - 72,
    y: 48,
  };

  if (fx === "freeze") {
    const frost = document.createElement("div");
    frost.className = "reaction-frost";
    layer.append(frost);
    setTimeout(() => frost.remove(), 1300);
    return;
  }

  if (fx === "glitch") {
    document.body.dataset.reactionFx = fx;
    if (fxBodyTimer) clearTimeout(fxBodyTimer);
    fxBodyTimer = setTimeout(() => {
      delete document.body.dataset.reactionFx;
    }, 620);

    const rift = document.createElement("div");
    rift.className = "reaction-rift";
    layer.append(rift);
    setTimeout(() => rift.remove(), 740);

    [0, 140].forEach((delay, idx) => {
      setTimeout(() => {
        const ring = document.createElement("span");
        ring.className = "reaction-ring is-abyss";
        ring.style.left = `${pt.x}px`;
        ring.style.top = `${pt.y}px`;
        ring.style.setProperty("--fx-color", idx === 0 ? primary : "#38bdf8");
        layer.append(ring);
        setTimeout(() => ring.remove(), 650);
      }, delay);
    });

    spawnParticles(layer, pt, {
      count: 20,
      color: primary,
      shape: "diamond",
      spreadX: 280,
      spreadY: 220,
    });
    spawnParticles(layer, pt, {
      count: 10,
      color: "#38bdf8",
      shape: "diamond",
      spreadX: 240,
      spreadY: 190,
    });
    return;
  }

  if (fx === "overload") {
    document.body.dataset.reactionFx = fx;
    if (fxBodyTimer) clearTimeout(fxBodyTimer);
    fxBodyTimer = setTimeout(() => {
      delete document.body.dataset.reactionFx;
    }, 420);
    spawnParticles(layer, pt, {
      count: 14,
      color: primary,
      shape: "circle",
      spreadX: 180,
      spreadY: 140,
    });
    return;
  }

  if (fx === "superconduct" || fx === "zap") {
    const ring = document.createElement("span");
    ring.className = "reaction-ring";
    ring.style.left = `${pt.x}px`;
    ring.style.top = `${pt.y}px`;
    ring.style.setProperty("--fx-color", primary);
    layer.append(ring);
    setTimeout(() => ring.remove(), 650);
    spawnParticles(layer, pt, {
      count: 10,
      color: primary,
      shape: "diamond",
      spreadX: 150,
      spreadY: 120,
    });
    return;
  }

  if (fx === "shard") {
    spawnParticles(layer, pt, {
      count: 9,
      color: primary,
      shape: "diamond",
      spreadX: 140,
      spreadY: 110,
    });
    return;
  }

  // steam, ember, swirl, bloom
  spawnParticles(layer, pt, {
    count: fx === "bloom" ? 8 : 12,
    color: primary,
    shape: "circle",
    spreadX: fx === "swirl" ? 200 : 130,
    spreadY: fx === "steam" ? 130 : 110,
  });
}

function setActiveMenuTab(category) {
  document.querySelectorAll("[data-theme-tab]").forEach((tab) => {
    const isSelected = tab.getAttribute("data-theme-tab") === category;
    tab.setAttribute("aria-selected", isSelected ? "true" : "false");
    tab.classList.toggle("is-active", isSelected);
  });

  document.querySelectorAll("[data-theme-panel]").forEach((panel) => {
    const matches = panel.getAttribute("data-theme-panel") === category;
    panel.hidden = !matches;
  });
}

function updateMenuUI({ syncTab = false } = {}) {
  const unlocked = isAbyssUnlocked();
  const secretItem = document.querySelector("[data-secret-palette]");
  if (secretItem) {
    secretItem.hidden = !unlocked;
  }

  const active = getActivePalette();
  document.querySelectorAll(".palettes li[data-palette]").forEach((li) => {
    const isCurrent = li.getAttribute("data-palette") === active;
    li.setAttribute("aria-current", isCurrent ? "true" : "false");
    li.classList.toggle("is-active", isCurrent);
  });

  if (syncTab) {
    setActiveMenuTab(getPaletteCategory(active));
  }

  const discovered = getDiscoveredReactions();
  const baseCount = BASE_REACTION_IDS.filter((id) => discovered.has(id)).length;
  const counterEl = document.querySelector("[data-reaction-progress]");
  if (counterEl) {
    counterEl.textContent = `${baseCount}/${BASE_REACTION_IDS.length}`;
    counterEl.title = unlocked
      ? "All elemental paths open - Abyss unlocked"
      : "Mix elements by switching palettes to discover reactions";
  }
}

function switchWithRipple(event, trigger, reducedMotion, applyChange) {
  const startViewTransition = document.startViewTransition?.bind(document);
  if (!startViewTransition || reducedMotion.matches) {
    applyChange();
    return;
  }

  let x = window.innerWidth / 2;
  let y = 36;
  if (event && (event.clientX !== 0 || event.clientY !== 0)) {
    x = event.clientX;
    y = event.clientY;
  } else if (trigger) {
    const rect = trigger.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const transition = startViewTransition(() => {
    applyChange();
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      // Ignore if an earlier transition was skipped by a rapid click.
    });
}

export function initThemeEngine() {
  if (initialized) return;
  initialized = true;

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // 1. Light/Dark initialization
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "light" || savedTheme === "dark") {
    root.classList.add(savedTheme);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.classList.add("dark");
  } else {
    root.classList.add("light");
  }

  // 2. Custom color & palette initialization
  function syncCustomColorUI(hex) {
    document.querySelectorAll("[data-custom-color-input]").forEach((input) => {
      if (
        input instanceof HTMLInputElement &&
        input.value.toLowerCase() !== hex
      ) {
        input.value = hex;
      }
    });
    document.querySelectorAll("[data-custom-color-hex]").forEach((el) => {
      el.textContent = hex;
    });
  }

  const initialCustomColor = getCustomColor();
  root.style.setProperty("--custom-primary", initialCustomColor);
  syncCustomColorUI(initialCustomColor);

  const savedPalette = localStorage.getItem(STORAGE_KEYS.palette);
  const canUseSaved =
    savedPalette &&
    (BASE_PALETTES.includes(savedPalette) ||
      PRESET_PALETTES.includes(savedPalette) ||
      (savedPalette === SECRET_PALETTE && isAbyssUnlocked()));
  const initialPalette = canUseSaved ? savedPalette : DEFAULT_PALETTE;
  root.classList.add(initialPalette);
  updateFavicon();
  updateMenuUI({ syncTab: true });

  function emitChange(palette, previous) {
    const mode = root.classList.contains("light") ? "light" : "dark";
    window.dispatchEvent(
      new CustomEvent("morax:palettechange", {
        detail: { palette, previous, mode },
      }),
    );
  }

  function applyPalette(
    nextPalette,
    { event = null, trigger = null, silent = false } = {},
  ) {
    if (!ALL_PALETTES.includes(nextPalette)) return false;
    if (nextPalette === SECRET_PALETTE && !isAbyssUnlocked() && !silent) {
      return false;
    }
    const prevPalette = getActivePalette();
    if (prevPalette === nextPalette) return false;

    const origin =
      event && (event.clientX !== 0 || event.clientY !== 0)
        ? { x: event.clientX, y: event.clientY }
        : trigger
          ? (() => {
              const r = trigger.getBoundingClientRect();
              return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            })()
          : { x: window.innerWidth - 72, y: 48 };

    switchWithRipple(event, trigger, reducedMotion, () => {
      ALL_PALETTES.forEach((cls) => root.classList.remove(cls));
      root.classList.add(nextPalette);
      localStorage.setItem(STORAGE_KEYS.palette, nextPalette);
      updateFavicon();
      updateMenuUI({ syncTab: true });
    });

    emitChange(nextPalette, prevPalette);

    if (silent) return;

    const reaction = lookupReaction(prevPalette, nextPalette);
    if (reaction) {
      const discovered = getDiscoveredReactions();
      const isNew = !discovered.has(reaction.id);
      if (isNew) {
        discovered.add(reaction.id);
        saveDiscoveredReactions(discovered);
      }
      const baseFound = BASE_REACTION_IDS.filter((id) =>
        discovered.has(id),
      ).length;

      updateMenuUI();
      playReactionEffect(reaction.fx, origin, reducedMotion);

      const pairLabel = `${capitalize(prevPalette)} + ${capitalize(nextPalette)}`;
      showToast({
        title: `${reaction.name}!`,
        badge: isNew ? "New" : `${baseFound}/${BASE_REACTION_IDS.length}`,
        subtitle: `${pairLabel} · ${reaction.flavor}`,
      });

      // Bonus unlock: discovering all 11 base elemental reactions unlocks Abyss!
      if (baseFound === BASE_REACTION_IDS.length && !isAbyssUnlocked()) {
        setTimeout(() => unlockAbyss("All 11 reactions mastered"), 950);
      }
    }

    return true;
  }

  function applyMode(nextMode, { event = null, trigger = null } = {}) {
    const current = getActiveMode();
    const targetMode =
      nextMode === "toggle"
        ? current === "light"
          ? "dark"
          : "light"
        : nextMode;
    if (targetMode !== "light" && targetMode !== "dark") return false;
    if (targetMode === current) return false;

    switchWithRipple(event, trigger, reducedMotion, () => {
      root.classList.remove("light", "dark");
      root.classList.add(targetMode);
      localStorage.setItem(STORAGE_KEYS.theme, targetMode);
      updateFavicon();
    });
    emitChange(getActivePalette(), getActivePalette());
    return true;
  }

  function applyCustomColor(hex, { activate = true, live = false } = {}) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return null;

    root.style.setProperty("--custom-primary", normalized);
    localStorage.setItem(STORAGE_KEYS.customColor, normalized);
    syncCustomColorUI(normalized);

    if (activate) {
      const prevPalette = getActivePalette();
      if (prevPalette !== "custom") {
        if (live) {
          ALL_PALETTES.forEach((cls) => root.classList.remove(cls));
          root.classList.add("custom");
          localStorage.setItem(STORAGE_KEYS.palette, "custom");
          updateMenuUI({ syncTab: true });
          emitChange("custom", prevPalette);
        } else {
          applyPalette("custom");
        }
      }
    }

    if (getActivePalette() === "custom") {
      if (live) {
        if (faviconTimer) clearTimeout(faviconTimer);
        faviconTimer = setTimeout(() => updateFavicon(), 120);
      } else {
        updateFavicon();
      }
    }

    return normalized;
  }

  applyPaletteRef = applyPalette;
  applyModeRef = applyMode;
  applyCustomColorRef = applyCustomColor;

  function unlockAbyss(reason = "Easter egg triggered") {
    const already = isAbyssUnlocked();
    localStorage.setItem(STORAGE_KEYS.abyssUnlocked, "1");
    updateMenuUI();

    applyPalette(SECRET_PALETTE, { silent: true });
    playReactionEffect(
      "glitch",
      { x: window.innerWidth / 2, y: window.innerHeight / 3 },
      reducedMotion,
    );
    showToast({
      title: already ? "✦ Abyssal Resonance" : "✦ Secret Palette Unlocked!",
      badge: "8th Element",
      subtitle: `${reason} - Abyss is now available in the theme menu.`,
    });
  }

  // Light/dark toggle
  const themeToggler = document.getElementById("themeToggler");
  themeToggler?.addEventListener("click", (event) => {
    applyMode("toggle", { event, trigger: themeToggler });
  });

  // Theme category tabs (Elements | Presets)
  document.querySelectorAll("[data-theme-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const category = tab.getAttribute("data-theme-tab");
      if (category) setActiveMenuTab(category);
    });
  });

  // Custom primary color picker inside the Presets tab
  document.querySelectorAll("[data-custom-color-picker]").forEach((picker) => {
    picker.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  });

  document.querySelectorAll("[data-custom-color-input]").forEach((input) => {
    input.addEventListener("input", () => {
      if (!(input instanceof HTMLInputElement)) return;
      applyCustomColor(input.value, { activate: true, live: true });
    });
    input.addEventListener("change", () => {
      if (!(input instanceof HTMLInputElement)) return;
      applyCustomColor(input.value, { activate: true, live: false });
    });
  });

  // Palette list clicks
  document.querySelectorAll(".palettes li[data-palette]").forEach((item) => {
    item.addEventListener("click", (event) => {
      const paletteValue = item.getAttribute("data-palette");
      if (!paletteValue) return;
      applyPalette(paletteValue, { event, trigger: item });
    });
  });

  // Easter egg #1 & #2: Konami code + secret typed words ("abyss", "hacktheplanet")
  let konamiIdx = 0;
  let typedBuffer = "";
  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }

    const key = event.key.toLowerCase();

    if (key === KONAMI_SEQ[konamiIdx]) {
      konamiIdx++;
      if (konamiIdx === KONAMI_SEQ.length) {
        konamiIdx = 0;
        unlockAbyss("Konami code accepted");
        return;
      }
    } else {
      konamiIdx = key === KONAMI_SEQ[0] ? 1 : 0;
    }

    if (key.length === 1 && /^[a-z0-9]$/.test(key)) {
      typedBuffer = (typedBuffer + key).slice(-16);
      const matched = SECRET_WORDS.find((word) => typedBuffer.endsWith(word));
      if (matched) {
        typedBuffer = "";
        unlockAbyss(
          matched === "hacktheplanet"
            ? "Hack the planet!"
            : "You stared into the Abyss",
        );
      }
    }
  });

  // Easter egg #3: Clicking the navbar logo 7 times rapidly
  let logoClicks = 0;
  let logoTimer = null;
  const logoLink = document.querySelector("nav a.logo");
  logoLink?.addEventListener("click", () => {
    logoClicks++;
    if (logoTimer) clearTimeout(logoTimer);
    if (logoClicks >= 7) {
      logoClicks = 0;
      unlockAbyss("7 taps for the Seven");
      return;
    }
    logoTimer = setTimeout(() => {
      logoClicks = 0;
    }, 2400);
  });
}

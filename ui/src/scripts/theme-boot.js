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

const STORAGE_KEYS = {
  theme: "theme",
  palette: "palette",
  customColor: "custom-palette-color",
  abyssUnlocked: "abyss-unlocked",
};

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

let bootInitialized = false;
let enginePromise = null;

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

export function isAbyssUnlocked() {
  return localStorage.getItem(STORAGE_KEYS.abyssUnlocked) === "1";
}

export function getActivePalette() {
  const root = document.documentElement;
  return (
    ALL_PALETTES.find((p) => root.classList.contains(p)) || DEFAULT_PALETTE
  );
}

export function ensureThemeEngine() {
  if (!enginePromise) {
    enginePromise = import("./theme-engine.js").then((mod) => {
      mod.initThemeEngine();
      return mod;
    });
  }
  return enginePromise;
}

function scheduleFaviconUpdate() {
  const run = () => {
    import("./favicon.js").then(({ updateFavicon }) => updateFavicon());
  };
  const schedule = () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 2500 });
    } else {
      window.setTimeout(run, 300);
    }
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
}

export function initThemeBoot() {
  if (bootInitialized) return;
  bootInitialized = true;

  const root = document.documentElement;

  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "light" || savedTheme === "dark") {
    root.classList.add(savedTheme);
  }

  const savedCustom = normalizeHexColor(
    localStorage.getItem(STORAGE_KEYS.customColor) || "",
  );
  if (savedCustom) {
    root.style.setProperty("--custom-primary", savedCustom);
  }

  const savedPalette = localStorage.getItem(STORAGE_KEYS.palette);
  const canUseSaved =
    savedPalette &&
    (BASE_PALETTES.includes(savedPalette) ||
      PRESET_PALETTES.includes(savedPalette) ||
      (savedPalette === SECRET_PALETTE && isAbyssUnlocked()));
  const initialPalette = canUseSaved ? savedPalette : DEFAULT_PALETTE;
  if (initialPalette !== DEFAULT_PALETTE) {
    root.classList.add(initialPalette);
  }

  if (initialPalette !== DEFAULT_PALETTE) {
    import("./lazy-themes-css.js").then(({ injectExtraThemesCss }) => {
      injectExtraThemesCss();
      scheduleFaviconUpdate();
    });
  } else {
    scheduleFaviconUpdate();
  }

  if (initialPalette === SECRET_PALETTE) {
    import("./lazy-animations-css.js").then(({ injectAnimationsCss }) =>
      injectAnimationsCss(),
    );
  }

  // Load full interactive theme engine on first Theme Menu open
  document.addEventListener(
    "morax:menuopen",
    (event) => {
      if (
        event.target instanceof Element &&
        event.target.querySelector("[data-theme-menu]")
      ) {
        ensureThemeEngine();
      }
    },
    { passive: true },
  );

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
        ensureThemeEngine().then((mod) =>
          mod.unlockAbyss("Konami code accepted"),
        );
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
        ensureThemeEngine().then((mod) =>
          mod.unlockAbyss(
            matched === "hacktheplanet"
              ? "Hack the planet!"
              : "You stared into the Abyss",
          ),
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
      ensureThemeEngine().then((mod) =>
        mod.unlockAbyss("7 taps for the Seven"),
      );
      return;
    }
    logoTimer = setTimeout(() => {
      logoClicks = 0;
    }, 2400);
  });
}

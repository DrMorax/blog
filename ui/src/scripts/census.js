import { API_URL } from "../config.ts";
import { getActivePalette, isElementPalette } from "./theme-boot.js";

const PALETTE_LABELS = {
  anemo: "Anemo",
  geo: "Geo",
  electro: "Electro",
  dendro: "Dendro",
  hydro: "Hydro",
  pyro: "Pyro",
  cryo: "Cryo",
  abyss: "Abyss",
};

const PALETTE_COLOR_VARS = {
  anemo: "var(--anemo-primary)",
  geo: "var(--geo-primary)",
  electro: "var(--electro-primary)",
  dendro: "var(--dendro-primary)",
  hydro: "var(--hydro-primary)",
  pyro: "var(--pyro-primary)",
  cryo: "var(--cryo-primary)",
  abyss: "var(--abyss-dark-primary)",
};

const SESSION_KEY = "census-last-palette";
let formatter = null;
let censusInitialized = false;
let inFlightController = null;

function formatCount(count) {
  if (!formatter) formatter = new Intl.NumberFormat("en");
  return formatter.format(count);
}

function renderCensus(data) {
  const widgets = document.querySelectorAll("[data-elemental-census]");
  if (
    !widgets.length ||
    !data ||
    !Number.isFinite(Number(data.total)) ||
    data.total <= 0
  ) {
    return;
  }

  const total = Number(data.total);
  const entries = Array.isArray(data.entries) ? data.entries : [];

  widgets.forEach((widget) => {
    const barEl = widget.querySelector("[data-census-bar]");
    const summaryEl = widget.querySelector("[data-census-summary]");
    const totalEl = widget.querySelector("[data-census-total]");

    if (totalEl) {
      totalEl.textContent = `${formatCount(total)} ${total === 1 ? "vote" : "votes"}`;
    }

    if (barEl) {
      barEl.replaceChildren();
      entries.forEach((entry) => {
        const pct = (entry.count / total) * 100;
        const label = PALETTE_LABELS[entry.palette] || entry.palette;
        const seg = document.createElement("span");
        seg.className = "census-segment";
        seg.style.width = `${pct.toFixed(2)}%`;
        seg.style.backgroundColor =
          PALETTE_COLOR_VARS[entry.palette] || "var(--primary-color)";
        seg.title = `${label}: ${entry.count} (${Math.round(pct)}%)`;
        barEl.append(seg);
      });
    }

    if (summaryEl) {
      summaryEl.replaceChildren();
      const top = entries.slice(0, 4);
      top.forEach((entry) => {
        const pct = Math.round((entry.count / total) * 100);
        const label = PALETTE_LABELS[entry.palette] || entry.palette;
        const chip = document.createElement("span");
        chip.className = "census-chip";

        const dot = document.createElement("span");
        dot.className = "census-dot";
        dot.style.backgroundColor =
          PALETTE_COLOR_VARS[entry.palette] || "var(--primary-color)";

        const text = document.createElement("span");
        text.textContent = `${label} ${pct}%`;

        chip.append(dot, text);
        summaryEl.append(chip);
      });
    }

    widget.hidden = false;
  });
}

async function fetchOrVote(palette, shouldVote) {
  if (inFlightController) {
    inFlightController.abort();
  }
  const controller = new AbortController();
  inFlightController = controller;

  try {
    const res = await fetch(`${API_URL}/census`, {
      method: shouldVote ? "POST" : "GET",
      headers: shouldVote ? { "Content-Type": "application/json" } : undefined,
      body: shouldVote ? JSON.stringify({ palette }) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) return;
    const payload = await res.json();
    if (!payload?.success || !payload.data) return;

    if (shouldVote) {
      sessionStorage.setItem(SESSION_KEY, palette);
    }
    renderCensus(payload.data);
  } catch {
    // Fail silently if the backend is offline or aborted.
  } finally {
    if (inFlightController === controller) {
      inFlightController = null;
    }
  }
}

export function initElementalCensus() {
  if (censusInitialized) return;
  censusInitialized = true;

  let loaded = false;
  const initial = getActivePalette();
  const lastReported = sessionStorage.getItem(SESSION_KEY);
  const shouldVote = isElementPalette(initial) && lastReported !== initial;

  const triggerInitialFetch = () => {
    if (loaded) return;
    loaded = true;
    fetchOrVote(getActivePalette(), shouldVote);
  };

  if (shouldVote) {
    const schedule = () => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(triggerInitialFetch, { timeout: 2500 });
      } else {
        window.setTimeout(triggerInitialFetch, 300);
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
  } else {
    // Only fetch read-only census distribution once the theme menu is opened.
    document.addEventListener(
      "morax:menuopen",
      (event) => {
        if (
          event.target instanceof Element &&
          event.target.querySelector("[data-theme-menu]")
        ) {
          triggerInitialFetch();
        }
      },
      { passive: true },
    );
  }

  window.addEventListener("morax:palettechange", (event) => {
    const next = event?.detail?.palette;
    if (!next || !isElementPalette(next)) return;
    if (sessionStorage.getItem(SESSION_KEY) === next) return;
    loaded = true;
    fetchOrVote(next, true);
  });
}

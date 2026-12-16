export type ThemeMode = "dark" | "light";

export interface PaletteOption {
  id: string;
  label: string;
  group: "element" | "preset";
  swatchVar: string;
}

export const PALETTES: PaletteOption[] = [
  { id: "anemo", label: "Anemo", group: "element", swatchVar: "--anemo-primary" },
  { id: "geo", label: "Geo", group: "element", swatchVar: "--geo-primary" },
  { id: "electro", label: "Electro", group: "element", swatchVar: "--electro-primary" },
  { id: "dendro", label: "Dendro", group: "element", swatchVar: "--dendro-primary" },
  { id: "hydro", label: "Hydro", group: "element", swatchVar: "--hydro-primary" },
  { id: "pyro", label: "Pyro", group: "element", swatchVar: "--pyro-primary" },
  { id: "cryo", label: "Cryo", group: "element", swatchVar: "--cryo-primary" },
  { id: "abyss", label: "Abyss", group: "element", swatchVar: "--abyss-primary" },
  { id: "bubblegum", label: "Bubblegum", group: "preset", swatchVar: "--bubblegum-primary" },
  { id: "monochrome", label: "Monochrome", group: "preset", swatchVar: "--monochrome-primary" },
  { id: "paper", label: "Paper", group: "preset", swatchVar: "--paper-primary" },
  { id: "gruvbox", label: "Gruvbox", group: "preset", swatchVar: "--gruvbox-primary" },
  { id: "nord", label: "Nord", group: "preset", swatchVar: "--nord-primary" },
  { id: "catppuccin", label: "Catppuccin", group: "preset", swatchVar: "--catppuccin-primary" },
  { id: "phosphor", label: "Phosphor", group: "preset", swatchVar: "--phosphor-primary" },
  { id: "synthwave", label: "Synthwave", group: "preset", swatchVar: "--synthwave-primary" },
  { id: "matcha", label: "Matcha", group: "preset", swatchVar: "--matcha-primary" },
  { id: "rose-pine", label: "Rosé Pine", group: "preset", swatchVar: "--rose-pine-primary" },
  { id: "tokyo-night", label: "Tokyo Night", group: "preset", swatchVar: "--tokyo-night-primary" },
  { id: "solarized", label: "Solarized", group: "preset", swatchVar: "--solarized-primary" },
  { id: "crimson", label: "Crimson", group: "preset", swatchVar: "--crimson-primary" },
  { id: "kanagawa", label: "Kanagawa", group: "preset", swatchVar: "--kanagawa-primary" },
];

export const ELEMENT_SWATCH: Record<string, string> = {
  anemo: "var(--anemo-primary)",
  geo: "var(--geo-primary)",
  electro: "var(--electro-primary)",
  dendro: "var(--dendro-primary)",
  hydro: "var(--hydro-primary)",
  pyro: "var(--pyro-primary)",
  cryo: "var(--cryo-primary)",
  abyss: "var(--abyss-primary)",
};

const MODE_KEY = "morax-dash-mode";
const PALETTE_KEY = "morax-dash-palette";

export function loadStoredTheme(): { mode: ThemeMode; palette: string } {
  try {
    const rawMode = localStorage.getItem(MODE_KEY);
    const rawPalette = localStorage.getItem(PALETTE_KEY);
    const mode: ThemeMode = rawMode === "light" ? "light" : "dark";
    const validPalette = PALETTES.some((p) => p.id === rawPalette)
      ? (rawPalette as string)
      : "bubblegum";
    return { mode, palette: validPalette };
  } catch {
    return { mode: "dark", palette: "bubblegum" };
  }
}

export function applyTheme(mode: ThemeMode, palette: string): void {
  const root = document.documentElement;
  root.className = `${mode} ${palette}`;
  try {
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(PALETTE_KEY, palette);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

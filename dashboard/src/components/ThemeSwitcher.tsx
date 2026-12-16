import { useEffect, useRef, useState } from "react";
import { Moon, Palette, Sun } from "lucide-react";
import { PALETTES, type ThemeMode } from "@/lib/theme";

interface ThemeSwitcherProps {
  mode: ThemeMode;
  palette: string;
  onChangeMode: (mode: ThemeMode) => void;
  onChangePalette: (palette: string) => void;
}

export function ThemeSwitcher({
  mode,
  palette,
  onChangeMode,
  onChangePalette,
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const elements = PALETTES.filter((p) => p.group === "element");
  const presets = PALETTES.filter((p) => p.group === "preset");

  return (
    <div className="theme-popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Theme and palette settings"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Palette size={14} aria-hidden="true" />
        <span>{palette}</span>
      </button>

      {open && (
        <div className="theme-popover" role="dialog" aria-label="Theme settings">
          <div>
            <p className="theme-section-title">Mode</p>
            <div className="theme-mode-row">
              <button
                type="button"
                className={`palette-chip ${mode === "dark" ? "active" : ""}`}
                onClick={() => onChangeMode("dark")}
              >
                <Moon size={13} aria-hidden="true" />
                Dark
              </button>
              <button
                type="button"
                className={`palette-chip ${mode === "light" ? "active" : ""}`}
                onClick={() => onChangeMode("light")}
              >
                <Sun size={13} aria-hidden="true" />
                Light
              </button>
            </div>
          </div>

          <div>
            <p className="theme-section-title">Elements</p>
            <div className="palette-grid">
              {elements.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`palette-chip ${palette === item.id ? "active" : ""}`}
                  onClick={() => onChangePalette(item.id)}
                >
                  <span
                    className="palette-dot"
                    style={{ backgroundColor: `var(${item.swatchVar})` }}
                    aria-hidden="true"
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="theme-section-title">Presets</p>
            <div className="palette-grid">
              {presets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`palette-chip ${palette === item.id ? "active" : ""}`}
                  onClick={() => onChangePalette(item.id)}
                >
                  <span
                    className="palette-dot"
                    style={{ backgroundColor: `var(${item.swatchVar})` }}
                    aria-hidden="true"
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

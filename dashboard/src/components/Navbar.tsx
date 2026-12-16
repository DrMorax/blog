import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { MoraxLogo } from "@/components/MoraxLogo";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import type { ThemeMode } from "@/lib/theme";
import type { DashboardTab, SessionMode } from "@/types";

interface NavbarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  pendingGuestbookCount: number;
  sessionMode: SessionMode;
  mode: ThemeMode;
  palette: string;
  onChangeMode: (mode: ThemeMode) => void;
  onChangePalette: (palette: string) => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: DashboardTab; label: string }[] = [
  { id: "overview", label: "overview" },
  { id: "guestbook", label: "guestbook" },
  { id: "posts", label: "posts" },
  { id: "now", label: "now" },
];

export function Navbar({
  activeTab,
  onSelectTab,
  pendingGuestbookCount,
  sessionMode,
  mode,
  palette,
  onChangeMode,
  onChangePalette,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSelect(tab: DashboardTab) {
    onSelectTab(tab);
    setMobileOpen(false);
  }

  return (
    <header className="masthead">
      <div className="masthead-inner">
        <button
          type="button"
          className="logo"
          onClick={() => handleSelect("overview")}
          aria-label="Morax Dashboard Overview"
        >
          <MoraxLogo />
          <span className="logo-wordmark">
            DASH<span className="logo-tld">.MORAX.DEV</span>
          </span>
          <span className="logo-env">
            {sessionMode === "preview" ? "PREVIEW" : "LIVE"}
          </span>
        </button>

        <nav className="nav-links" aria-label="Dashboard sections">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeTab === item.id ? "active" : ""}`}
              aria-current={activeTab === item.id ? "page" : undefined}
              onClick={() => handleSelect(item.id)}
            >
              <span className="nav-slash" aria-hidden="true">
                /
              </span>
              {item.label}
              {item.id === "guestbook" && pendingGuestbookCount > 0 && (
                <span className="nav-badge" aria-label={`${pendingGuestbookCount} pending`}>
                  {pendingGuestbookCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <ThemeSwitcher
            mode={mode}
            palette={palette}
            onChangeMode={onChangeMode}
            onChangePalette={onChangePalette}
          />
          <button
            type="button"
            className="icon-btn"
            onClick={onLogout}
            title="Lock dashboard and clear active token"
            aria-label="Lock dashboard"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Lock</span>
          </button>
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={15} /> : <Menu size={15} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="mobile-nav" aria-label="Mobile dashboard sections">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item ${activeTab === item.id ? "active" : ""}`}
              onClick={() => handleSelect(item.id)}
            >
              <span>/{item.label}</span>
              {item.id === "guestbook" && pendingGuestbookCount > 0 && (
                <span className="nav-badge">{pendingGuestbookCount} pending</span>
              )}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}

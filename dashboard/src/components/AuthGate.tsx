import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, KeyRound, ShieldCheck } from "lucide-react";
import { MoraxLogo } from "@/components/MoraxLogo";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { ApiError, DashboardApiClient } from "@/lib/api";
import { DEFAULT_API_URL } from "@/lib/mockData";
import type { ThemeMode } from "@/lib/theme";
import type { AuthSession } from "@/types";

interface AuthGateProps {
  mode: ThemeMode;
  palette: string;
  onChangeMode: (mode: ThemeMode) => void;
  onChangePalette: (palette: string) => void;
  onAuthenticate: (session: AuthSession) => void;
}

export function AuthGate({
  mode,
  palette,
  onChangeMode,
  onChangePalette,
  onAuthenticate,
}: AuthGateProps) {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [token, setToken] = useState("");
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedUrl = apiUrl.trim().replace(/\/+$/, "");
    const trimmedToken = token.trim();

    if (!trimmedUrl) {
      setError("API base URL is required.");
      return;
    }
    if (!trimmedToken) {
      setError("Enter your admin bearer token to connect.");
      return;
    }

    setSubmitting(true);
    try {
      const client = new DashboardApiClient(trimmedUrl, trimmedToken);
      await client.verifySession();
      onAuthenticate({
        mode: "live",
        apiUrl: trimmedUrl,
        token: trimmedToken,
        remember,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Authentication failed: invalid or rejected admin bearer token.");
        } else if (err.status === 403) {
          setError("Access forbidden (403): request blocked by server policy or region restriction.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Unexpected connection error.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleEnterPreview() {
    onAuthenticate({
      mode: "preview",
      apiUrl: apiUrl.trim().replace(/\/+$/, "") || DEFAULT_API_URL,
      token: "preview-session",
      remember: false,
    });
  }

  return (
    <div className="auth-gate">
      <div className="auth-card">
        <div className="auth-card-head">
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
            <MoraxLogo />
            <span className="logo-wordmark">
              DASH<span className="logo-tld">.MORAX.DEV</span>
            </span>
          </div>
          <ThemeSwitcher
            mode={mode}
            palette={palette}
            onChangeMode={onChangeMode}
            onChangePalette={onChangePalette}
          />
        </div>

        <div className="auth-card-body">
          <div>
            <p className="eyebrow">
              <ShieldCheck size={13} aria-hidden="true" />
              Admin Console
            </p>
            <h1 style={{ fontSize: "1.4rem", marginBottom: "0.35rem" }}>
              Authenticate with Bearer Token
            </h1>
            <p style={{ margin: 0, color: "var(--muted-color)", fontSize: "0.88rem" }}>
              Connect to your Go API server to moderate the guestbook, inspect telemetry,
              and manage site content.
            </p>
          </div>

          {error && (
            <div className="error-box" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.9rem" }}>
            <div className="field">
              <label className="field-label" htmlFor="dash-api-url">
                API Endpoint
              </label>
              <input
                id="dash-api-url"
                type="url"
                className="input input-mono"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="https://api.morax.dev"
                autoComplete="url"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="dash-admin-token">
                Admin Bearer Token
              </label>
              <input
                id="dash-admin-token"
                type="password"
                className="input input-mono"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="mrx_admin_••••••••••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Remember token in localStorage (otherwise session only)</span>
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <KeyRound size={14} aria-hidden="true" />
              <span>{submitting ? "Verifying..." : "Unlock Dashboard"}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </form>

          <div className="auth-divider">or test offline</div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleEnterPreview}
          >
            <Eye size={14} aria-hidden="true" />
            <span>Open UI in Preview Mode (Mock Data)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

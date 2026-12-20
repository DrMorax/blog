import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Flame,
  MessageSquare,
  RefreshCw,
  Users,
} from "lucide-react";
import { ELEMENT_SWATCH } from "@/lib/theme";
import { formatNumber, formatTimestamp } from "@/lib/format";
import type { AnalyticsOverview, DashboardTab, SessionMode } from "@/types";

interface OverviewViewProps {
  analytics: AnalyticsOverview;
  loading: boolean;
  sessionMode: SessionMode;
  onRefresh: () => void;
  onNavigate: (tab: DashboardTab) => void;
}

export function OverviewView({
  analytics,
  loading,
  sessionMode,
  onRefresh,
  onNavigate,
}: OverviewViewProps) {
  const maxPostViews = Math.max(
    1,
    ...analytics.postViews.map((p) => p.visitors),
  );
  const topElement = analytics.census.entries[0];

  return (
    <section aria-labelledby="overview-heading">
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">
            <BarChart3 size={13} aria-hidden="true" />
            Telemetry // Overview
          </p>
          <h1 id="overview-heading">Site Overview &amp; Analytics</h1>
          <p>
            Unique visitor telemetry, per-post traffic, Elemental Census
            distribution, and guestbook moderation status for morax.dev.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{loading ? "Syncing..." : "Refresh"}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("guestbook")}
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>Moderate Guestbook</span>
          </button>
        </div>
      </div>

      <div className="dash-stack">
        {sessionMode === "live" && !analytics.adminApiAvailable && (
          <div className="notice-banner notice-banner-warn">
            <span>
              Connected to public API routes (<code>/visitors</code>,{" "}
              <code>/census</code>, <code>/guestbook</code>). Add{" "}
              <code>GET /admin/analytics</code> on <code>server/</code> to
              populate per-post views and pending guestbook counts.
            </span>
          </div>
        )}

        <div className="stat-grid">
          <div className="stat-cell">
            <div className="stat-label">
              <span>Site Visitors</span>
              <Users size={14} aria-hidden="true" />
            </div>
            <div className="stat-value">
              {formatNumber(analytics.siteVisitors)}
            </div>
            <div className="stat-sub">Unique visitor hashes</div>
          </div>

          <div className="stat-cell">
            <div className="stat-label">
              <span>Post Views</span>
              <BookOpen size={14} aria-hidden="true" />
            </div>
            <div className="stat-value">
              {formatNumber(analytics.totalPostViews)}
            </div>
            <div className="stat-sub">
              Across {analytics.postViews.length} tracked posts
            </div>
          </div>

          <div className="stat-cell">
            <div className="stat-label">
              <span>Elemental Census</span>
              <Flame size={14} aria-hidden="true" />
            </div>
            <div className="stat-value">
              {formatNumber(analytics.census.total)}
            </div>
            <div className="stat-sub">
              {topElement
                ? `Top: ${topElement.palette.toUpperCase()} (${Math.round(
                    (topElement.count / Math.max(1, analytics.census.total)) *
                      100,
                  )}%)`
                : "No votes recorded"}
            </div>
          </div>

          <div className="stat-cell">
            <div className="stat-label">
              <span>Guestbook Queue</span>
              <MessageSquare size={14} aria-hidden="true" />
            </div>
            <div className="stat-value">
              {formatNumber(analytics.guestbook.pending)}
            </div>
            <div className="stat-sub">
              {formatNumber(analytics.guestbook.published)} published /{" "}
              {formatNumber(analytics.guestbook.total)} total
            </div>
          </div>
        </div>

        <div className="two-col">
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Post Visitor Breakdown</h2>
              <span className="tag">{analytics.postViews.length} slugs</span>
            </div>
            <div className="panel-body panel-body-flush">
              {analytics.postViews.length === 0 ? (
                <div className="empty-state">
                  No per-post visitor metrics loaded yet.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Slug</th>
                        <th>Share</th>
                        <th className="num-col">Unique</th>
                        <th className="num-col">Last Visit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.postViews.map((row) => {
                        const pct = Math.round(
                          (row.visitors / maxPostViews) * 100,
                        );
                        return (
                          <tr key={row.slug}>
                            <td>
                              <a
                                href={`https://morax.dev/post/${row.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.3rem",
                                  fontFamily: "var(--font-mono)",
                                  fontSize: "0.82rem",
                                  textDecoration: "none",
                                }}
                              >
                                <span>/post/{row.slug}</span>
                                <ArrowUpRight size={13} aria-hidden="true" />
                              </a>
                            </td>
                            <td>
                              <div className="inline-bar-track">
                                <div
                                  className="inline-bar-fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="num-col">
                              {formatNumber(row.visitors)}
                            </td>
                            <td
                              className="num-col"
                              style={{
                                color: "var(--muted-color)",
                                fontSize: "0.76rem",
                              }}
                            >
                              {row.lastVisit
                                ? formatTimestamp(row.lastVisit)
                                : "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Elemental Census</h2>
              <span className="tag">
                {formatNumber(analytics.census.total)} voters
              </span>
            </div>
            <div className="panel-body">
              {analytics.census.entries.length === 0 ? (
                <div className="empty-state">
                  No elemental census votes yet.
                </div>
              ) : (
                <>
                  <div
                    className="census-stack-bar"
                    role="img"
                    aria-label="Proportional distribution of elemental theme votes"
                  >
                    {analytics.census.entries.map((entry) => {
                      const pct =
                        (entry.count / Math.max(1, analytics.census.total)) *
                        100;
                      return (
                        <div
                          key={entry.palette}
                          title={`${entry.palette}: ${entry.count} (${pct.toFixed(1)}%)`}
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              ELEMENT_SWATCH[entry.palette] ??
                              "var(--primary-color)",
                          }}
                        />
                      );
                    })}
                  </div>

                  <div className="census-list">
                    {analytics.census.entries.map((entry) => {
                      const pct =
                        (entry.count / Math.max(1, analytics.census.total)) *
                        100;
                      const swatch =
                        ELEMENT_SWATCH[entry.palette] ?? "var(--primary-color)";
                      return (
                        <div className="census-row" key={entry.palette}>
                          <span className="census-name">
                            <span
                              className="palette-dot"
                              style={{ backgroundColor: swatch }}
                              aria-hidden="true"
                            />
                            {entry.palette}
                          </span>
                          <div className="inline-bar-track">
                            <div
                              className="inline-bar-fill"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: swatch,
                              }}
                            />
                          </div>
                          <span className="census-count">
                            {formatNumber(entry.count)} ({Math.round(pct)}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

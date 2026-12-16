import { useMemo, useState } from "react";
import {
  Check,
  Flame,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { formatTimestamp } from "@/lib/format";
import type { GuestbookEntry, GuestbookFilter, SessionMode } from "@/types";

interface GuestbookViewProps {
  entries: GuestbookEntry[];
  loading: boolean;
  adminApiAvailable: boolean;
  sessionMode: SessionMode;
  onRefresh: () => void;
  onAccept: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onNukeIp: (ipHash: string) => Promise<void>;
}

function isPublished(entry: GuestbookEntry): boolean {
  return entry.is_published === 1 || entry.is_published === true;
}

export function GuestbookView({
  entries,
  loading,
  adminApiAvailable,
  sessionMode,
  onRefresh,
  onAccept,
  onDelete,
  onNukeIp,
}: GuestbookViewProps) {
  const [filter, setFilter] = useState<GuestbookFilter>("pending");
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmNukeIp, setConfirmNukeIp] = useState<string | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let published = 0;
    for (const entry of entries) {
      if (isPublished(entry)) published += 1;
      else pending += 1;
    }
    return { pending, published, all: entries.length };
  }, [entries]);

  const ipFrequency = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      if (!entry.ip_address) continue;
      map.set(entry.ip_address, (map.get(entry.ip_address) ?? 0) + 1);
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const pub = isPublished(entry);
      if (filter === "pending" && pub) return false;
      if (filter === "published" && !pub) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.message.toLowerCase().includes(q) ||
        (entry.ip_address ?? "").toLowerCase().includes(q) ||
        String(entry.id).includes(q)
      );
    });
  }, [entries, filter, query]);

  async function runAction(key: string, fn: () => Promise<void>) {
    setBusyKey(key);
    try {
      await fn();
    } finally {
      setBusyKey(null);
      setConfirmNukeIp(null);
    }
  }

  return (
    <section aria-labelledby="guestbook-heading">
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">
            <MessageSquare size={13} aria-hidden="true" />
            Moderation // Guestbook
          </p>
          <h1 id="guestbook-heading">Guestbook Moderation</h1>
          <p>
            Review incoming submissions, publish approved notes to morax.dev/guest,
            remove spam, or nuke all entries from an abusive IP hash.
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
        </div>
      </div>

      <div className="dash-stack">
        {sessionMode === "live" && !adminApiAvailable && (
          <div className="notice-banner notice-banner-warn">
            <span>
              Showing published messages from public <code>GET /guestbook</code>.
              Add <code>/admin/guestbook</code> endpoints on <code>server/</code> to
              moderate pending submissions and nuke by IP hash.
            </span>
          </div>
        )}

        <div className="toolbar">
          <div className="tab-group" role="tablist" aria-label="Guestbook status filter">
            <button
              type="button"
              role="tab"
              aria-selected={filter === "pending"}
              className={`tab-btn ${filter === "pending" ? "active" : ""}`}
              onClick={() => setFilter("pending")}
            >
              Pending ({counts.pending})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "published"}
              className={`tab-btn ${filter === "published" ? "active" : ""}`}
              onClick={() => setFilter("published")}
            >
              Published ({counts.published})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "all"}
              className={`tab-btn ${filter === "all" ? "active" : ""}`}
              onClick={() => setFilter("all")}
            >
              All ({counts.all})
            </button>
          </div>

          <div className="search-box">
            <label htmlFor="guestbook-search" className="field-label" style={{ display: "none" }}>
              Filter guestbook entries
            </label>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  insetInlineStart: "0.7rem",
                  insetBlockStart: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--muted-color)",
                  pointerEvents: "none",
                }}
              />
              <input
                id="guestbook-search"
                type="search"
                className="input input-mono"
                style={{ paddingInlineStart: "2.1rem" }}
                placeholder="Filter author, text, or IP hash..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="panel">
            <div className="empty-state">
              {filter === "pending"
                ? "Moderation queue is clear. No pending guestbook submissions."
                : "No guestbook entries match the current filter."}
            </div>
          </div>
        ) : (
          <div className="mod-list">
            {filtered.map((entry) => {
              const pub = isPublished(entry);
              const ip = entry.ip_address;
              const ipCount = ip ? (ipFrequency.get(ip) ?? 1) : 0;
              const isBusy =
                busyKey === `accept-${entry.id}` ||
                busyKey === `delete-${entry.id}` ||
                (ip ? busyKey === `nuke-${ip}` : false);

              return (
                <article className="mod-item" key={entry.id}>
                  <div className="mod-item-head">
                    <div className="mod-author">
                      <span className="mod-id">#{entry.id}</span>
                      <span>{entry.name || "Anon"}</span>
                      <span className={`tag ${pub ? "tag-ok" : "tag-warn"}`}>
                        {pub ? "PUBLISHED" : "PENDING"}
                      </span>
                    </div>

                    <div className="mod-meta">
                      {ip && (
                        <span
                          className={`tag ${ipCount > 1 ? "tag-danger" : ""}`}
                          title={`IP Hash: ${ip}`}
                        >
                          IP:{ip.slice(0, 10)}
                          {ipCount > 1 ? ` (${ipCount}x)` : ""}
                        </span>
                      )}
                      <span>{formatTimestamp(entry.created_at)}</span>
                    </div>
                  </div>

                  <p className="mod-message">{entry.message}</p>

                  <div className="mod-actions">
                    {!pub && (
                      <button
                        type="button"
                        className="btn btn-ok btn-sm"
                        disabled={isBusy || (!adminApiAvailable && sessionMode === "live")}
                        onClick={() =>
                          runAction(`accept-${entry.id}`, () => onAccept(entry.id))
                        }
                      >
                        <Check size={13} aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isBusy || (!adminApiAvailable && sessionMode === "live")}
                      onClick={() =>
                        runAction(`delete-${entry.id}`, () => onDelete(entry.id))
                      }
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Delete</span>
                    </button>

                    {ip && confirmNukeIp !== ip && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={isBusy || (!adminApiAvailable && sessionMode === "live")}
                        onClick={() => setConfirmNukeIp(ip)}
                      >
                        <Flame size={13} aria-hidden="true" />
                        <span>
                          Nuke IP{ipCount > 1 ? ` (${ipCount})` : ""}
                        </span>
                      </button>
                    )}

                    {ip && confirmNukeIp === ip && (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(`nuke-${ip}`, () => onNukeIp(ip))
                          }
                        >
                          <Flame size={13} aria-hidden="true" />
                          <span>Confirm Nuke All ({ipCount})</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setConfirmNukeIp(null)}
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

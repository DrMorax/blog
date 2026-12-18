import { useMemo, useRef, useState } from "react";
import {
  Check,
  CornerDownRight,
  Flame,
  MessageSquare,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  formatTimestamp,
  hasGuestbookReplyDelimiter,
  splitGuestbookReply,
} from "@/lib/format";
import type {
  GuestbookEntry,
  GuestbookFilter,
  GuestbookUpdateInput,
  SessionMode,
} from "@/types";

interface GuestbookViewProps {
  entries: GuestbookEntry[];
  loading: boolean;
  adminApiAvailable: boolean;
  sessionMode: SessionMode;
  onRefresh: () => void;
  onUpdate: (id: number, update: GuestbookUpdateInput) => Promise<boolean>;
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
  onUpdate,
  onAccept,
  onDelete,
  onNukeIp,
}: GuestbookViewProps) {
  const [filter, setFilter] = useState<GuestbookFilter>("pending");
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmNukeIp, setConfirmNukeIp] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editPublished, setEditPublished] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);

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

  function startEdit(entry: GuestbookEntry) {
    setConfirmNukeIp(null);
    setEditingId(entry.id);
    setEditName(entry.name);
    setEditMessage(entry.message);
    setEditPublished(isPublished(entry));
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError(null);
  }

  function insertReplyDelimiter() {
    setEditMessage((prev) => {
      if (hasGuestbookReplyDelimiter(prev)) return prev;
      const base = prev.trimEnd();
      return base ? `${base}\n---\n` : "";
    });
    window.requestAnimationFrame(() => {
      const textarea = editTextareaRef.current;
      if (!textarea) return;
      textarea.focus();
      const end = textarea.value.length;
      textarea.setSelectionRange(end, end);
    });
  }

  async function submitEdit(id: number) {
    if (!editMessage.trim()) {
      setEditError("Message cannot be empty.");
      return;
    }

    setEditError(null);
    setBusyKey(`edit-${id}`);
    try {
      const ok = await onUpdate(id, {
        name: editName,
        message: editMessage,
        is_published: editPublished,
      });
      if (ok) {
        setEditingId(null);
      }
    } finally {
      setBusyKey(null);
    }
  }

  const moderationDisabled = !adminApiAvailable && sessionMode === "live";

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
            Review incoming submissions, edit note details, publish approved
            notes to morax.dev/guest, remove spam, or nuke all entries from an
            abusive IP hash.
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
              const isEditing = editingId === entry.id;
              const isSavingEdit = busyKey === `edit-${entry.id}`;
              const isBusy =
                busyKey === `accept-${entry.id}` ||
                isSavingEdit ||
                busyKey === `delete-${entry.id}` ||
                (ip ? busyKey === `nuke-${ip}` : false);

              return (
                <article
                  className={`mod-item ${isEditing ? "mod-item-editing" : ""}`}
                  key={entry.id}
                >
                  <div className="mod-item-head">
                    <div className="mod-author">
                      <span className="mod-id">#{entry.id}</span>
                      <span>{entry.name || "Anon"}</span>
                      <span className={`tag ${pub ? "tag-ok" : "tag-warn"}`}>
                        {pub ? "PUBLISHED" : "PENDING"}
                      </span>
                      {isEditing && (
                        <span className="tag tag-primary">EDITING</span>
                      )}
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

                  {isEditing ? (
                    <form
                      className="mod-edit-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitEdit(entry.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape" && !isBusy) {
                          e.preventDefault();
                          cancelEdit();
                        }
                      }}
                    >
                      <div className="mod-edit-row">
                        <div className="field mod-edit-name">
                          <label
                            htmlFor={`gb-edit-name-${entry.id}`}
                            className="field-label"
                          >
                            Author
                          </label>
                          <input
                            id={`gb-edit-name-${entry.id}`}
                            type="text"
                            className="input"
                            placeholder="Anon"
                            value={editName}
                            disabled={isBusy}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                        </div>

                        <label className="checkbox-row mod-edit-publish">
                          <input
                            type="checkbox"
                            checked={editPublished}
                            disabled={isBusy}
                            onChange={(e) => setEditPublished(e.target.checked)}
                          />
                          <span>Published on morax.dev/guest</span>
                        </label>
                      </div>

                      <div className="field">
                        <div className="mod-edit-field-head">
                          <label
                            htmlFor={`gb-edit-message-${entry.id}`}
                            className="field-label"
                          >
                            Message
                          </label>
                          {hasGuestbookReplyDelimiter(editMessage) ? (
                            <span className="mod-edit-hint">
                              Reply split on <code>---</code>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={isBusy || !editMessage.trim()}
                              onClick={insertReplyDelimiter}
                            >
                              <CornerDownRight size={12} aria-hidden="true" />
                              <span>Add Reply (---)</span>
                            </button>
                          )}
                        </div>
                        <textarea
                          ref={editTextareaRef}
                          id={`gb-edit-message-${entry.id}`}
                          className="textarea mod-edit-textarea"
                          value={editMessage}
                          disabled={isBusy}
                          onChange={(e) => {
                            setEditMessage(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          onKeyDown={(e) => {
                            if (
                              (e.metaKey || e.ctrlKey) &&
                              e.key === "Enter" &&
                              !isBusy
                            ) {
                              e.preventDefault();
                              void submitEdit(entry.id);
                            }
                          }}
                        />
                      </div>

                      {editError && (
                        <div className="error-box" role="alert">
                          {editError}
                        </div>
                      )}

                      <div className="mod-actions">
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy || moderationDisabled}
                        >
                          <Save size={13} aria-hidden="true" />
                          <span>{isSavingEdit ? "Saving..." : "Save Changes"}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={isBusy}
                          onClick={cancelEdit}
                        >
                          <X size={13} aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    (() => {
                      const parsed = splitGuestbookReply(entry.message);
                      return (
                        <>
                          <p className="mod-message">{parsed.body}</p>

                          {parsed.reply && (
                            <aside
                              className="mod-reply"
                              aria-label="Reply from Morax"
                            >
                              <span className="mod-reply-author">Morax</span>
                              <p className="mod-reply-body">{parsed.reply}</p>
                            </aside>
                          )}

                          <div className="mod-actions">
                        {!pub && (
                          <button
                            type="button"
                            className="btn btn-ok btn-sm"
                            disabled={isBusy || moderationDisabled}
                            onClick={() =>
                              runAction(`accept-${entry.id}`, () =>
                                onAccept(entry.id),
                              )
                            }
                          >
                            <Check size={13} aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={isBusy || moderationDisabled}
                          onClick={() => startEdit(entry)}
                        >
                          <Pencil size={13} aria-hidden="true" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy || moderationDisabled}
                          onClick={() =>
                            runAction(`delete-${entry.id}`, () =>
                              onDelete(entry.id),
                            )
                          }
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>Delete</span>
                        </button>

                        {ip && confirmNukeIp !== ip && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={isBusy || moderationDisabled}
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
                    </>
                      );
                    })()
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

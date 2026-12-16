import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Copy,
  Download,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { downloadTextFile, generateNowTs, todayIsoDate } from "@/lib/format";
import type { NowData, ShelfCategory, ShelfItem } from "@/types";

interface NowEditorViewProps {
  initialData: NowData;
  onSaveNow: (data: NowData) => Promise<void>;
  onToast: (kind: "info" | "ok" | "danger", message: string) => void;
}

const CATEGORIES: ShelfCategory[] = ["anime", "movies", "music", "tech"];

export function NowEditorView({
  initialData,
  onSaveNow,
  onToast,
}: NowEditorViewProps) {
  const [data, setData] = useState<NowData>(initialData);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const generatedTs = useMemo(() => generateNowTs(data), [data]);

  function updateMeta<K extends keyof NowData["nowMeta"]>(
    key: K,
    value: NowData["nowMeta"][K],
  ) {
    setData((prev) => ({
      ...prev,
      nowMeta: { ...prev.nowMeta, [key]: value },
    }));
  }

  function updateFocusItem(index: number, value: string) {
    const next = [...data.nowMeta.focus];
    next[index] = value;
    updateMeta("focus", next);
  }

  function addFocusItem() {
    updateMeta("focus", [...data.nowMeta.focus, ""]);
  }

  function removeFocusItem(index: number) {
    updateMeta(
      "focus",
      data.nowMeta.focus.filter((_, idx) => idx !== index),
    );
  }

  function updateQuickStat(index: number, field: "label" | "value", value: string) {
    const next = data.nowMeta.quickStats.map((stat, idx) =>
      idx === index ? { ...stat, [field]: value } : stat,
    );
    updateMeta("quickStats", next);
  }

  function addQuickStat() {
    updateMeta("quickStats", [...data.nowMeta.quickStats, { label: "", value: "" }]);
  }

  function removeQuickStat(index: number) {
    updateMeta(
      "quickStats",
      data.nowMeta.quickStats.filter((_, idx) => idx !== index),
    );
  }

  function updateShelfItem<K extends keyof ShelfItem>(
    index: number,
    field: K,
    value: ShelfItem[K],
  ) {
    setData((prev) => ({
      ...prev,
      shelfItems: prev.shelfItems.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addShelfItem() {
    setData((prev) => ({
      ...prev,
      shelfItems: [
        {
          title: "",
          creator: "",
          category: "tech",
          status: "in progress",
          note: "",
        },
        ...prev.shelfItems,
      ],
    }));
  }

  function removeShelfItem(index: number) {
    setData((prev) => ({
      ...prev,
      shelfItems: prev.shelfItems.filter((_, idx) => idx !== index),
    }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSaveNow(data);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyTs() {
    try {
      await navigator.clipboard.writeText(generatedTs);
      onToast("ok", "Copied ui/src/data/now.ts source to clipboard.");
    } catch {
      onToast("danger", "Clipboard access failed. Use Export now.ts instead.");
    }
  }

  function handleDownloadTs() {
    downloadTextFile("now.ts", generatedTs);
    onToast("ok", "Downloaded now.ts");
  }

  return (
    <section aria-labelledby="now-heading">
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">
            <Clock size={13} aria-hidden="true" />
            Content // /now Page
          </p>
          <h1 id="now-heading">/now Snapshot &amp; Media Shelf</h1>
          <p>
            Manage current focus items, snapshot stats, and the filterable media shelf
            backed by <code>ui/src/data/now.ts</code>.
          </p>
        </div>

        <div className="page-header-actions">
          <button type="button" className="btn btn-outline" onClick={handleCopyTs}>
            <Copy size={14} aria-hidden="true" />
            <span>Copy now.ts</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadTs}
          >
            <Download size={14} aria-hidden="true" />
            <span>Export now.ts</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={handleSave}
          >
            <Save size={14} aria-hidden="true" />
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      <div className="dash-stack">
        <div className="two-col">
          <div style={{ display: "grid", gap: "1.5rem" }}>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Snapshot Metadata</h2>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => updateMeta("updated", todayIsoDate())}
                >
                  Stamp Today
                </button>
              </div>
              <div className="panel-body" style={{ display: "grid", gap: "0.9rem" }}>
                <div className="form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="now-updated">
                      Updated Date
                    </label>
                    <input
                      id="now-updated"
                      type="date"
                      className="input input-mono"
                      value={data.nowMeta.updated}
                      onChange={(e) => updateMeta("updated", e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="now-location">
                      Location
                    </label>
                    <input
                      id="now-location"
                      className="input"
                      value={data.nowMeta.location}
                      onChange={(e) => updateMeta("location", e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="now-summary">
                    Summary
                  </label>
                  <textarea
                    id="now-summary"
                    className="textarea"
                    style={{ minHeight: "4.75rem" }}
                    value={data.nowMeta.summary}
                    onChange={(e) => updateMeta("summary", e.target.value)}
                  />
                </div>

                <div className="field">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span className="field-label">Current Focus</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={addFocusItem}
                    >
                      <Plus size={12} aria-hidden="true" />
                      <span>Add Line</span>
                    </button>
                  </div>
                  <div style={{ display: "grid", gap: "0.45rem" }}>
                    {data.nowMeta.focus.map((item, idx) => (
                      <div key={idx} style={{ display: "flex", gap: "0.4rem" }}>
                        <input
                          className="input"
                          value={item}
                          aria-label={`Focus item ${idx + 1}`}
                          onChange={(e) => updateFocusItem(idx, e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          aria-label={`Remove focus item ${idx + 1}`}
                          onClick={() => removeFocusItem(idx)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span className="field-label">Quick Stats</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={addQuickStat}
                    >
                      <Plus size={12} aria-hidden="true" />
                      <span>Add Stat</span>
                    </button>
                  </div>
                  <div style={{ display: "grid", gap: "0.45rem" }}>
                    {data.nowMeta.quickStats.map((stat, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1.4fr auto",
                          gap: "0.4rem",
                        }}
                      >
                        <input
                          className="input input-mono"
                          placeholder="Label"
                          value={stat.label}
                          onChange={(e) =>
                            updateQuickStat(idx, "label", e.target.value)
                          }
                        />
                        <input
                          className="input"
                          placeholder="Value"
                          value={stat.value}
                          onChange={(e) =>
                            updateQuickStat(idx, "value", e.target.value)
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          aria-label={`Remove stat ${idx + 1}`}
                          onClick={() => removeQuickStat(idx)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">
                  Media Shelf ({data.shelfItems.length})
                </h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={addShelfItem}
                >
                  <Plus size={13} aria-hidden="true" />
                  <span>Add Shelf Item</span>
                </button>
              </div>
              <div className="panel-body" style={{ display: "grid", gap: "0.85rem" }}>
                {data.shelfItems.length === 0 ? (
                  <div className="empty-state">No media shelf items yet.</div>
                ) : (
                  data.shelfItems.map((item, idx) => (
                    <div className="shelf-card" key={idx}>
                      <div className="shelf-card-head">
                        <span className="tag tag-primary">
                          #{idx + 1} // {item.category.toUpperCase()}
                        </span>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => removeShelfItem(idx)}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="form-grid-2">
                        <div className="field">
                          <label className="field-label">Title</label>
                          <input
                            className="input"
                            value={item.title}
                            onChange={(e) =>
                              updateShelfItem(idx, "title", e.target.value)
                            }
                            placeholder="Title"
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">Creator (optional)</label>
                          <input
                            className="input"
                            value={item.creator ?? ""}
                            onChange={(e) =>
                              updateShelfItem(idx, "creator", e.target.value)
                            }
                            placeholder="Director, artist, author..."
                          />
                        </div>
                      </div>

                      <div className="form-grid-3">
                        <div className="field">
                          <label className="field-label">Category</label>
                          <select
                            className="select input-mono"
                            value={item.category}
                            onChange={(e) =>
                              updateShelfItem(
                                idx,
                                "category",
                                e.target.value as ShelfCategory,
                              )
                            }
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label className="field-label">Status</label>
                          <input
                            className="input input-mono"
                            value={item.status}
                            onChange={(e) =>
                              updateShelfItem(idx, "status", e.target.value)
                            }
                            placeholder="watching / learning / on repeat"
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">Rating (optional)</label>
                          <input
                            className="input input-mono"
                            value={item.rating ?? ""}
                            onChange={(e) =>
                              updateShelfItem(idx, "rating", e.target.value)
                            }
                            placeholder="9/10"
                          />
                        </div>
                      </div>

                      <div className="field">
                        <label className="field-label">Note (optional)</label>
                        <input
                          className="input"
                          value={item.note ?? ""}
                          onChange={(e) =>
                            updateShelfItem(idx, "note", e.target.value)
                          }
                          placeholder="Short personal note"
                        />
                      </div>

                      <div className="form-grid-2">
                        <div className="field">
                          <label className="field-label">Link URL (optional)</label>
                          <input
                            className="input input-mono"
                            value={item.href ?? ""}
                            onChange={(e) =>
                              updateShelfItem(idx, "href", e.target.value)
                            }
                            placeholder="https://..."
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">Link Label (optional)</label>
                          <input
                            className="input"
                            value={item.hrefLabel ?? ""}
                            onChange={(e) =>
                              updateShelfItem(idx, "hrefLabel", e.target.value)
                            }
                            placeholder="Listen on YouTube"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="panel" style={{ position: "sticky", top: "4.75rem" }}>
            <div className="panel-header">
              <h2 className="panel-title">Generated ui/src/data/now.ts</h2>
              <span className="tag">TypeScript</span>
            </div>
            <div className="panel-body">
              <pre className="code-export-box" style={{ maxHeight: "38rem" }}>
                {generatedTs}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

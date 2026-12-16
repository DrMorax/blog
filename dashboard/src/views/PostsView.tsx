import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Copy,
  Download,
  FilePlus2,
  FileText,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  downloadTextFile,
  parsePostMarkdown,
  renderSimpleMarkdown,
  serializePostMarkdown,
  slugify,
  todayIsoDate,
} from "@/lib/format";
import type { BlogPostDraft } from "@/types";

interface PostsViewProps {
  posts: BlogPostDraft[];
  onSavePost: (post: BlogPostDraft, originalSlug: string | null) => Promise<void>;
  onDeletePost: (slug: string) => Promise<void>;
  onToast: (kind: "info" | "ok" | "danger", message: string) => void;
}

function createBlankPost(): BlogPostDraft {
  return {
    slug: "untitled-post",
    title: "Untitled Post",
    description: "",
    date: todayIsoDate(),
    updated_at: "",
    tags: ["dev"],
    draft: true,
    body: "## Intro\n\nStart writing here...",
  };
}

export function PostsView({
  posts,
  onSavePost,
  onDeletePost,
  onToast,
}: PostsViewProps) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    posts[0]?.slug ?? null,
  );
  const [editor, setEditor] = useState<BlogPostDraft>(
    posts[0] ?? createBlankPost(),
  );
  const [tagsText, setTagsText] = useState<string>(
    (posts[0]?.tags ?? ["dev"]).join(", "),
  );
  const [previewMode, setPreviewMode] = useState<"rendered" | "frontmatter">(
    "rendered",
  );
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function selectPost(post: BlogPostDraft) {
    setSelectedSlug(post.slug);
    setEditor({ ...post, tags: [...post.tags] });
    setTagsText(post.tags.join(", "));
  }

  function handleNewPost() {
    const fresh = createBlankPost();
    setSelectedSlug(null);
    setEditor(fresh);
    setTagsText(fresh.tags.join(", "));
  }

  function buildCurrentDraft(): BlogPostDraft {
    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    return {
      ...editor,
      slug: slugify(editor.slug || editor.title) || "untitled-post",
      tags: parsedTags,
      updated_at: editor.updated_at?.trim() || undefined,
    };
  }

  const serializedMarkdown = useMemo(
    () => serializePostMarkdown(buildCurrentDraft()),
    [editor, tagsText],
  );

  const renderedPreview = useMemo(
    () => renderSimpleMarkdown(editor.body),
    [editor.body],
  );

  async function handleSave() {
    const draft = buildCurrentDraft();
    if (!draft.title.trim()) {
      onToast("danger", "Post title is required.");
      return;
    }
    setSaving(true);
    try {
      await onSavePost(draft, selectedSlug);
      setSelectedSlug(draft.slug);
      setEditor(draft);
      setTagsText(draft.tags.join(", "));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedSlug) return;
    setSaving(true);
    try {
      await onDeletePost(selectedSlug);
      const next = posts.find((p) => p.slug !== selectedSlug);
      if (next) {
        selectPost(next);
      } else {
        handleNewPost();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(serializedMarkdown);
      onToast("ok", "Copied Astro Markdown with frontmatter to clipboard.");
    } catch {
      onToast("danger", "Clipboard access failed. Use Download .md instead.");
    }
  }

  function handleDownloadMarkdown() {
    const draft = buildCurrentDraft();
    downloadTextFile(`${draft.slug}.md`, serializedMarkdown);
    onToast("ok", `Downloaded ${draft.slug}.md`);
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parsePostMarkdown(file.name, text);
    setSelectedSlug(null);
    setEditor(parsed);
    setTagsText(parsed.tags.join(", "));
    onToast("info", `Imported ${file.name} into editor.`);
    e.target.value = "";
  }

  return (
    <section aria-labelledby="posts-heading">
      <div className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">
            <FileText size={13} aria-hidden="true" />
            Content // Blog Posts
          </p>
          <h1 id="posts-heading">Blog Post Composer</h1>
          <p>
            Draft, edit, and export Astro Content Collection posts matching{" "}
            <code>ui/src/content/blog/[slug].md</code>.
          </p>
        </div>

        <div className="page-header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            style={{ display: "none" }}
            onChange={handleImportFile}
          />
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} aria-hidden="true" />
            <span>Import .md</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleNewPost}
          >
            <FilePlus2 size={14} aria-hidden="true" />
            <span>New Post</span>
          </button>
        </div>
      </div>

      <div className="dash-stack">
        <div className="editor-layout">
          <aside className="post-list-rail" aria-label="Blog posts">
            <div className="panel-header">
              <h2 className="panel-title">Posts ({posts.length})</h2>
              {selectedSlug === null && <span className="tag tag-primary">NEW</span>}
            </div>
            {posts.length === 0 ? (
              <div className="empty-state">No posts yet.</div>
            ) : (
              posts.map((post) => (
                <button
                  key={post.slug}
                  type="button"
                  className={`post-rail-item ${selectedSlug === post.slug ? "active" : ""}`}
                  onClick={() => selectPost(post)}
                >
                  <span className="post-rail-title">{post.title}</span>
                  <span className="post-rail-meta">
                    <span>{post.date}</span>
                    <span className={`tag ${post.draft ? "tag-warn" : "tag-ok"}`}>
                      {post.draft ? "DRAFT" : "LIVE"}
                    </span>
                  </span>
                </button>
              ))
            )}
          </aside>

          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                {selectedSlug ? `Editing /post/${selectedSlug}` : "New Draft"}
              </h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleCopyMarkdown}
                >
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy .md</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleDownloadMarkdown}
                >
                  <Download size={13} aria-hidden="true" />
                  <span>Export .md</span>
                </button>
                {selectedSlug && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={saving}
                    onClick={handleDelete}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={saving}
                  onClick={handleSave}
                >
                  <Save size={13} aria-hidden="true" />
                  <span>{saving ? "Saving..." : "Save"}</span>
                </button>
              </div>
            </div>

            <div className="panel-body" style={{ display: "grid", gap: "1rem" }}>
              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="post-title">
                    Title
                  </label>
                  <input
                    id="post-title"
                    className="input"
                    value={editor.title}
                    onChange={(e) =>
                      setEditor((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="Post title"
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="post-slug">
                    Slug (filename without .md)
                  </label>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <input
                      id="post-slug"
                      className="input input-mono"
                      value={editor.slug}
                      onChange={(e) =>
                        setEditor((prev) => ({ ...prev, slug: e.target.value }))
                      }
                      placeholder="my-post-slug"
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      title="Generate slug from title"
                      onClick={() =>
                        setEditor((prev) => ({
                          ...prev,
                          slug: slugify(prev.title) || prev.slug,
                        }))
                      }
                    >
                      Auto
                    </button>
                  </div>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="post-desc">
                  Description
                </label>
                <input
                  id="post-desc"
                  className="input"
                  value={editor.description}
                  onChange={(e) =>
                    setEditor((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Short summary for feed cards and OpenGraph meta"
                />
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label className="field-label" htmlFor="post-date">
                    Date (YYYY-MM-DD)
                  </label>
                  <input
                    id="post-date"
                    type="date"
                    className="input input-mono"
                    value={editor.date}
                    onChange={(e) =>
                      setEditor((prev) => ({ ...prev, date: e.target.value }))
                    }
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="post-updated">
                    Updated At (optional)
                  </label>
                  <input
                    id="post-updated"
                    type="date"
                    className="input input-mono"
                    value={editor.updated_at ?? ""}
                    onChange={(e) =>
                      setEditor((prev) => ({
                        ...prev,
                        updated_at: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="post-tags">
                    Tags (comma separated)
                  </label>
                  <input
                    id="post-tags"
                    className="input input-mono"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="dev, anime, movies"
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                }}
              >
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={editor.draft}
                    onChange={(e) =>
                      setEditor((prev) => ({ ...prev, draft: e.target.checked }))
                    }
                  />
                  <span>Mark as draft (excluded from static routes &amp; feed)</span>
                </label>

                <div className="tab-group" role="tablist" aria-label="Preview format">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewMode === "rendered"}
                    className={`tab-btn ${previewMode === "rendered" ? "active" : ""}`}
                    onClick={() => setPreviewMode("rendered")}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewMode === "frontmatter"}
                    className={`tab-btn ${previewMode === "frontmatter" ? "active" : ""}`}
                    onClick={() => setPreviewMode("frontmatter")}
                  >
                    Raw .md
                  </button>
                </div>
              </div>

              <div className="editor-body-split">
                <div className="field" style={{ alignContent: "start" }}>
                  <label className="field-label" htmlFor="post-body">
                    Markdown Body
                  </label>
                  <textarea
                    id="post-body"
                    className="textarea input-mono"
                    style={{ minHeight: "20rem" }}
                    value={editor.body}
                    onChange={(e) =>
                      setEditor((prev) => ({ ...prev, body: e.target.value }))
                    }
                    placeholder="Write your post in Markdown..."
                  />
                </div>

                <div className="field" style={{ alignContent: "start" }}>
                  <span className="field-label">
                    {previewMode === "rendered"
                      ? "Live Preview"
                      : "Generated Astro Markdown"}
                  </span>
                  {previewMode === "rendered" ? (
                    <div
                      className="markdown-preview"
                      dangerouslySetInnerHTML={{ __html: renderedPreview }}
                    />
                  ) : (
                    <pre className="code-export-box">{serializedMarkdown}</pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

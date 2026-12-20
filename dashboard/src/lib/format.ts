import type { BlogPostDraft, NowData } from "@/types";

const GUESTBOOK_REPLY_DELIMITER_RE = /\s---(?:\s|$)/;

export function hasGuestbookReplyDelimiter(raw: string): boolean {
  return GUESTBOOK_REPLY_DELIMITER_RE.test(raw);
}

export function splitGuestbookReply(raw: string): { body: string; reply: string } {
  const match = GUESTBOOK_REPLY_DELIMITER_RE.exec(raw);
  if (!match) {
    return { body: raw, reply: "" };
  }
  const body = raw.slice(0, match.index).trimEnd();
  const reply = raw.slice(match.index + match[0].length).trim();
  if (!body || !reply) {
    return { body: raw, reply: "" };
  }
  return { body, reply };
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatTimestamp(value: string): string {
  if (!value) return "-";
  const normalized = value.includes("T")
    ? value
    : value.replace(" ", "T") + "Z";
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function yamlQuote(value: string): string {
  return JSON.stringify(value);
}

export function serializePostMarkdown(post: BlogPostDraft): string {
  const lines = [
    "---",
    `title: ${yamlQuote(post.title)}`,
    `description: ${yamlQuote(post.description)}`,
    `date: ${yamlQuote(post.date)}`,
  ];

  if (post.updated_at && post.updated_at.trim()) {
    lines.push(`updated_at: ${yamlQuote(post.updated_at.trim())}`);
  }

  const cleanTags = post.tags
    .map((t) => t.trim())
    .filter(Boolean)
    .map(yamlQuote)
    .join(", ");

  lines.push(`tags: [${cleanTags}]`);
  lines.push(`draft: ${post.draft ? "true" : "false"}`);
  lines.push("---");
  lines.push("");
  lines.push(post.body.trimEnd());
  lines.push("");

  return lines.join("\n");
}

export function parsePostMarkdown(
  filename: string,
  content: string,
): BlogPostDraft {
  const fallbackSlug =
    slugify(filename.replace(/\.mdx?$/i, "")) || "untitled-post";
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return {
      slug: fallbackSlug,
      title: fallbackSlug,
      description: "",
      date: todayIsoDate(),
      tags: [],
      draft: true,
      body: content.trim(),
    };
  }

  const [, rawFrontmatter, rawBody] = match;
  const meta: Record<string, string> = {};
  for (const line of rawFrontmatter.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    meta[key] = val;
  }

  const unquote = (v?: string) => {
    if (!v) return "";
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      return v.slice(1, -1);
    }
    return v;
  };

  let tags: string[] = [];
  if (meta.tags) {
    const inner = meta.tags.replace(/^\[|\]$/g, "").trim();
    if (inner) {
      tags = inner
        .split(",")
        .map((t) => unquote(t.trim()))
        .filter(Boolean);
    }
  }

  return {
    slug: fallbackSlug,
    title: unquote(meta.title) || fallbackSlug,
    description: unquote(meta.description),
    date: unquote(meta.date) || todayIsoDate(),
    updated_at: unquote(meta.updated_at) || undefined,
    tags,
    draft: meta.draft === "true",
    body: rawBody.trim(),
  };
}

export function generateNowTs(data: NowData): string {
  const focusLines = data.nowMeta.focus
    .filter((line) => line.trim().length > 0)
    .map((line) => `    ${JSON.stringify(line)},`)
    .join("\n");

  const statsLines = data.nowMeta.quickStats
    .filter((s) => s.label.trim() || s.value.trim())
    .map(
      (s) =>
        `    { label: ${JSON.stringify(s.label)}, value: ${JSON.stringify(s.value)} },`,
    )
    .join("\n");

  const shelfBlocks = data.shelfItems
    .map((item) => {
      const props: string[] = [`    title: ${JSON.stringify(item.title)},`];
      if (item.creator?.trim()) {
        props.push(`    creator: ${JSON.stringify(item.creator.trim())},`);
      }
      props.push(`    category: ${JSON.stringify(item.category)},`);
      props.push(`    status: ${JSON.stringify(item.status)},`);
      if (item.note?.trim()) {
        props.push(`    note: ${JSON.stringify(item.note.trim())},`);
      }
      if (item.rating?.trim()) {
        props.push(`    rating: ${JSON.stringify(item.rating.trim())},`);
      }
      if (item.href?.trim()) {
        props.push(`    href: ${JSON.stringify(item.href.trim())},`);
      }
      if (item.hrefLabel?.trim()) {
        props.push(`    hrefLabel: ${JSON.stringify(item.hrefLabel.trim())},`);
      }
      return `  {\n${props.join("\n")}\n  },`;
    })
    .join("\n");

  return `export type ShelfCategory = "anime" | "movies" | "music" | "tech";

export interface ShelfItem {
  title: string;
  creator?: string;
  category: ShelfCategory;
  status: string;
  rating?: string;
  href?: string;
  note?: string;
  hrefLabel?: string;
}

export const nowMeta = {
  updated: ${JSON.stringify(data.nowMeta.updated)},
  location: ${JSON.stringify(data.nowMeta.location)},
  summary: ${JSON.stringify(data.nowMeta.summary)},
  focus: [
${focusLines}
  ],
  quickStats: [
${statsLines}
  ],
};

export const shelfItems: ShelfItem[] = [
${shelfBlocks}
];
`;
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderInlineMarkdown(escapedLine: string): string {
  return escapedLine
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      '<span class="tag">[IMG: $1 &rarr; $2]</span>',
    )
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
    );
}

export function renderSimpleMarkdown(source: string): string {
  const lines = source.split(/\r?\n/);
  const out: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    if (rawLine.trim().startsWith("```")) {
      closeList();
      if (inCode) {
        out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }

    const trimmed = rawLine.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      out.push(
        `<h${level}>${renderInlineMarkdown(escapeHtml(heading[2]))}</h${level}>`,
      );
      continue;
    }

    if (trimmed.startsWith("> ")) {
      closeList();
      out.push(
        `<blockquote>${renderInlineMarkdown(escapeHtml(trimmed.slice(2)))}</blockquote>`,
      );
      continue;
    }

    const listMatch =
      trimmed.match(/^[-*]\s+(.*)$/) || trimmed.match(/^\d+\.\s+(.*)$/);
    if (listMatch) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${renderInlineMarkdown(escapeHtml(listMatch[1]))}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInlineMarkdown(escapeHtml(trimmed))}</p>`);
  }

  closeList();
  if (inCode) {
    out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }

  return out.join("\n");
}

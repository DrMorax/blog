// AI generated mock data
import type {
  AnalyticsOverview,
  BlogPostDraft,
  GuestbookEntry,
  NowData,
} from "@/types";

export const DEFAULT_API_URL = import.meta.env.PROD
  ? "https://api.morax.dev"
  : "http://localhost:4000";

export const MOCK_ANALYTICS: AnalyticsOverview = {
  siteVisitors: 1842,
  totalPostViews: 614,
  postViews: [
    {
      slug: "chainsaw-man-reze-arc",
      visitors: 378,
      lastVisit: "2026-12-16T09:42:00Z",
    },
    { slug: "hackers-1995", visitors: 236, lastVisit: "2026-12-16T08:15:00Z" },
  ],
  census: {
    total: 412,
    counts: {
      geo: 118,
      hydro: 84,
      electro: 71,
      pyro: 49,
      anemo: 41,
      cryo: 26,
      dendro: 16,
      abyss: 7,
    },
    entries: [
      { palette: "geo", count: 118 },
      { palette: "hydro", count: 84 },
      { palette: "electro", count: 71 },
      { palette: "pyro", count: 49 },
      { palette: "anemo", count: 41 },
      { palette: "cryo", count: 26 },
      { palette: "dendro", count: 16 },
      { palette: "abyss", count: 7 },
    ],
  },
  guestbook: {
    pending: 3,
    published: 4,
    total: 7,
  },
  adminApiAvailable: true,
};

export const MOCK_GUESTBOOK: GuestbookEntry[] = [
  {
    id: 48,
    name: "kestrel",
    message:
      "Love the Swiss grid redesign and the elemental theme reactions. Found the abyss easter egg too.",
    ip_address: "8a91f4c02e1b7d33",
    is_published: 0,
    created_at: "2026-12-16T10:12:00Z",
  },
  {
    id: 47,
    name: "crypto-promo-bot",
    message: "BUY CHEAP BACKLINKS FAST >>> http://spam.invalid/seo",
    ip_address: "deadbeef0042a19c",
    is_published: 0,
    created_at: "2026-12-16T09:51:00Z",
  },
  {
    id: 46,
    name: "Anon",
    message: "Another spam drop from the same IP hash so you can test Nuke IP.",
    ip_address: "deadbeef0042a19c",
    is_published: 0,
    created_at: "2026-12-16T09:49:00Z",
  },
  {
    id: 45,
    name: "nadia",
    message:
      "Great writeup on Chainsaw Man Reze Arc. Also cool seeing another Nekoweb mirror out in the wild!",
    ip_address: "3f2291bc74a0e811",
    is_published: 1,
    created_at: "2026-12-14T18:30:00Z",
  },
  {
    id: 44,
    name: "0xbyte",
    message:
      "Typed sudo rm -rf / in the quake terminal and panicked for half a second. 10/10.",
    ip_address: "7c1049fa1192bd04",
    is_published: 1,
    created_at: "2026-12-12T22:05:00Z",
  },
  {
    id: 43,
    name: "rin",
    message:
      "Cleanest personal site I've visited all week. Bookmarking the RSS feed.",
    ip_address: "91d4a8e2203f5c67",
    is_published: 1,
    created_at: "2026-12-09T14:19:00Z",
  },
  {
    id: 42,
    name: "Anon",
    message: "Hello from Tokyo Night dark mode!",
    ip_address: "4e76bc0912df33a1",
    is_published: 1,
    created_at: "2026-12-04T07:45:00Z",
  },
];

export const INITIAL_POSTS: BlogPostDraft[] = [
  {
    slug: "chainsaw-man-reze-arc",
    title: "Chainsaw Man: Reze Arc",
    description: "Notes and reflections after watching the Reze Arc film.",
    date: "2025-11-28",
    tags: ["anime", "movies"],
    draft: false,
    body: `![Chainsaw Man Reze Arc cover](/blog/chainsaw-man-reze-arc/cover.jpg)\n\nDraft preview body synced with the \`ui/src/content/blog/\` Astro frontmatter schema.\n\n## Highlights\n\n- Sharp pacing and soundtrack\n- Export directly as \`[slug].md\` or sync via \`api.morax.dev\``,
  },
  {
    slug: "hackers-1995",
    title: "Hackers (1995)",
    description: "My thoughts on the 1995 movie Hackers after watching it",
    date: "2025-10-26",
    tags: ["entertainment", "movies"],
    draft: false,
    body: `![Hackers (1995) movie cover art](/blog/hackers-1995/cover.jpg)\n\nI watched Hackers for the first time and most of it just felt kinda dull.\n\nWhat stood out to me, though, was the Hacker Manifesto.\n\n5.5/10`,
  },
  {
    slug: "building-dash-morax-dev",
    title: "Building dash.morax.dev",
    description:
      "Notes on designing a Swiss Grid admin console for my personal site.",
    date: "2026-12-16",
    tags: ["dev", "meta"],
    draft: true,
    body: `## Why a dedicated dashboard?\n\nModerating guestbook entries and keeping \`/now\` fresh should take seconds, not SSH + raw SQLite queries.`,
  },
];

export const INITIAL_NOW_DATA: NowData = {
  nowMeta: {
    updated: "2026-11-28",
    location: "Iraq",
    summary:
      "A living snapshot of what I'm currently focused on, listening to, watching, and tinkering with.",
    focus: [
      "Studying cybersecurity",
      "Dabbling in C and lower-level systems programming.",
      "Polishing morax.dev",
    ],
    quickStats: [
      { label: "Location", value: "Iraq" },
      { label: "Main stack", value: "TypeScript, Go, C" },
      { label: "Studying", value: "Cybersecurity" },
    ],
  },
  shelfItems: [
    {
      title: "Neon Genesis: Evangelion",
      creator: "Hideaki Anno",
      category: "anime",
      status: "watching",
      note: "Just finished the first episode. Looks promising",
      rating: "?/10",
    },
    {
      title: "Swan Lake",
      creator: "Pyotr Ilyich Tchaikovsky",
      category: "music",
      status: "on repeat",
      note: "Don't wait for my opinion, just listen to it",
      href: "https://www.youtube.com/watch?v=F2d_vv2w--8",
      hrefLabel: "Listen on YouTube",
    },
    {
      title: "Ghost",
      note: "Building my own shell as a learning experience. Creative name, I know",
      category: "tech",
      status: "learning",
    },
  ],
};

export type ShelfCategory = "anime" | "movies" | "music" | "tech";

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
};

export const shelfItems: ShelfItem[] = [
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
];

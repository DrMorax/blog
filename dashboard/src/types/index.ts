export type DashboardTab = "overview" | "guestbook" | "posts" | "now";

export type SessionMode = "live" | "preview";

export interface AuthSession {
  mode: SessionMode;
  apiUrl: string;
  token: string;
  remember: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface CensusEntry {
  palette: string;
  count: number;
}

export interface CensusData {
  total: number;
  counts: Record<string, number>;
  entries: CensusEntry[];
}

export interface PostViewStat {
  slug: string;
  visitors: number;
  lastVisit?: string;
}

export interface GuestbookCounts {
  pending: number;
  published: number;
  total: number;
}

export interface AnalyticsOverview {
  siteVisitors: number;
  totalPostViews: number;
  postViews: PostViewStat[];
  census: CensusData;
  guestbook: GuestbookCounts;
  adminApiAvailable: boolean;
}

export interface GuestbookEntry {
  id: number;
  name: string;
  message: string;
  ip_address?: string;
  is_published: number | boolean;
  created_at: string;
}

export interface GuestbookUpdateInput {
  name: string;
  message: string;
  is_published?: boolean;
}

export type GuestbookFilter = "pending" | "published" | "all";

export interface BlogPostDraft {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated_at?: string;
  tags: string[];
  draft: boolean;
  body: string;
}

export type ShelfCategory = "anime" | "movies" | "music" | "tech";

export interface QuickStat {
  label: string;
  value: string;
}

export interface NowMeta {
  updated: string;
  location: string;
  summary: string;
  focus: string[];
  quickStats: QuickStat[];
}

export interface ShelfItem {
  title: string;
  creator?: string;
  category: ShelfCategory;
  status: string;
  rating?: string;
  href?: string;
  hrefLabel?: string;
  note?: string;
}

export interface NowData {
  nowMeta: NowMeta;
  shelfItems: ShelfItem[];
}

export interface ToastItem {
  id: string;
  kind: "info" | "ok" | "danger";
  message: string;
}

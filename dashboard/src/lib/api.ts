import type {
  AnalyticsOverview,
  ApiEnvelope,
  BlogPostDraft,
  CensusData,
  GuestbookEntry,
  GuestbookFilter,
  GuestbookUpdateInput,
  NowData,
} from "@/types";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export class DashboardApiClient {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.token = token.trim();
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    requiresAuth = true,
  ): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (requiresAuth && this.token) {
      headers.set("Authorization", `Bearer ${this.token}`);
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
      });
    } catch {
      throw new ApiError(
        `Could not reach ${this.baseUrl}. Check that the API server is running and allows this origin via CORS.`,
        0,
      );
    }

    const rawText = await response.text();
    let parsed: ApiEnvelope<T> | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as ApiEnvelope<T>;
      } catch {
        parsed = null;
      }
    }

    if (!response.ok || (parsed && parsed.success === false)) {
      const msg =
        parsed?.message ||
        `HTTP ${response.status} ${response.statusText || "Request failed"}`;
      throw new ApiError(msg, response.status);
    }

    if (parsed && "data" in parsed && parsed.data !== undefined) {
      return parsed.data;
    }

    return parsed as unknown as T;
  }

  /**
   * Verifies connectivity + token.
   * Calls GET /admin/ping first; if the server does not have /admin routes yet (404),
   * falls back to GET /visitors so the user can still inspect public telemetry.
   */
  async verifySession(): Promise<{ adminApiAvailable: boolean }> {
    try {
      await this.request<unknown>("/admin/ping", { method: "GET" }, true);
      return { adminApiAvailable: true };
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 403) {
          throw err;
        }
        if (err.status === 404 || err.status === 405) {
          // Verify base API reachability using existing public endpoint
          await this.request<{ visitors: number }>("/visitors", { method: "GET" }, false);
          return { adminApiAvailable: false };
        }
      }
      throw err;
    }
  }

  async getAnalytics(): Promise<AnalyticsOverview> {
    try {
      const data = await this.request<Omit<AnalyticsOverview, "adminApiAvailable">>(
        "/admin/analytics",
        { method: "GET" },
        true,
      );
      return {
        ...data,
        adminApiAvailable: true,
      };
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 405)) {
        return this.getPublicAnalyticsFallback();
      }
      throw err;
    }
  }

  private async getPublicAnalyticsFallback(): Promise<AnalyticsOverview> {
    const [visitorsRes, censusRes, guestbookRes] = await Promise.all([
      this.request<{ visitors: number }>("/visitors", { method: "GET" }, false),
      this.request<CensusData>("/census", { method: "GET" }, false),
      this.request<GuestbookEntry[]>("/guestbook", { method: "GET" }, false),
    ]);

    const publishedList = Array.isArray(guestbookRes) ? guestbookRes : [];

    return {
      siteVisitors: visitorsRes?.visitors ?? 0,
      totalPostViews: 0,
      postViews: [],
      census: censusRes ?? { total: 0, counts: {}, entries: [] },
      guestbook: {
        pending: 0,
        published: publishedList.length,
        total: publishedList.length,
      },
      adminApiAvailable: false,
    };
  }

  async listGuestbook(
    filter: GuestbookFilter = "all",
  ): Promise<{ entries: GuestbookEntry[]; adminApiAvailable: boolean }> {
    try {
      const entries = await this.request<GuestbookEntry[]>(
        `/admin/guestbook?status=${encodeURIComponent(filter)}`,
        { method: "GET" },
        true,
      );
      return {
        entries: Array.isArray(entries) ? entries : [],
        adminApiAvailable: true,
      };
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 405)) {
        const pub = await this.request<GuestbookEntry[]>(
          "/guestbook",
          { method: "GET" },
          false,
        );
        const normalized = (Array.isArray(pub) ? pub : []).map((entry) => ({
          ...entry,
          is_published: 1,
        }));
        return {
          entries: filter === "pending" ? [] : normalized,
          adminApiAvailable: false,
        };
      }
      throw err;
    }
  }

  async updateGuestbookEntry(
    id: number,
    payload: GuestbookUpdateInput,
  ): Promise<GuestbookEntry> {
    return this.request<GuestbookEntry>(
      `/admin/guestbook/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  async acceptGuestbookEntry(id: number): Promise<void> {
    await this.request<unknown>(
      `/admin/guestbook/${id}/accept`,
      { method: "POST" },
      true,
    );
  }

  async deleteGuestbookEntry(id: number): Promise<void> {
    await this.request<unknown>(
      `/admin/guestbook/${id}`,
      { method: "DELETE" },
      true,
    );
  }

  async nukeGuestbookByIp(ipHash: string): Promise<void> {
    await this.request<unknown>(
      `/admin/guestbook/ip/${encodeURIComponent(ipHash)}`,
      { method: "DELETE" },
      true,
    );
  }

  async listPosts(): Promise<BlogPostDraft[]> {
    const posts = await this.request<BlogPostDraft[]>(
      "/admin/content/posts",
      { method: "GET" },
      true,
    );
    return Array.isArray(posts) ? posts : [];
  }

  async savePost(
    post: BlogPostDraft,
    originalSlug: string | null,
  ): Promise<BlogPostDraft> {
    const isNew = originalSlug === null;
    const path = isNew
      ? "/admin/content/posts"
      : `/admin/content/posts/${encodeURIComponent(originalSlug)}`;
    const method = isNew ? "POST" : "PUT";
    return this.request<BlogPostDraft>(
      path,
      {
        method,
        body: JSON.stringify(post),
      },
      true,
    );
  }

  async deletePost(slug: string): Promise<void> {
    await this.request<unknown>(
      `/admin/content/posts/${encodeURIComponent(slug)}`,
      { method: "DELETE" },
      true,
    );
  }

  async getNowData(): Promise<NowData> {
    return this.request<NowData>("/admin/content/now", { method: "GET" }, true);
  }

  async saveNowData(data: NowData): Promise<NowData> {
    return this.request<NowData>(
      "/admin/content/now",
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      true,
    );
  }
}

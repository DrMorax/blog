import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/Navbar";
import { ToastStack } from "@/components/ToastStack";
import { ApiError, DashboardApiClient } from "@/lib/api";
import {
  INITIAL_NOW_DATA,
  INITIAL_POSTS,
  MOCK_ANALYTICS,
  MOCK_GUESTBOOK,
} from "@/lib/mockData";
import { applyTheme, loadStoredTheme, type ThemeMode } from "@/lib/theme";
import { GuestbookView } from "@/views/GuestbookView";
import { NowEditorView } from "@/views/NowEditorView";
import { OverviewView } from "@/views/OverviewView";
import { PostsView } from "@/views/PostsView";
import type {
  AnalyticsOverview,
  AuthSession,
  BlogPostDraft,
  DashboardTab,
  GuestbookEntry,
  GuestbookUpdateInput,
  NowData,
  ToastItem,
} from "@/types";

const SESSION_KEY = "morax-dash-session";
const LOCAL_POSTS_KEY = "morax-dash-local-posts";
const LOCAL_NOW_KEY = "morax-dash-local-now";

function loadStoredSession(): AuthSession | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && parsed.apiUrl && parsed.token && parsed.mode) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: AuthSession | null): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    if (!session) return;
    const serialized = JSON.stringify(session);
    if (session.remember && session.mode === "live") {
      localStorage.setItem(SESSION_KEY, serialized);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage errors
  }
}

function readHashTab(): DashboardTab {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (
    hash === "overview" ||
    hash === "guestbook" ||
    hash === "posts" ||
    hash === "now"
  ) {
    return hash;
  }
  return "overview";
}

function loadLocalPosts(): BlogPostDraft[] {
  try {
    const raw = localStorage.getItem(LOCAL_POSTS_KEY);
    if (!raw) return INITIAL_POSTS;
    const parsed = JSON.parse(raw) as BlogPostDraft[];
    return Array.isArray(parsed) ? parsed : INITIAL_POSTS;
  } catch {
    return INITIAL_POSTS;
  }
}

function loadLocalNow(): NowData {
  try {
    const raw = localStorage.getItem(LOCAL_NOW_KEY);
    if (!raw) return INITIAL_NOW_DATA;
    return JSON.parse(raw) as NowData;
  } catch {
    return INITIAL_NOW_DATA;
  }
}

export function App() {
  const [theme, setTheme] = useState(loadStoredTheme);
  const [session, setSession] = useState<AuthSession | null>(loadStoredSession);
  const [activeTab, setActiveTab] = useState<DashboardTab>(readHashTab);

  const [analytics, setAnalytics] = useState<AnalyticsOverview>(MOCK_ANALYTICS);
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>(MOCK_GUESTBOOK);
  const [guestbookAdminAvailable, setGuestbookAdminAvailable] = useState(true);
  const [posts, setPosts] = useState<BlogPostDraft[]>(loadLocalPosts);
  const [nowData, setNowData] = useState<NowData>(loadLocalNow);

  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [loadingGuestbook, setLoadingGuestbook] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    applyTheme(theme.mode, theme.palette);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => setActiveTab(readHashTab());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const pushToast = useCallback(
    (kind: ToastItem["kind"], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const apiClient = useMemo(() => {
    if (!session || session.mode !== "live") return null;
    return new DashboardApiClient(session.apiUrl, session.token);
  }, [session]);

  const handleSelectTab = useCallback((tab: DashboardTab) => {
    setActiveTab(tab);
    window.location.hash = `/${tab}`;
  }, []);

  const handleAuthenticate = useCallback(
    (nextSession: AuthSession) => {
      saveStoredSession(nextSession);
      setSession(nextSession);
      pushToast(
        "ok",
        nextSession.mode === "preview"
          ? "Preview mode active with local mock data."
          : `Connected to ${nextSession.apiUrl}`,
      );
    },
    [pushToast],
  );

  const handleLogout = useCallback(() => {
    saveStoredSession(null);
    setSession(null);
    pushToast("info", "Dashboard locked and token cleared.");
  }, [pushToast]);

  const syncAnalytics = useCallback(async () => {
    if (!session) return;
    if (session.mode === "preview" || !apiClient) {
      return;
    }

    setLoadingAnalytics(true);
    try {
      const data = await apiClient.getAnalytics();
      setAnalytics(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        handleLogout();
        return;
      }
      pushToast(
        "danger",
        err instanceof Error ? err.message : "Failed to load analytics.",
      );
    } finally {
      setLoadingAnalytics(false);
    }
  }, [apiClient, handleLogout, pushToast, session]);

  const syncGuestbook = useCallback(async () => {
    if (!session) return;
    if (session.mode === "preview" || !apiClient) {
      setGuestbookAdminAvailable(true);
      return;
    }

    setLoadingGuestbook(true);
    try {
      const res = await apiClient.listGuestbook("all");
      setGuestbook(res.entries);
      setGuestbookAdminAvailable(res.adminApiAvailable);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        handleLogout();
        return;
      }
      pushToast(
        "danger",
        err instanceof Error ? err.message : "Failed to load guestbook.",
      );
    } finally {
      setLoadingGuestbook(false);
    }
  }, [apiClient, handleLogout, pushToast, session]);

  const syncContent = useCallback(async () => {
    if (!apiClient) return;
    try {
      const remotePosts = await apiClient.listPosts();
      if (remotePosts.length > 0) setPosts(remotePosts);
    } catch {
      // Admin content API optional until wired in server/
    }
    try {
      const remoteNow = await apiClient.getNowData();
      if (remoteNow?.nowMeta) setNowData(remoteNow);
    } catch {
      // Admin content API optional until wired in server/
    }
  }, [apiClient]);

  useEffect(() => {
    if (!session) return;
    if (session.mode === "preview") {
      setAnalytics(MOCK_ANALYTICS);
      setGuestbook(MOCK_GUESTBOOK);
      setGuestbookAdminAvailable(true);
      return;
    }
    void syncAnalytics();
    void syncGuestbook();
    void syncContent();
  }, [session, syncAnalytics, syncGuestbook, syncContent]);

  // Keep analytics guestbook counts in sync with local moderation actions
  useEffect(() => {
    if (!session) return;
    if (session.mode === "live" && !guestbookAdminAvailable) return;
    const pending = guestbook.filter(
      (g) => g.is_published === 0 || g.is_published === false,
    ).length;
    const published = guestbook.length - pending;
    setAnalytics((prev) => ({
      ...prev,
      guestbook: { pending, published, total: guestbook.length },
    }));
  }, [guestbook, guestbookAdminAvailable, session]);

  const pendingGuestbookCount = useMemo(
    () =>
      guestbook.filter((g) => g.is_published === 0 || g.is_published === false)
        .length,
    [guestbook],
  );

  async function handleUpdateGuestbook(
    id: number,
    update: GuestbookUpdateInput,
  ): Promise<boolean> {
    let updatedEntry: GuestbookEntry | null = null;
    if (session?.mode === "live" && apiClient) {
      try {
        updatedEntry = await apiClient.updateGuestbookEntry(id, update);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          handleLogout();
          return false;
        }
        pushToast(
          "danger",
          err instanceof Error ? err.message : "Failed to update message.",
        );
        return false;
      }
    }

    const normalizedName = update.name.trim() || "Anon";
    const normalizedMessage = update.message.trim();

    setGuestbook((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (updatedEntry) return updatedEntry;
        return {
          ...item,
          name: normalizedName,
          message: normalizedMessage,
          is_published:
            update.is_published !== undefined
              ? update.is_published
                ? 1
                : 0
              : item.is_published,
        };
      }),
    );
    pushToast("ok", `Updated guestbook entry #${id}.`);
    return true;
  }

  async function handleAcceptGuestbook(id: number) {
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.acceptGuestbookEntry(id);
      } catch (err) {
        pushToast(
          "danger",
          err instanceof Error ? err.message : "Failed to approve message.",
        );
        return;
      }
    }
    setGuestbook((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_published: 1 } : item,
      ),
    );
    pushToast("ok", `Approved guestbook entry #${id}.`);
  }

  async function handleDeleteGuestbook(id: number) {
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.deleteGuestbookEntry(id);
      } catch (err) {
        pushToast(
          "danger",
          err instanceof Error ? err.message : "Failed to delete message.",
        );
        return;
      }
    }
    setGuestbook((prev) => prev.filter((item) => item.id !== id));
    pushToast("info", `Deleted guestbook entry #${id}.`);
  }

  async function handleNukeGuestbookIp(ipHash: string) {
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.nukeGuestbookByIp(ipHash);
      } catch (err) {
        pushToast(
          "danger",
          err instanceof Error ? err.message : "Failed to nuke IP entries.",
        );
        return;
      }
    }
    setGuestbook((prev) => prev.filter((item) => item.ip_address !== ipHash));
    pushToast("danger", `Nuked all entries from IP ${ipHash.slice(0, 10)}.`);
  }

  async function handleSavePost(
    post: BlogPostDraft,
    originalSlug: string | null,
  ) {
    let syncedRemote = false;
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.savePost(post, originalSlug);
        syncedRemote = true;
      } catch (err) {
        if (err instanceof ApiError && err.status !== 404 && err.status !== 405) {
          pushToast("danger", err.message);
          return;
        }
      }
    }

    setPosts((prev) => {
      const filtered = prev.filter(
        (p) => p.slug !== originalSlug && p.slug !== post.slug,
      );
      const next = [post, ...filtered];
      try {
        localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });

    pushToast(
      "ok",
      syncedRemote
        ? `Saved "${post.title}" to API.`
        : `Saved "${post.title}" locally (use Export .md to commit to ui/).`,
    );
  }

  async function handleDeletePost(slug: string) {
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.deletePost(slug);
      } catch (err) {
        if (err instanceof ApiError && err.status !== 404 && err.status !== 405) {
          pushToast("danger", err.message);
          return;
        }
      }
    }

    setPosts((prev) => {
      const next = prev.filter((p) => p.slug !== slug);
      try {
        localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    pushToast("info", `Removed "${slug}".`);
  }

  async function handleSaveNow(nextData: NowData) {
    let syncedRemote = false;
    if (session?.mode === "live" && apiClient) {
      try {
        await apiClient.saveNowData(nextData);
        syncedRemote = true;
      } catch (err) {
        if (err instanceof ApiError && err.status !== 404 && err.status !== 405) {
          pushToast("danger", err.message);
          return;
        }
      }
    }

    setNowData(nextData);
    try {
      localStorage.setItem(LOCAL_NOW_KEY, JSON.stringify(nextData));
    } catch {
      // Ignore storage errors
    }

    pushToast(
      "ok",
      syncedRemote
        ? "Saved /now snapshot to API."
        : "Saved /now locally (use Copy/Export now.ts for ui/src/data/now.ts).",
    );
  }

  const handleChangeMode = useCallback((mode: ThemeMode) => {
    setTheme((prev) => ({ ...prev, mode }));
  }, []);

  const handleChangePalette = useCallback((palette: string) => {
    setTheme((prev) => ({ ...prev, palette }));
  }, []);

  if (!session) {
    return (
      <>
        <AuthGate
          mode={theme.mode}
          palette={theme.palette}
          onChangeMode={handleChangeMode}
          onChangePalette={handleChangePalette}
          onAuthenticate={handleAuthenticate}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) =>
            setToasts((prev) => prev.filter((toast) => toast.id !== id))
          }
        />
      </>
    );
  }

  return (
    <div className="site-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        pendingGuestbookCount={pendingGuestbookCount}
        sessionMode={session.mode}
        mode={theme.mode}
        palette={theme.palette}
        onChangeMode={handleChangeMode}
        onChangePalette={handleChangePalette}
        onLogout={handleLogout}
      />

      <main className="dash-main">
        {session.mode === "preview" && (
          <div style={{ paddingTop: "1rem" }}>
            <div className="notice-banner">
              <span>
                PREVIEW MODE // Changes modify local browser state only. Lock the
                dashboard to connect with an admin bearer token.
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
              >
                Switch to Live Token
              </button>
            </div>
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewView
            analytics={analytics}
            loading={loadingAnalytics}
            sessionMode={session.mode}
            onRefresh={() => void syncAnalytics()}
            onNavigate={handleSelectTab}
          />
        )}

        {activeTab === "guestbook" && (
          <GuestbookView
            entries={guestbook}
            loading={loadingGuestbook}
            adminApiAvailable={guestbookAdminAvailable}
            sessionMode={session.mode}
            onRefresh={() => void syncGuestbook()}
            onUpdate={handleUpdateGuestbook}
            onAccept={handleAcceptGuestbook}
            onDelete={handleDeleteGuestbook}
            onNukeIp={handleNukeGuestbookIp}
          />
        )}

        {activeTab === "posts" && (
          <PostsView
            posts={posts}
            onSavePost={handleSavePost}
            onDeletePost={handleDeletePost}
            onToast={pushToast}
          />
        )}

        {activeTab === "now" && (
          <NowEditorView
            initialData={nowData}
            onSaveNow={handleSaveNow}
            onToast={pushToast}
          />
        )}
      </main>

      <footer className="dash-footer">
        <div className="dash-footer-inner">
          <span>
            DASH.MORAX.DEV // TARGET:{" "}
            <code>
              {session.mode === "preview" ? "mock://local" : session.apiUrl}
            </code>
          </span>
          <a
            href="https://morax.dev"
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.25rem",
              textDecoration: "none",
            }}
          >
            <span>morax.dev</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </footer>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((toast) => toast.id !== id))
        }
      />
    </div>
  );
}

export default App;

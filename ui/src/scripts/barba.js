import { NEKOWEB_CONFIG } from "../config.ts";
import { initStatusClock } from "./status-clock.js";

let cleanups = [];
let navigationId = 0;
let barbaPromise = null;

function runCleanups() {
  cleanups.forEach((fn) => fn?.());
  cleanups = [];
}

function registerAsync(navId, loader) {
  loader()
    .then((cleanup) => {
      if (!cleanup) return;
      if (navId !== navigationId) {
        cleanup();
      } else {
        cleanups.push(cleanup);
      }
    })
    .catch(() => {
      // Ignore transient module load errors.
    });
}

function resetReadingProgress() {
  const bar = document.getElementById("reading-progress");
  if (!bar) return;
  bar.removeAttribute("data-active");
  bar.style.transform = "scaleX(0)";
}

function syncActiveNavLinks(pathname = window.location.pathname) {
  const path = pathname.replace(/\/$/, "");
  document.querySelectorAll("nav a.link").forEach((link) => {
    link.classList.toggle("active", link.pathname.replace(/\/$/, "") === path);
  });
}

function initPageContainer(container, pathname = window.location.pathname) {
  if (!container) return;
  const navId = ++navigationId;
  runCleanups();

  const clockCleanup = initStatusClock(container);
  if (clockCleanup) cleanups.push(clockCleanup);

  if (
    container.querySelector("[data-nekoweb-only]") &&
    window.location.hostname.toLowerCase() === NEKOWEB_CONFIG.hostname
  ) {
    registerAsync(navId, async () => {
      const { initNekowebOnly } = await import("./nekoweb.js");
      return initNekowebOnly(container);
    });
  }

  if (container.querySelector("#guestbook-form")) {
    registerAsync(navId, async () => {
      const { initGuestbook } = await import("./guestbook.js");
      return initGuestbook(container);
    });
  }

  if (container.querySelector(".post-article")) {
    registerAsync(navId, async () => {
      const { initReadingProgress } = await import("./reading-progress.js");
      return initReadingProgress(container);
    });
  } else {
    resetReadingProgress();
  }

  if (container.querySelector(".post-prose")) {
    registerAsync(navId, async () => {
      const { initPostSections } = await import("./post-sections.js");
      return initPostSections(container);
    });
    registerAsync(navId, async () => {
      const { initLightbox } = await import("./lightbox.js");
      return initLightbox(container);
    });
  }

  if (container.querySelector("[data-post-slug]")) {
    registerAsync(navId, async () => {
      const { initPostViews } = await import("./post-views.js");
      return initPostViews(container);
    });
  }

  if (container.querySelector("[data-links-page]")) {
    registerAsync(navId, async () => {
      const { initLinksPage } = await import("./links.js");
      return initLinksPage(container);
    });
  }

  if (container.querySelector("[data-now-shelf]")) {
    registerAsync(navId, async () => {
      const { initNowShelf } = await import("./now.js");
      return initNowShelf(container);
    });
  }

  if (container.querySelector("[data-now-chess]")) {
    registerAsync(navId, async () => {
      const { initNowChess } = await import("./chess.js");
      return initNowChess(container);
    });
  }

  if (container.querySelector("[data-chess-page]")) {
    registerAsync(navId, async () => {
      const { initChessPage } = await import("./chess.js");
      return initChessPage(container);
    });
  }

  if (container.querySelector("[data-not-found-toy]")) {
    registerAsync(navId, async () => {
      const { initNotFoundToy } = await import("./not-found-toy.js");
      return initNotFoundToy(container);
    });
  }

  syncActiveNavLinks(pathname);
}

export function ensureBarba() {
  if (barbaPromise) return barbaPromise;
  import("./lazy-animations-css.js").then(({ injectAnimationsCss }) =>
    injectAnimationsCss(),
  );
  barbaPromise = import("./barba.mjs").then(({ default: barba }) => {
    barba.hooks.beforeLeave(({ current }) => {
      navigationId++;
      runCleanups();
      current.container.setAttribute("data-leaving", "");
    });

    barba.hooks.beforeEnter(({ current, next }) => {
      if (!current.container) return; // Keep the browser's scroll position on initial load.
      current.container.hidden = true;
      next.container.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });

    barba.hooks.afterEnter(({ current, next }) => {
      if (!current.container) return; // Initial page container was already initialized.
      next.container.setAttribute("data-arriving", "");
      next.container.addEventListener(
        "animationend",
        () => next.container.removeAttribute("data-arriving"),
        { once: true },
      );
      initPageContainer(next.container, next.url.path);
    });

    barba.init({
      preventRunning: true,
      timeout: 0, // Let slow page requests finish instead of forcing a reload.
      // A self transition would also run on native fragment history changes
      // and reset the scroll position after the browser jumps to a heading.
      // Leave same-document fragment navigation to the browser.
      prevent: ({ href }) =>
        href.includes("#") &&
        href.split("#")[0] === location.href.split("#")[0],
    });

    return barba;
  });
  return barbaPromise;
}

let routerInitialized = false;

export function initRouter() {
  if (routerInitialized) return;
  routerInitialized = true;

  // Immediately initialize widgets on the current page without waiting for Barba.
  const initialContainer = document.querySelector(
    '#root[data-barba="container"]',
  );
  if (initialContainer) {
    initPageContainer(initialContainer, window.location.pathname);
  }

  // Defer loading Barba.js until first navigation intent so it never blocks
  // initial paint, TBT, or network bandwidth on page load.
  const warmBarba = () => {
    document.removeEventListener("pointerover", onLinkIntent, true);
    document.removeEventListener("focusin", onLinkIntent, true);
    document.removeEventListener("touchstart", onLinkIntent, true);
    document.removeEventListener("mousedown", onLinkIntent, true);
    ensureBarba();
  };

  const onLinkIntent = (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("a[href]")) {
      warmBarba();
    }
  };

  document.addEventListener("pointerover", onLinkIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("focusin", onLinkIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("touchstart", onLinkIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("mousedown", onLinkIntent, {
    capture: true,
    passive: true,
  });
}

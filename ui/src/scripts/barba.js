import barba from "./barba.mjs";
import { initChessPage, initNowChess } from "./chess.js";
import { initGuestbook } from "./guestbook.js";
import { initLightbox } from "./lightbox.js";
import { initLinksPage } from "./links.js";
import { initNekowebOnly } from "./nekoweb.js";
import { initNotFoundToy } from "./not-found-toy.js";
import { initNowShelf } from "./now.js";
import { initPostSections } from "./post-sections.js";
import { initPostViews } from "./post-views.js";
import { initReadingProgress } from "./reading-progress.js";
import { initStatusClock } from "./status-clock.js";

let cleanups = [];

function runCleanups() {
  cleanups.forEach((fn) => fn?.());
  cleanups = [];
}

barba.hooks.beforeLeave(({ current }) => {
  runCleanups();
  current.container.setAttribute("data-leaving", "");
});

barba.hooks.beforeEnter(({ current, next }) => {
  if (!current.container) return; // Keep the browser's scroll position on initial load.
  current.container.hidden = true;
  next.container.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

barba.hooks.afterEnter(({ next }) => {
  runCleanups();
  initGuestbook(next.container);
  initNekowebOnly(next.container);
  cleanups = [
    initPostSections(next.container),
    initReadingProgress(next.container),
    initLightbox(next.container),
    initLinksPage(next.container),
    initPostViews(next.container),
    initNowShelf(next.container),
    initNowChess(next.container),
    initChessPage(next.container),
    initStatusClock(next.container),
    initNotFoundToy(next.container),
  ].filter(Boolean);
  const path = next.url.path.replace(/\/$/, "");
  document.querySelectorAll("nav a.link").forEach((link) => {
    link.classList.toggle("active", link.pathname.replace(/\/$/, "") === path);
  });
});

barba.init({
  preventRunning: true,
  timeout: 0, // Let slow page requests finish instead of forcing a reload.
  // A self transition would also run on native fragment history changes
  // and reset the scroll position after the browser jumps to a heading.
  // Leave same-document fragment navigation to the browser.
  prevent: ({ href }) => href.includes("#") && href.split("#")[0] === location.href.split("#")[0],
});

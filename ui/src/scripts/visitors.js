import { API_URL } from "../config.ts";

const SESSION_KEY = "site-visited";
let formatter = null;
let initialized = false;

function formatCount(count) {
  if (!formatter) formatter = new Intl.NumberFormat("en");
  return formatter.format(count);
}

function renderVisitors(count) {
  const targets = document.querySelectorAll("[data-site-visitors]");
  if (!targets.length) return;

  const text = `${formatCount(count)} ${count === 1 ? "soul wandered here" : "souls wandered here"}`;
  targets.forEach((target) => {
    target.textContent = text;
    target.hidden = false;
  });
}

export function initSiteVisitor() {
  if (initialized) return;
  initialized = true;

  const run = () => {
    let alreadyVisited = false;
    try {
      alreadyVisited = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      // Proceed without sessionStorage if storage access is restricted.
    }

    fetch(`${API_URL}/visitors`, { method: alreadyVisited ? "GET" : "POST" })
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error("Request failed")),
      )
      .then((payload) => {
        const count = Number(payload?.data?.visitors);
        if (!payload?.success || !Number.isFinite(count) || count < 0) return;

        if (!alreadyVisited) {
          try {
            sessionStorage.setItem(SESSION_KEY, "1");
          } catch {
            // Ignore storage restrictions.
          }
        }

        renderVisitors(count);
      })
      .catch(() => {
        // Fail silently if the API server is unreachable.
      });
  };

  const schedule = () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 2500 });
    } else {
      window.setTimeout(run, 300);
    }
  };

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true });
  }
}

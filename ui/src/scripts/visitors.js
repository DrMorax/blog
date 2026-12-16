import { API_URL } from "../config.ts";

const SESSION_KEY = "site-visited";
let initialized = false;

export function initSiteVisitor() {
  if (initialized) return;
  initialized = true;

  try {
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;
  } catch {
    // Proceed without sessionStorage if storage access is restricted.
  }

  fetch(`${API_URL}/visitors`, { method: "POST" })
    .then((res) => {
      if (!res.ok) return;
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Ignore storage restrictions.
      }
    })
    .catch(() => {
      // Fail silently if the API server is unreachable.
    });
}

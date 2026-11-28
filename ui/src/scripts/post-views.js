const formatter = new Intl.NumberFormat("en");

export function initPostViews(container) {
  const target = container.querySelector("[data-post-slug]");
  if (!target) return;

  const slug = target.getAttribute("data-post-slug");
  const apiUrl = target.getAttribute("data-api-url");
  if (!slug || !apiUrl) return;

  const controller = new AbortController();
  const storageKey = `post-visited:${slug}`;
  const alreadyVisited = sessionStorage.getItem(storageKey) === "1";

  const endpoint = alreadyVisited
    ? `${apiUrl}/posts/${encodeURIComponent(slug)}/visitors`
    : `${apiUrl}/posts/${encodeURIComponent(slug)}/visit`;

  fetch(endpoint, {
    method: alreadyVisited ? "GET" : "POST",
    signal: controller.signal,
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Request failed"))))
    .then((payload) => {
      const count = Number(payload?.data?.visitors);
      if (!payload?.success || !Number.isFinite(count)) return;
      if (!alreadyVisited) {
        sessionStorage.setItem(storageKey, "1");
      }
      target.textContent = `${formatter.format(count)} ${count === 1 ? "visitor" : "visitors"}`;
      target.hidden = false;
    })
    .catch(() => {
      // Fail silently if the API server is unreachable.
    });

  return () => {
    controller.abort();
  };
}

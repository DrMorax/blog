function matchesHost(hostOnly, loc = window.location) {
  if (!hostOnly) return true;
  return loc.hostname.toLowerCase() === hostOnly.toLowerCase();
}

export function applyHostGating(root) {
  const gated = root.querySelectorAll("[data-webring-host]");
  gated.forEach((el) => {
    const requiredHost = el.getAttribute("data-webring-host") || "";
    el.hidden = !matchesHost(requiredHost);
  });

  const strips = root.matches?.("[data-webring-strip]")
    ? [root]
    : Array.from(root.querySelectorAll("[data-webring-strip]"));

  strips.forEach((strip) => {
    const items = Array.from(strip.querySelectorAll("[data-webring-item]"));
    const anyVisible = items.some((item) => !item.hidden);
    strip.hidden = !anyVisible;

    const fallback = strip.parentElement?.querySelector(
      "[data-webring-fallback]",
    );
    if (fallback) {
      fallback.hidden = anyVisible;
    }
  });
}

function loadScriptSequential(src, mountNode) {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.dataset.webringInjected = "true";
    script.onload = () => resolve(script);
    script.onerror = () => resolve(script);
    mountNode.append(script);
  });
}

export function mountWebringWidgets(root) {
  const injectedScripts = [];

  const scriptSlots = root.querySelectorAll("[data-webring-scripts]");
  scriptSlots.forEach((slot) => {
    if (slot.closest("[hidden]") || slot.dataset.webringMounted === "true") {
      return;
    }

    let urls = [];
    try {
      urls = JSON.parse(slot.getAttribute("data-webring-scripts") || "[]");
    } catch {
      return;
    }
    if (!Array.isArray(urls) || !urls.length) return;

    slot.dataset.webringMounted = "true";

    const stylesheet = slot.getAttribute("data-webring-stylesheet");
    if (
      stylesheet &&
      !document.head.querySelector(
        `link[rel="stylesheet"][href="${CSS.escape(stylesheet)}"]`,
      )
    ) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = stylesheet;
      document.head.append(link);
    }

    (async () => {
      for (const src of urls) {
        if (!slot.isConnected) break;
        const script = await loadScriptSequential(src, slot);
        injectedScripts.push(script);
      }
    })();
  });

  const iframeSlots = root.querySelectorAll("[data-webring-iframe-slot]");
  iframeSlots.forEach((slot) => {
    if (slot.closest("[hidden]") || slot.querySelector("iframe")) return;

    const src = slot.getAttribute("data-iframe-src");
    if (!src) return;

    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = slot.getAttribute("data-iframe-title") || "Webring widget";
    iframe.loading = "lazy";
    iframe.setAttribute("scrolling", "no");
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    const width = slot.getAttribute("data-iframe-width");
    const height = slot.getAttribute("data-iframe-height");
    if (width) iframe.width = width;
    if (height) iframe.height = height;

    slot.append(iframe);
  });

  return () => {
    injectedScripts.forEach((script) => script.remove());
  };
}

export function initFooterWebrings() {
  const footer = document.querySelector("footer.colophon");
  if (!footer) return;
  applyHostGating(footer);
  mountWebringWidgets(footer);
}

function matchesHost(hostOnly, loc = window.location) {
  if (!hostOnly) return true;
  return loc.hostname.toLowerCase() === hostOnly.toLowerCase();
}

function applyHostGating(root) {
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

function mountWebringWidgets(root) {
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
      !document.head.querySelector(`link[rel="stylesheet"][href="${CSS.escape(stylesheet)}"]`)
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

function copyTextFallback(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

function initCopySnippet(container) {
  const btn = container.querySelector("[data-copy-button-snippet]");
  if (!btn) return null;

  const snippet = btn.getAttribute("data-snippet") || "";
  const labelEl = btn.querySelector("[data-copy-label]");
  const statusEl = container.querySelector("[data-copy-status]");
  const defaultLabel = labelEl ? labelEl.textContent : btn.textContent;
  let resetTimer = null;

  const onClick = async () => {
    if (!snippet) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(snippet);
        copied = true;
      } else {
        copied = copyTextFallback(snippet);
      }
    } catch {
      copied = copyTextFallback(snippet);
    }

    if (resetTimer) window.clearTimeout(resetTimer);
    if (labelEl) {
      labelEl.textContent = copied ? "Copied ✓" : "Copy failed";
    }
    btn.classList.toggle("is-copied", copied);
    if (statusEl) {
      statusEl.textContent = copied
        ? "Button HTML copied to clipboard."
        : "Unable to copy automatically - select the snippet manually.";
    }

    resetTimer = window.setTimeout(() => {
      if (labelEl) labelEl.textContent = defaultLabel;
      btn.classList.remove("is-copied");
      if (statusEl) statusEl.textContent = "";
      resetTimer = null;
    }, 2200);
  };

  btn.addEventListener("click", onClick);

  return () => {
    if (resetTimer) window.clearTimeout(resetTimer);
    btn.removeEventListener("click", onClick);
  };
}

function initDirectoryFilters(container) {
  const directory = container.querySelector("[data-links-directory]");
  if (!directory) return null;

  const filterButtons = Array.from(
    directory.querySelectorAll("[data-links-filter]"),
  );
  const searchInput = directory.querySelector("[data-links-search]");
  const statusEl = directory.querySelector("[data-links-status]");
  const emptyEl = directory.querySelector("[data-links-empty]");
  const resetBtn = directory.querySelector("[data-links-reset]");
  const categories = Array.from(
    directory.querySelectorAll("[data-link-category]"),
  );
  const tocItems = Array.from(
    directory.querySelectorAll("[data-toc-category], [data-toc-subcategory]"),
  );

  if (!categories.length) return null;

  let activeCategory = "all";
  let query = "";

  const categoryData = categories.map((section) => {
    const id = section.getAttribute("data-link-category") || "";
    const title = section.getAttribute("data-category-title") || "";
    const countEl = section.querySelector("[data-category-count]");
    const directList = section.querySelector("[data-direct-links]");
    const subcategories = Array.from(
      section.querySelectorAll("[data-link-subcategory]"),
    ).map((sub) => {
      const subTitle = sub.getAttribute("data-subcategory-title") || "";
      const subDirectList = sub.querySelector("[data-sub-direct-links]");
      const directItems = subDirectList
        ? Array.from(subDirectList.querySelectorAll("[data-link-item]")).map(
            (item) => ({
              el: item,
              haystack: (
                `${title} ${subTitle} ${item.getAttribute("data-search-text") || item.textContent || ""}`
              ).toLowerCase(),
            }),
          )
        : [];
      const groups = Array.from(sub.querySelectorAll("[data-link-group]")).map(
        (group) => {
          const groupTitle = group.getAttribute("data-group-title") || "";
          return {
            el: group,
            items: Array.from(group.querySelectorAll("[data-link-item]")).map(
              (item) => ({
                el: item,
                haystack: (
                  `${title} ${subTitle} ${groupTitle} ${item.getAttribute("data-search-text") || item.textContent || ""}`
                ).toLowerCase(),
              }),
            ),
          };
        },
      );

      return {
        el: sub,
        id: sub.getAttribute("data-link-subcategory") || "",
        title: subTitle,
        directList: subDirectList,
        directItems,
        groups,
      };
    });

    const directItems = directList
      ? Array.from(directList.querySelectorAll("[data-link-item]")).map((item) => ({
          el: item,
          haystack: (
            `${title} ${item.getAttribute("data-search-text") || item.textContent || ""}`
          ).toLowerCase(),
        }))
      : [];

    return {
      el: section,
      id,
      title,
      countEl,
      directList,
      directItems,
      subcategories,
    };
  });

  function apply() {
    const q = query.trim().toLowerCase();
    let totalVisible = 0;
    let visibleCategories = 0;
    const visibleCatIds = new Set();
    const visibleSubIds = new Set();

    categoryData.forEach((cat) => {
      const catSelected = activeCategory === "all" || cat.id === activeCategory;
      let catVisible = 0;

      if (cat.directList) {
        let directVisible = 0;
        cat.directItems.forEach((item) => {
          const show = catSelected && (!q || item.haystack.includes(q));
          item.el.hidden = !show;
          if (show) directVisible++;
        });
        cat.directList.hidden = directVisible === 0;
        catVisible += directVisible;
      }

      cat.subcategories.forEach((sub) => {
        let subVisible = 0;

        if (sub.directList) {
          let subDirectVisible = 0;
          sub.directItems.forEach((item) => {
            const show = catSelected && (!q || item.haystack.includes(q));
            item.el.hidden = !show;
            if (show) subDirectVisible++;
          });
          sub.directList.hidden = subDirectVisible === 0;
          subVisible += subDirectVisible;
        }

        sub.groups.forEach((group) => {
          let groupVisible = 0;
          group.items.forEach((item) => {
            const show = catSelected && (!q || item.haystack.includes(q));
            item.el.hidden = !show;
            if (show) groupVisible++;
          });
          group.el.hidden = groupVisible === 0;
          subVisible += groupVisible;
        });

        sub.el.hidden = subVisible === 0;
        if (subVisible > 0) visibleSubIds.add(sub.id);
        catVisible += subVisible;
      });

      cat.el.hidden = catVisible === 0;
      if (cat.countEl) {
        cat.countEl.textContent = `[${catVisible}]`;
      }

      if (catVisible > 0) {
        visibleCategories++;
        visibleCatIds.add(cat.id);
        totalVisible += catVisible;
      }
    });

    filterButtons.forEach((btn) => {
      const active = btn.getAttribute("data-links-filter") === activeCategory;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("active", active);
    });

    tocItems.forEach((li) => {
      const catId = li.getAttribute("data-toc-category");
      const subId = li.getAttribute("data-toc-subcategory");
      if (subId) {
        li.hidden = !visibleSubIds.has(subId);
      } else if (catId) {
        li.hidden = !visibleCatIds.has(catId);
      }
    });

    if (emptyEl) {
      emptyEl.hidden = totalVisible > 0;
    }

    if (statusEl) {
      if (totalVisible === 0) {
        statusEl.textContent = q
          ? `No links matching "${query.trim()}"`
          : "No links in this category";
      } else if (q) {
        statusEl.textContent = `Showing ${totalVisible} ${totalVisible === 1 ? "match" : "matches"} for "${query.trim()}"`;
      } else if (activeCategory === "all") {
        statusEl.textContent = `Showing ${totalVisible} ${totalVisible === 1 ? "link" : "links"} across ${visibleCategories} ${visibleCategories === 1 ? "category" : "categories"}`;
      } else {
        const selected = categoryData.find((c) => c.id === activeCategory);
        const label = selected ? selected.title : activeCategory;
        statusEl.textContent = `Showing ${totalVisible} ${totalVisible === 1 ? "link" : "links"} in ${label}`;
      }
    }
  }

  const cleanups = [];

  filterButtons.forEach((btn) => {
    const onClick = () => {
      activeCategory = btn.getAttribute("data-links-filter") || "all";
      apply();
    };
    btn.addEventListener("click", onClick);
    cleanups.push(() => btn.removeEventListener("click", onClick));
  });

  if (searchInput) {
    const onInput = () => {
      query = searchInput.value;
      apply();
    };
    const onKeydown = (event) => {
      if (event.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        query = "";
        apply();
      }
    };
    searchInput.addEventListener("input", onInput);
    searchInput.addEventListener("keydown", onKeydown);
    cleanups.push(() => {
      searchInput.removeEventListener("input", onInput);
      searchInput.removeEventListener("keydown", onKeydown);
    });
  }

  if (resetBtn) {
    const onReset = () => {
      activeCategory = "all";
      query = "";
      if (searchInput) searchInput.value = "";
      apply();
      searchInput?.focus();
    };
    resetBtn.addEventListener("click", onReset);
    cleanups.push(() => resetBtn.removeEventListener("click", onReset));
  }

  apply();

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

export function initFooterWebrings() {
  const footer = document.querySelector("footer.colophon");
  if (!footer) return;
  applyHostGating(footer);
  mountWebringWidgets(footer);
}

export function initLinksPage(container) {
  const page = container.querySelector("[data-links-page]");
  if (!page) return;

  applyHostGating(page);
  const unmountWidgets = mountWebringWidgets(page);
  const cleanupCopy = initCopySnippet(page);
  const cleanupFilters = initDirectoryFilters(page);

  return () => {
    unmountWidgets?.();
    cleanupCopy?.();
    cleanupFilters?.();
  };
}

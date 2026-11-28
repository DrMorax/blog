export function initNowShelf(container) {
  const shelf = container.querySelector("[data-now-shelf]");
  if (!shelf) return;

  const buttons = Array.from(shelf.querySelectorAll("[data-shelf-filter]"));
  const cards = Array.from(shelf.querySelectorAll("[data-shelf-category]"));
  const statusEl = shelf.querySelector("[data-shelf-status]");

  if (!buttons.length || !cards.length) return;

  function applyFilter(category) {
    let visible = 0;
    cards.forEach((card) => {
      const match =
        category === "all" ||
        card.getAttribute("data-shelf-category") === category;
      card.hidden = !match;
      if (match) visible++;
    });

    buttons.forEach((btn) => {
      const active = btn.getAttribute("data-shelf-filter") === category;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("active", active);
    });

    if (statusEl) {
      statusEl.textContent =
        category === "all"
          ? `Showing all ${visible} items`
          : `Showing ${visible} ${visible === 1 ? "item" : "items"} in ${category}`;
    }
  }

  const cleanups = buttons.map((btn) => {
    const onClick = () => {
      const category = btn.getAttribute("data-shelf-filter") || "all";
      applyFilter(category);
    };
    btn.addEventListener("click", onClick);
    return () => btn.removeEventListener("click", onClick);
  });

  applyFilter("all");

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

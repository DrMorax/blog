export function initReadingProgress(container) {
  const bar = document.getElementById("reading-progress");
  if (!bar) return;

  const article = container.querySelector(".post-article");
  if (!article) {
    bar.removeAttribute("data-active");
    bar.style.transform = "scaleX(0)";
    return;
  }

  bar.setAttribute("data-active", "");

  let frame = 0;
  function update() {
    frame = 0;
    const rect = article.getBoundingClientRect();
    const articleTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, article.offsetHeight - window.innerHeight);
    const progress = Math.min(
      1,
      Math.max(0, (window.scrollY - articleTop) / scrollable),
    );
    bar.style.transform = `scaleX(${progress.toFixed(4)})`;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  const resize = new ResizeObserver(schedule);
  resize.observe(article);
  update();

  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    resize.disconnect();
    cancelAnimationFrame(frame);
    bar.removeAttribute("data-active");
    bar.style.transform = "scaleX(0)";
  };
}

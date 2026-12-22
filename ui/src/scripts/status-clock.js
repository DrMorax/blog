// Iraq (Asia/Baghdad) observes fixed UTC+3 year-round (no DST since 2008).
// Computing HH:MM directly avoids loading V8's ICU timezone database on boot.
const BAGHDAD_OFFSET_MS = 3 * 60 * 60 * 1000;

function formatBaghdadTime(now) {
  const shifted = new Date(now.getTime() + BAGHDAD_OFFSET_MS);
  const h = String(shifted.getUTCHours()).padStart(2, "0");
  const m = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function getMoraxClockState(now = new Date()) {
  return {
    time: formatBaghdadTime(now),
    status: "Probably sleeping",
    state: "asleep",
    tz: "UTC+3",
  };
}

function updateClockElements(root) {
  const widgets = root.querySelectorAll("[data-morax-clock]");
  if (!widgets.length) return false;

  const { time, status, state, tz } = getMoraxClockState();
  widgets.forEach((el) => {
    const timeEl = el.querySelector("[data-clock-time]");
    const statusEl = el.querySelector("[data-clock-status]");
    const tzEl = el.querySelector("[data-clock-tz]");
    if (timeEl) timeEl.textContent = time;
    if (statusEl) statusEl.textContent = status;
    if (tzEl) tzEl.textContent = tz;
    el.setAttribute("data-clock-state", state);
  });
  return true;
}

export function initStatusClock(container) {
  if (!updateClockElements(container)) return;
  const id = setInterval(() => updateClockElements(container), 15000);
  return () => clearInterval(id);
}

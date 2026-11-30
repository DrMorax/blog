const TIMEZONE = "Asia/Baghdad";

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function getMoraxClockState(now = new Date()) {
  return {
    time: timeFormatter.format(now),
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

let globalClockStarted = false;

export function initGlobalStatusClock() {
  if (globalClockStarted) return;
  const footer = document.querySelector("footer");
  if (!footer) return;

  if (!updateClockElements(footer)) return;
  globalClockStarted = true;
  setInterval(() => updateClockElements(footer), 15000);
}

export function initNowStatusClock(container) {
  if (!updateClockElements(container)) return;
  const id = setInterval(() => updateClockElements(container), 15000);
  return () => clearInterval(id);
}

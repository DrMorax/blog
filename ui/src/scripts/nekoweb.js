import { NEKOWEB_CONFIG } from "../config.ts";

export function isNekowebHost(loc = window.location) {
  return loc.hostname.toLowerCase() === NEKOWEB_CONFIG.hostname;
}

function mountFollowIframe(slot) {
  if (slot.querySelector("iframe")) return;

  const iframe = document.createElement("iframe");
  iframe.title = "Follow me on Nekoweb";
  iframe.setAttribute("scrolling", "no");
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.src = NEKOWEB_CONFIG.followFrameUrl;
  slot.append(iframe);
}

export function initNekowebOnly(container = document) {
  const elements = container.querySelectorAll("[data-nekoweb-only]");
  if (!elements.length) return;

  const visible = isNekowebHost();
  elements.forEach((el) => {
    el.hidden = !visible;
  });

  if (!visible) return;

  container
    .querySelectorAll("[data-nekoweb-follow-slot]")
    .forEach(mountFollowIframe);
}

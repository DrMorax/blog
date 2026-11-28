import logoSvg from "../icons/logo.svg?raw";

const logoPaths = (logoSvg.match(/<path[\s\S]*?\/>/g) || []).join("");

export function updateFavicon() {
  if (!logoPaths) return;

  const styles = getComputedStyle(document.documentElement);
  const primary =
    styles.getPropertyValue("--primary-color").trim() || "#3094eb";
  const cardBg =
    styles.getPropertyValue("--card-background-color").trim() || "#0b1117";

  const coloredPaths = logoPaths.replaceAll(
    'fill="currentColor"',
    `fill="${primary}"`,
  );

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2466 2466">` +
    `<rect x="48" y="48" width="2370" height="2370" rx="460" fill="${cardBg}" stroke="${primary}" stroke-opacity="0.45" stroke-width="96"/>` +
    `<g transform="translate(246.6 671.4) scale(0.8)">${coloredPaths}</g>` +
    `</svg>`;

  let link = document.querySelector('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.append(link);
  }
  link.type = "image/svg+xml";
  link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

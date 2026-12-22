import themesExtraCss from "../styles/themes-extra.css?inline";

let injected = false;

export function injectExtraThemesCss() {
  if (injected) return;
  injected = true;
  if (document.getElementById("morax-themes-extra-css")) return;
  const style = document.createElement("style");
  style.id = "morax-themes-extra-css";
  style.textContent = themesExtraCss;
  document.head.append(style);
}

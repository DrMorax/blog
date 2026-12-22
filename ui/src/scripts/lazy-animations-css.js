import animationsCss from "../styles/animations.css?inline";

let injected = false;

export function injectAnimationsCss() {
  if (injected) return;
  injected = true;
  if (document.getElementById("morax-animations-css")) return;
  const style = document.createElement("style");
  style.id = "morax-animations-css";
  style.textContent = animationsCss;
  document.head.append(style);
}

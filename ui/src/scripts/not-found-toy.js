import { ensureBarba } from "./barba.js";

const GRID = 18;
const TICK_MS = 115;
const BEST_KEY = "morax-404-snake-best";
const LAST_TELEPORT_KEY = "morax-last-teleport";

function readThemeColors() {
  const root = document.documentElement;
  const isLight =
    root.classList.contains("light") ||
    (!root.classList.contains("dark") &&
      window.matchMedia("(prefers-color-scheme: light)").matches);
  const styles = getComputedStyle(root);
  const bg = styles.getPropertyValue("--background-color").trim() || (isLight ? "#ecece8" : "#07080a");
  const card = styles.getPropertyValue("--card-background-color").trim() || (isLight ? "#f9f9f7" : "#0e1014");
  return {
    bg,
    card,
    grid:
      styles.getPropertyValue("--border-color").trim() ||
      styles.getPropertyValue("--secondary-background-color").trim() ||
      "#262626",
    primary: styles.getPropertyValue("--primary-color").trim() || "#ff7eb6",
    text: styles.getPropertyValue("--color").trim() || (isLight ? "#16171a" : "#f0f0ee"),
  };
}

export function initNotFoundToy(container) {
  const root = container.querySelector("[data-not-found-toy]");
  if (!root) return;

  const cleanups = [];

  // 1. Random post teleport button
  const teleportBtn = root.querySelector("[data-teleport-btn]");
  const teleportStatus = root.querySelector("[data-teleport-status]");
  let teleportTimer = null;

  if (teleportBtn) {
    let posts = [];
    try {
      const parsed = JSON.parse(teleportBtn.getAttribute("data-posts") || "[]");
      if (Array.isArray(parsed)) posts = parsed;
    } catch {
      posts = [];
    }

    const onTeleport = () => {
      if (!posts.length) {
        window.location.assign("/posts");
        return;
      }

      const lastSlug = sessionStorage.getItem(LAST_TELEPORT_KEY);
      const pool =
        posts.length > 1
          ? posts.filter((p) => p.slug !== lastSlug)
          : posts;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      if (!chosen?.slug) return;

      sessionStorage.setItem(LAST_TELEPORT_KEY, chosen.slug);
      const targetUrl = `/post/${chosen.slug}`;

      teleportBtn.disabled = true;
      if (teleportStatus) {
        teleportStatus.textContent = `Warping to “${chosen.title}”…`;
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const go = () => {
        ensureBarba()
          .then((barba) => barba.go(targetUrl))
          .catch(() => {
            window.location.assign(targetUrl);
          });
      };

      if (reduced) {
        go();
      } else {
        teleportTimer = setTimeout(go, 260);
      }
    };

    teleportBtn.addEventListener("click", onTeleport);
    cleanups.push(() => {
      teleportBtn.removeEventListener("click", onTeleport);
      if (teleportTimer) clearTimeout(teleportTimer);
    });
  }

  // 2. Elemental Snake mini-game
  const canvas = root.querySelector("[data-snake-canvas]");
  if (!(canvas instanceof HTMLCanvasElement)) {
    return () => cleanups.forEach((fn) => fn());
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return () => cleanups.forEach((fn) => fn());
  }

  const scoreEl = root.querySelector("[data-snake-score]");
  const bestEl = root.querySelector("[data-snake-best]");
  const stateLabelEl = root.querySelector("[data-snake-state]");
  const toggleBtn = root.querySelector("[data-snake-toggle]");
  const resetBtn = root.querySelector("[data-snake-reset]");
  const dpadBtns = Array.from(root.querySelectorAll("[data-snake-dir]"));

  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  if (!Number.isFinite(bestScore) || bestScore < 0) bestScore = 0;

  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = { x: 12, y: 9 };
  let score = 0;
  let status = "idle"; // "idle" | "running" | "paused" | "over"
  let tickId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(240, Math.min(360, Math.floor(canvas.clientWidth || 320)));
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return size;
  }

  function spawnFood() {
    const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
    const free = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (!free.length) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function syncHud() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(bestScore);
    if (toggleBtn) {
      toggleBtn.textContent =
        status === "running"
          ? "Pause"
          : status === "paused"
            ? "Resume"
            : status === "over"
              ? "Play again"
              : "Start";
    }
    if (stateLabelEl) {
      if (status === "idle") {
        stateLabelEl.textContent = "Press Arrow / WASD or Start";
      } else if (status === "paused") {
        stateLabelEl.textContent = "Paused · Space to resume";
      } else if (status === "over") {
        stateLabelEl.textContent = `Crashed! Score ${score} · Space to retry`;
      } else {
        stateLabelEl.textContent = "Use Arrow keys or WASD";
      }
    }
  }

  function draw() {
    const size = resizeCanvas();
    const cell = size / GRID;
    const colors = readThemeColors();

    // Background
    ctx.fillStyle = colors.card;
    ctx.fillRect(0, 0, size, size);

    // Subtle grid lines
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35;
    for (let i = 1; i < GRID; i++) {
      const p = Math.round(i * cell) + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Elemental shard (food) - crisp rotated diamond
    if (food) {
      const fx = food.x * cell + cell / 2;
      const fy = food.y * cell + cell / 2;
      const r = cell * 0.34;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = colors.primary;
      ctx.shadowColor = colors.primary;
      ctx.shadowBlur = 8;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }

    // Snake body - crisp sharp squares
    snake.forEach((seg, idx) => {
      const pad = idx === 0 ? 1.5 : 2.5;
      const x = Math.round(seg.x * cell + pad);
      const y = Math.round(seg.y * cell + pad);
      const w = Math.max(2, Math.round(cell - pad * 2));
      const alpha = Math.max(0.4, 1 - idx * 0.03);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = idx === 0 ? colors.primary : colors.text;
      ctx.fillRect(x, y, w, w);
      ctx.restore();
    });

    // Dim overlay when not actively running
    if (status === "over") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(0, 0, size, size);
    }
  }

  function stopLoop() {
    if (tickId !== null) {
      clearInterval(tickId);
      tickId = null;
    }
  }

  function resetGame(autoStart = false) {
    stopLoop();
    snake = [
      { x: 7, y: 9 },
      { x: 6, y: 9 },
      { x: 5, y: 9 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    food = spawnFood() || { x: 12, y: 9 };
    status = autoStart ? "running" : "idle";
    if (autoStart) {
      tickId = setInterval(step, TICK_MS);
    }
    syncHud();
    draw();
  }

  function startOrResume() {
    if (status === "over") {
      resetGame(true);
      return;
    }
    if (status === "running") return;
    status = "running";
    stopLoop();
    tickId = setInterval(step, TICK_MS);
    syncHud();
    draw();
  }

  function pauseGame() {
    if (status !== "running") return;
    status = "paused";
    stopLoop();
    syncHud();
    draw();
  }

  function setDirection(nx, ny) {
    if (nx === -dir.x && ny === -dir.y) return;
    nextDir = { x: nx, y: ny };
    if (status === "idle" || status === "paused") {
      startOrResume();
    }
  }

  function step() {
    dir = nextDir;
    const head = {
      x: snake[0].x + dir.x,
      y: snake[0].y + dir.y,
    };

    const hitWall =
      head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);

    if (hitWall || hitSelf) {
      status = "over";
      stopLoop();
      syncHud();
      draw();
      return;
    }

    snake.unshift(head);

    if (food && head.x === food.x && head.y === food.y) {
      score += 1;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(BEST_KEY, String(bestScore));
      }
      food = spawnFood();
      if (!food) {
        status = "over";
        stopLoop();
      }
    } else {
      snake.pop();
    }

    syncHud();
    draw();
  }

  const onKeyDown = (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    const key = event.key.toLowerCase();
    const map = {
      arrowup: [0, -1],
      w: [0, -1],
      arrowdown: [0, 1],
      s: [0, 1],
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
    };

    if (map[key]) {
      event.preventDefault();
      if (status === "over") {
        resetGame(true);
      }
      const [dx, dy] = map[key];
      setDirection(dx, dy);
      return;
    }

    if (key === " " && (status === "running" || status === "paused" || status === "over")) {
      event.preventDefault();
      if (status === "running") pauseGame();
      else startOrResume();
    } else if (key === "r" && status !== "idle") {
      resetGame(true);
    }
  };

  const onToggleClick = () => {
    if (status === "running") pauseGame();
    else startOrResume();
  };

  const onResetClick = () => resetGame(false);
  const onPaletteChange = () => draw();
  const onResize = () => draw();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("morax:palettechange", onPaletteChange);
  window.addEventListener("resize", onResize);
  toggleBtn?.addEventListener("click", onToggleClick);
  resetBtn?.addEventListener("click", onResetClick);

  const dpadCleanups = dpadBtns.map((btn) => {
    const handler = () => {
      const dirName = btn.getAttribute("data-snake-dir");
      if (status === "over") resetGame(true);
      if (dirName === "up") setDirection(0, -1);
      if (dirName === "down") setDirection(0, 1);
      if (dirName === "left") setDirection(-1, 0);
      if (dirName === "right") setDirection(1, 0);
    };
    btn.addEventListener("click", handler);
    return () => btn.removeEventListener("click", handler);
  });

  resetGame(false);

  cleanups.push(() => {
    stopLoop();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("morax:palettechange", onPaletteChange);
    window.removeEventListener("resize", onResize);
    toggleBtn?.removeEventListener("click", onToggleClick);
    resetBtn?.removeEventListener("click", onResetClick);
    dpadCleanups.forEach((fn) => fn());
  });

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

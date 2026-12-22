import quakeCss from "../styles/quake-terminal.css?inline";
import { API_URL, CHESS_CONFIG } from "../config.ts";
import { ensureBarba } from "./barba.js";
import { getMoraxClockState } from "./status-clock.js";
import {
  BASE_PALETTES,
  PRESET_PALETTES,
  SECRET_PALETTE,
  getActiveMode,
  getActivePalette,
  getCustomColor,
  getReactionCodex,
  initThemeEngine,
  isAbyssUnlocked,
  normalizeHexColor,
  setCustomColor,
  setMode,
  setPalette,
} from "./theme-engine.js";

const ROUTES = {
  "/": "/",
  home: "/",
  "~": "/",
  posts: "/posts",
  "/posts": "/posts",
  now: "/now",
  "/now": "/now",
  chess: "/chess",
  "/chess": "/chess",
  links: "/links",
  "/links": "/links",
  webrings: "/links",
  about: "/about",
  "/about": "/about",
  guest: "/guest",
  guestbook: "/guest",
  "/guest": "/guest",
  404: "/404",
  "/404": "/404",
  snake: "/404",
};

const FORTUNES = [
  "Every abstraction is a polite lie until 3am.",
  "The computer is never wrong; it just cares about what you wrote, not what you meant.",
  "Somewhere on the internet, a cron job nobody remembers is still holding a company together.",
  "Read the source. The docs are what someone wished the code did six months ago.",
  "A segfault is just the kernel telling you to take a walk.",
  "If a packet drops in a forest and tcpdump isn't running, it still timed out.",
  "Most security bugs start with someone thinking 'nobody would ever send that.'",
  "Simplicity takes twice as long to build and half as long to live with.",
  "Half of systems programming is convincing the compiler you know what you're doing; the other half is realizing you didn't.",
  "Every neat little box on an architecture diagram hides at least one cursed shell script.",
];

const COMMAND_NAMES = [
  "help",
  "ls",
  "cd",
  "open",
  "cat",
  "neofetch",
  "theme",
  "reactions",
  "census",
  "chess",
  "random",
  "snake",
  "whoami",
  "date",
  "fortune",
  "cowsay",
  "echo",
  "sudo",
  "clear",
  "exit",
];

let initialized = false;

function formatCwd() {
  const path = window.location.pathname.replace(/\/$/, "");
  return path ? `~${path}` : "~";
}

function makeCowsay(message) {
  const text = (message || "moo :3").slice(0, 64);
  const border = "-".repeat(text.length + 2);
  return [
    ` ${border}`,
    `< ${text} >`,
    ` ${border}`,
    "        \\   ^__^",
    "         \\  (oo)\\_______",
    "            (__)\\       )\\/\\",
    "                ||----w |",
    "                ||     ||",
  ].join("\n");
}

function makeAsciiBar(ratio, width = 18) {
  const filled = Math.max(1, Math.round(ratio * width));
  return `${"█".repeat(filled)}${"░".repeat(Math.max(0, width - filled))}`;
}

export function initQuakeTerminal({ openImmediately = false } = {}) {
  if (initialized) return;
  initThemeEngine();
  if (!document.getElementById("morax-quake-css")) {
    const style = document.createElement("style");
    style.id = "morax-quake-css";
    style.textContent = quakeCss;
    document.head.append(style);
  }
  const dialog = document.getElementById("quake-terminal");
  const backdrop = document.getElementById("quake-terminal-backdrop");
  if (!dialog || !backdrop) return;
  initialized = true;

  const output = dialog.querySelector("[data-term-output]");
  const form = dialog.querySelector("[data-term-form]");
  const input = dialog.querySelector("[data-term-input]");
  const closeBtn = dialog.querySelector("[data-term-close]");
  const cwdEl = dialog.querySelector("[data-term-cwd]");
  const promptDirEl = dialog.querySelector("[data-term-prompt-dir]");
  const toggler = document.getElementById("terminalToggler");

  const panicOverlay = document.getElementById("kernel-panic");
  const panicTrace = panicOverlay?.querySelector("[data-panic-trace]");
  const panicReboot = panicOverlay?.querySelector("[data-panic-reboot]");

  let posts = [];
  try {
    const parsed = JSON.parse(
      dialog.getAttribute("data-terminal-posts") || "[]",
    );
    if (Array.isArray(parsed)) posts = parsed;
  } catch {
    posts = [];
  }

  let history = [];
  let historyIdx = 0;
  let lastFocused = null;
  let booted = false;
  let lastFortuneIdx = -1;

  function scrollOutput() {
    if (output) output.scrollTop = output.scrollHeight;
  }

  function appendLine(text, kind = "") {
    if (!output) return;
    const p = document.createElement("p");
    p.className = kind ? `term-line ${kind}` : "term-line";
    p.textContent = text;
    output.append(p);
    scrollOutput();
  }

  function appendPre(text, kind = "") {
    if (!output) return;
    const pre = document.createElement("pre");
    pre.className = kind ? `term-pre ${kind}` : "term-pre";
    pre.textContent = text;
    output.append(pre);
    scrollOutput();
  }

  function getAvailableElements() {
    return isAbyssUnlocked()
      ? [...BASE_PALETTES, SECRET_PALETTE]
      : BASE_PALETTES;
  }

  function getAvailablePalettes() {
    return [...getAvailableElements(), ...PRESET_PALETTES];
  }

  function appendSwatches() {
    if (!output) return;
    const row = document.createElement("div");
    row.className = "term-swatches";
    getAvailablePalettes().forEach((p) => {
      const sw = document.createElement("span");
      sw.className = "term-swatch";
      sw.style.backgroundColor =
        p === SECRET_PALETTE
          ? "var(--abyss-dark-primary)"
          : `var(--${p}-primary)`;
      sw.title = p;
      row.append(sw);
    });
    output.append(row);
    scrollOutput();
  }

  function syncPrompt() {
    const cwd = formatCwd();
    if (cwdEl) cwdEl.textContent = cwd;
    if (promptDirEl) promptDirEl.textContent = cwd;
  }

  function navigateTo(url) {
    closeTerminal();
    ensureBarba()
      .then((barba) => barba.go(url))
      .catch(() => {
        window.location.assign(url);
      });
  }

  function openTerminal() {
    if (!dialog.hidden) return;
    lastFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    syncPrompt();
    dialog.hidden = false;
    backdrop.hidden = false;

    if (!booted) {
      booted = true;
      appendLine("morax-sh v1.0 - personal web terminal", "is-accent");
      appendLine(
        "Type 'help' for commands, 'neofetch' for system info, or Tab to autocomplete.",
        "is-muted",
      );
    }

    requestAnimationFrame(() => {
      input?.focus();
      scrollOutput();
    });
  }

  function closeTerminal() {
    if (dialog.hidden) return;
    dialog.hidden = true;
    backdrop.hidden = true;
    lastFocused?.focus?.();
  }

  function toggleTerminal() {
    if (dialog.hidden) openTerminal();
    else closeTerminal();
  }

  function findPost(query) {
    if (!query) return null;
    const clean = query
      .toLowerCase()
      .replace(/^\/?post\//, "")
      .replace(/\.md$/, "");
    return (
      posts.find((p) => p.slug.toLowerCase() === clean) ||
      posts.find((p) => p.slug.toLowerCase().includes(clean)) ||
      posts.find((p) => p.title.toLowerCase().includes(clean)) ||
      null
    );
  }

  function triggerKernelPanic() {
    closeTerminal();
    if (!panicOverlay || !panicTrace) return;

    const palette = getActivePalette();
    const lines = [
      `CPU: 0 PID: 1337 Comm: rm Tainted: G        O   6.12.0-morax #1`,
      `Hardware name: morax.dev / Cloudflare Pages + Go Fiber`,
      `Active theme: ${palette} (${getActiveMode()})`,
      `Call Trace:`,
      `  <TASK>`,
      `  dump_stack_lvl+0x48/0x70`,
      `  panic+0x12a/0x2f0`,
      `  vfs_unlink_morax_blog+0x9c/0x110 [morax_fs]`,
      `  __x64_sys_rm_rf_root+0x42/0x60`,
      `  do_syscall_64+0x5c/0x90`,
      `  </TASK>`,
      `---[ end Kernel panic - not syncing: Attempted to kill morax.dev! ]---`,
      ``,
    ];
    panicTrace.textContent = lines.join("\n");
    panicOverlay.hidden = false;
    requestAnimationFrame(() => panicReboot?.focus());
  }

  function closeKernelPanic() {
    if (!panicOverlay || panicOverlay.hidden) return;
    panicOverlay.hidden = true;
    openTerminal();
    appendLine(
      "System rebooted cleanly. Please don't do that again :3",
      "is-accent",
    );
  }

  async function runCensusCommand() {
    appendLine("Fetching live elemental census…", "is-muted");
    try {
      const res = await fetch(`${API_URL}/census`);
      if (!res.ok) throw new Error("HTTP error");
      const payload = await res.json();
      const total = Number(payload?.data?.total || 0);
      const entries = Array.isArray(payload?.data?.entries)
        ? payload.data.entries
        : [];
      if (!total || !entries.length) {
        appendLine("No census votes recorded yet.", "is-muted");
        return;
      }
      appendLine(
        `Elemental Census (${total} ${total === 1 ? "vote" : "votes"}):`,
        "is-accent",
      );
      const lines = entries.map((e) => {
        const pct = Math.round((e.count / total) * 100);
        const name = e.palette.padEnd(8, " ");
        const bar = makeAsciiBar(e.count / total, 18);
        return `  ${name} ${bar} ${String(pct).padStart(3, " ")}% (${e.count})`;
      });
      appendPre(lines.join("\n"));
    } catch {
      appendLine("Unable to reach api.morax.dev right now.", "is-error");
    }
  }

  async function runChessCommand() {
    appendLine(`Fetching Chess.com stats for ${CHESS_CONFIG.username}…`, "is-muted");
    try {
      const { fetchChessData } = await import("./chess.js");
      const data = await fetchChessData();
      const profile = data.profile || {};
      const stats = data.stats || {};
      const analytics = data.analytics || {};

      const headerBits = [
        `Chess.com - ${profile.username || CHESS_CONFIG.username}`,
        profile.league ? `[${profile.league}]` : "",
        data.stale ? "(cached)" : "",
      ].filter(Boolean);
      appendLine(headerBits.join(" "), "is-accent");

      const modes = [
        ["Rapid", stats.rapid],
        ["Blitz", stats.blitz],
        ["Bullet", stats.bullet],
        ["Daily", stats.daily],
        ["Daily960", stats.daily960],
      ].filter(([, m]) => Boolean(m));

      const lines = [];
      if (modes.length) {
        lines.push("  MODE      RATING   PEAK    RECORD (W-D-L)      WIN%");
        modes.forEach(([label, m]) => {
          const rating = String(m.rating).padStart(6, " ");
          const peak = String(m.best_rating || "-").padStart(6, " ");
          const rec = `${m.win}-${m.draw}-${m.loss}`.padEnd(18, " ");
          const wr = `${m.win_rate}%`.padStart(5, " ");
          lines.push(`  ${label.padEnd(9, " ")} ${rating}   ${peak}  ${rec} ${wr}`);
        });
      } else {
        lines.push("  No rated time-control stats yet.");
      }

      const extras = [];
      if (stats.tactics?.highest_rating) {
        extras.push(`Tactics Peak: ${stats.tactics.highest_rating}`);
      }
      if (stats.puzzle_rush?.best_score) {
        extras.push(`Puzzle Rush Best: ${stats.puzzle_rush.best_score}`);
      }
      if (extras.length) {
        lines.push("");
        lines.push(`  ${extras.join("  |  ")}`);
      }

      if (Array.isArray(analytics.form) && analytics.form.length) {
        const formStr = analytics.form.map((f) => f.result).join(" ");
        lines.push(`  Form (${analytics.form.length}): ${formStr}`);
      }

      appendPre(lines.join("\n"));
      appendLine("Tip: run 'cd chess' to view full charts & recent games.", "is-muted");
    } catch {
      appendLine("Unable to fetch Chess.com stats right now.", "is-error");
    }
  }

  function runCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    history.push(trimmed);
    if (history.length > 50) history.shift();
    historyIdx = history.length;

    appendLine(`visitor@morax:${formatCwd()}$ ${trimmed}`, "is-cmd");

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    const argStr = args.join(" ");

    switch (cmd) {
      case "help":
      case "?": {
        appendPre(
          [
            "Navigation:",
            "  ls [posts]          list pages or blog posts",
            "  cd <route>          jump to /, /posts, /now, /chess, /links, /about, /guest",
            "  open <slug>         open a blog post (partial match works)",
            "  cat <file|slug>     read about.txt, README.md, or post summary",
            "  random              teleport to a random post",
            "  snake               launch 404 Elemental Snake",
            "",
            "System & Fun:",
            "  neofetch            display site & theme summary",
            "  theme [name|mode]   switch palette or light/dark mode",
            "  reactions           view discovered elemental reactions",
            "  census              show live elemental census chart",
            "  chess               show live Chess.com ratings for 0xMorax",
            "  date                Baghdad local time & Morax status",
            "  whoami | fortune | cowsay <msg> | sudo <cmd> | clear | exit",
          ].join("\n"),
        );
        break;
      }

      case "ls": {
        const target = (args[0] || "").toLowerCase().replace(/^\/|\/$/g, "");
        if (target === "posts" || target === "post") {
          if (!posts.length) {
            appendLine("(no published posts)", "is-muted");
            break;
          }
          const rows = posts.map(
            (p) =>
              `  ${p.date.padEnd(11, " ")}  ${p.slug.padEnd(26, " ")}  ${p.title}`,
          );
          appendPre(rows.join("\n"));
        } else {
          appendPre(
            [
              "  posts/      now/        chess/      links/      about/      guest/      404/",
              "  about.txt   README.md",
            ].join("\n"),
          );
          appendLine("Tip: try 'ls posts' or 'cat about.txt'", "is-muted");
        }
        break;
      }

      case "cd":
      case "open": {
        const target = (args[0] || "").trim();
        if (!target) {
          if (cmd === "cd") {
            navigateTo("/");
          } else {
            appendLine("Usage: open <post-slug | route>", "is-muted");
          }
          break;
        }
        const key = target.toLowerCase().replace(/\/$/, "") || "/";
        if (ROUTES[key]) {
          appendLine(`Navigating to ${ROUTES[key]}…`, "is-accent");
          navigateTo(ROUTES[key]);
          break;
        }
        const post = findPost(target);
        if (post) {
          appendLine(`Opening "${post.title}"…`, "is-accent");
          navigateTo(`/post/${post.slug}`);
          break;
        }
        appendLine(
          `${cmd}: '${target}' not found. Try 'ls' or 'ls posts'.`,
          "is-error",
        );
        break;
      }

      case "cat": {
        const file = (args[0] || "").trim().toLowerCase();
        if (!file) {
          appendLine(
            "Usage: cat <about.txt | README.md | post-slug>",
            "is-muted",
          );
          break;
        }
        if (file === "about.txt" || file === "about") {
          appendLine(
            "Hi, I'm Morax :3 23-year-old cybersecurity student from Iraq",
          );
          break;
        }
        if (file === "readme.md" || file === "readme") {
          appendLine(
            "morax.dev: Astro static frontend + Go. There is a nice surprise when you trigger all 11 reactions ;)",
          );
          break;
        }
        const post = findPost(file);
        if (post) {
          appendLine(`${post.title} (${post.date})`, "is-accent");
          appendLine(post.description);
          appendLine(
            `Tags: ${post.tags.join(", ")} · Run 'open ${post.slug}' to read.`,
            "is-muted",
          );
          break;
        }
        appendLine(`cat: ${args[0]}: No such file or post`, "is-error");
        break;
      }

      case "neofetch": {
        const clock = getMoraxClockState();
        const codex = getReactionCodex();
        const palette = getActivePalette();
        const mode = getActiveMode();
        appendPre(
          [
            "    __  ___                         visitor@morax.dev",
            "   /  |/  /___  _________ __  __    -----------------",
            "  / /|_/ / __ \\/ ___/ __ `/ |/_/    Stack:     Astro 7 + Go + SQLite (Actual stack of the site)",
            " / /  / / /_/ / /  / /_/ />  <      Theme:     " +
              `${palette} (${mode})`,
            "/_/  /_/\\____/_/   \\__,_/_/|_|      Baghdad:   " +
              `${clock.time} ${clock.tz} (${clock.status})`,
            "                                    Reactions: " +
              `${codex.count}/${codex.total}` +
              (codex.abyssUnlocked ? " + ✦ Abyss" : ""),
            "                                    Posts:     " +
              `${posts.length} published`,
          ].join("\n"),
        );
        appendSwatches();
        break;
      }

      case "theme": {
        const next = (args[0] || "").toLowerCase();
        const extra = (args[1] || "").toLowerCase();
        const elements = getAvailableElements();
        const available = getAvailablePalettes();
        if (!next) {
          const active = getActivePalette();
          const activeLabel =
            active === "custom" ? `custom ${getCustomColor()}` : active;
          appendLine(
            `Active: ${activeLabel} (${getActiveMode()})`,
            "is-accent",
          );
          appendLine(`Elements: ${elements.join(", ")}`, "is-muted");
          appendLine(`Presets:  ${PRESET_PALETTES.join(", ")}`, "is-muted");
          appendLine(
            "Modes:    light, dark, toggle | Custom: theme custom #hex",
            "is-muted",
          );
          break;
        }
        if (next === "light" || next === "dark" || next === "toggle") {
          const changed = setMode(next);
          appendLine(
            changed
              ? `Switched mode to ${getActiveMode()}.`
              : `Already in ${getActiveMode()} mode.`,
            "is-accent",
          );
          break;
        }
        if (next === "custom" && extra) {
          const applied = setCustomColor(extra);
          if (applied) {
            appendLine(`Switched custom palette to ${applied}.`, "is-accent");
          } else {
            appendLine(
              `Invalid hex color '${args[1]}'. Try e.g. 'theme custom #e879f9'.`,
              "is-error",
            );
          }
          break;
        }
        if (next.startsWith("#") && normalizeHexColor(next)) {
          const applied = setCustomColor(next);
          appendLine(`Switched custom palette to ${applied}.`, "is-accent");
          break;
        }
        if (next === SECRET_PALETTE && !isAbyssUnlocked()) {
          appendLine(
            "Permission denied: the 8th element is sealed. Look deeper for an easter egg…",
            "is-error",
          );
          break;
        }
        if (available.includes(next)) {
          const changed = setPalette(next);
          appendLine(
            changed ? `Switched palette to ${next}.` : `Already using ${next}.`,
            "is-accent",
          );
          break;
        }
        appendLine(
          `Unknown theme '${next}'. Available: ${available.join(", ")}, #hex, light, dark`,
          "is-error",
        );
        break;
      }

      case "reactions": {
        const codex = getReactionCodex();
        appendLine(
          `Elemental Reactions (${codex.count}/${codex.total} discovered):`,
          "is-accent",
        );
        const lines = codex.entries.map((entry) =>
          entry.discovered
            ? `  [x] ${entry.name.padEnd(16, " ")} (${entry.formula})`
            : `  [ ] ${"???".padEnd(16, " ")} (undiscovered)`,
        );
        if (codex.abyssUnlocked) {
          lines.push(
            codex.abyssReaction
              ? `  [✦] ${"Abyssal Corrosion".padEnd(16, " ")} (Abyss + Any)`
              : `  [ ] ${"✦ ???".padEnd(16, " ")} (mix Abyss with another element)`,
          );
        }
        appendPre(lines.join("\n"));
        break;
      }

      case "census": {
        runCensusCommand();
        break;
      }

      case "chess": {
        runChessCommand();
        break;
      }

      case "random": {
        if (!posts.length) {
          appendLine("No posts available yet.", "is-muted");
          break;
        }
        const pick = posts[Math.floor(Math.random() * posts.length)];
        appendLine(`Warping to "${pick.title}"…`, "is-accent");
        navigateTo(`/post/${pick.slug}`);
        break;
      }

      case "snake": {
        appendLine("Launching 404 Elemental Snake…", "is-accent");
        navigateTo("/404");
        break;
      }

      case "whoami": {
        appendLine(
          `visitor@morax.dev (uid=1337, element=${getActivePalette()})`,
        );
        break;
      }

      case "date":
      case "uptime": {
        const clock = getMoraxClockState();
        appendLine(
          `Baghdad local time: ${clock.time} ${clock.tz} · Status: ${clock.status}`,
        );
        break;
      }

      case "fortune": {
        let idx = Math.floor(Math.random() * FORTUNES.length);
        if (FORTUNES.length > 1 && idx === lastFortuneIdx) {
          idx = (idx + 1) % FORTUNES.length;
        }
        lastFortuneIdx = idx;
        appendLine(FORTUNES[idx], "is-accent");
        break;
      }

      case "cowsay": {
        appendPre(makeCowsay(argStr));
        break;
      }

      case "echo": {
        appendLine(argStr);
        break;
      }

      case "sudo": {
        const sub = argStr.toLowerCase();
        if (
          sub.includes("rm -rf /") ||
          sub.includes("rm -fr /") ||
          sub.includes("rm -rf /*")
        ) {
          triggerKernelPanic();
          break;
        }
        if (!sub) {
          appendLine("usage: sudo <command>", "is-muted");
          break;
        }
        appendLine(
          "visitor is not in the sudoers file. This incident will be reported to Morax.",
          "is-error",
        );
        break;
      }

      case "clear":
      case "cls": {
        output?.replaceChildren();
        break;
      }

      case "exit":
      case "quit":
      case "q": {
        closeTerminal();
        break;
      }

      default: {
        appendLine(
          `morax-sh: command not found: ${cmd}. Type 'help' to see commands.`,
          "is-error",
        );
      }
    }
  }

  function autocomplete() {
    if (!input) return;
    const raw = input.value;
    const hasTrailingSpace = /\s$/.test(raw);
    const parts = raw.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) return;

    // Autocomplete first token (command name)
    if (parts.length === 1 && !hasTrailingSpace) {
      const prefix = parts[0].toLowerCase();
      const matches = COMMAND_NAMES.filter((c) => c.startsWith(prefix));
      if (matches.length === 1) {
        input.value = `${matches[0]} `;
      } else if (matches.length > 1) {
        appendLine(matches.join("  "), "is-muted");
      }
      return;
    }

    const cmd = parts[0].toLowerCase();
    const argPrefix = hasTrailingSpace
      ? ""
      : parts[parts.length - 1].toLowerCase();
    let candidates = [];

    if (cmd === "theme") {
      candidates = [...getAvailablePalettes(), "light", "dark", "toggle"];
    } else if (cmd === "open") {
      candidates = posts.map((p) => p.slug);
    } else if (cmd === "cd") {
      candidates = ["/", "posts", "now", "chess", "links", "about", "guest", "404"];
    } else if (cmd === "cat") {
      candidates = ["about.txt", "README.md", ...posts.map((p) => p.slug)];
    }

    const matches = candidates.filter((c) =>
      c.toLowerCase().startsWith(argPrefix),
    );
    if (matches.length === 1) {
      input.value = `${cmd} ${matches[0]}`;
    } else if (matches.length > 1) {
      appendLine(matches.join("  "), "is-muted");
    }
  }

  // Event listeners
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!input) return;
    const val = input.value;
    input.value = "";
    runCommand(val);
  });

  input?.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      autocomplete();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (history.length && historyIdx > 0) {
        historyIdx--;
        input.value = history[historyIdx];
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIdx < history.length - 1) {
        historyIdx++;
        input.value = history[historyIdx];
      } else {
        historyIdx = history.length;
        input.value = "";
      }
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "l"
    ) {
      event.preventDefault();
      output?.replaceChildren();
    } else if ((event.key === "`" || event.key === "~") && input.value === "") {
      event.preventDefault();
      closeTerminal();
    }
  });

  output?.addEventListener("click", () => {
    if (window.getSelection()?.toString()) return;
    input?.focus();
  });

  toggler?.addEventListener("click", toggleTerminal);
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("[data-open-terminal]")) {
      toggleTerminal();
    }
  });
  closeBtn?.addEventListener("click", closeTerminal);
  backdrop.addEventListener("click", closeTerminal);
  panicReboot?.addEventListener("click", closeKernelPanic);

  // Global keyboard shortcuts: ~ / ` and Ctrl/Cmd+K, plus Escape
  window.addEventListener("keydown", (event) => {
    if (panicOverlay && !panicOverlay.hidden) {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        closeKernelPanic();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      toggleTerminal();
      return;
    }

    if (event.key === "Escape" && !dialog.hidden) {
      event.preventDefault();
      closeTerminal();
      return;
    }

    if (event.key === "`" || event.key === "~") {
      const target = event.target;
      const inEditable =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (!inEditable) {
        event.preventDefault();
        toggleTerminal();
      }
    }
  });

  if (openImmediately) {
    openTerminal();
  }
}

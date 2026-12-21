import { API_URL, CHESS_CONFIG } from "../config.ts";

const CLIENT_CACHE_KEY = "morax-chess-cache-v1";
const CLIENT_CACHE_TTL_MS = 2 * 60 * 1000;
const SVG_NS = "http://www.w3.org/2000/svg";

const MODE_ORDER = ["rapid", "blitz", "bullet", "daily", "daily960"];
const MODE_LABELS = {
  rapid: "Rapid",
  blitz: "Blitz",
  bullet: "Bullet",
  daily: "Daily",
  daily960: "Daily 960",
};

const FILTER_MODES = ["all", "rapid", "blitz", "bullet", "daily"];

let memoryCache = null;

function readCachedData() {
  const now = Date.now();
  if (memoryCache && now < memoryCache.expiresAt) {
    return memoryCache.data;
  }
  try {
    const raw = sessionStorage.getItem(CLIENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && now < parsed.expiresAt) {
      memoryCache = parsed;
      return parsed.data;
    }
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

function writeCachedData(data) {
  if (!data || data.stale) return;
  const entry = {
    data,
    expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
  };
  memoryCache = entry;
  try {
    sessionStorage.setItem(CLIENT_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors.
  }
}

export async function fetchChessData({ force = false, signal } = {}) {
  if (!force) {
    const cached = readCachedData();
    if (cached) return cached;
  }

  const res = await fetch(`${API_URL}/chess`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (!payload?.success || !payload.data) {
    throw new Error(payload?.message || "Invalid response from API");
  }

  writeCachedData(payload.data);
  return payload.data;
}

function safeExternalUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}

function formatNumber(value) {
  if (!Number.isFinite(Number(value))) return "-";
  return new Intl.NumberFormat("en").format(Number(value));
}

function formatPercent(value) {
  if (!Number.isFinite(Number(value))) return "0%";
  const n = Number(value);
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

function formatDate(unixSec) {
  if (!unixSec) return "-";
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(unixSec * 1000));
}

function formatRelativeTime(unixSec) {
  if (!unixSec) return "-";
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - Number(unixSec));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(unixSec);
}

function getModeLabel(key) {
  return (
    MODE_LABELS[key] || (key ? key.charAt(0).toUpperCase() + key.slice(1) : "-")
  );
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function makeExternalLink(href, label, className) {
  const safe = safeExternalUrl(href);
  if (!safe) return null;
  const a = el("a", className);
  a.href = safe;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = label;
  return a;
}

function buildWdlBar(win, draw, loss) {
  const total = win + draw + loss;
  const bar = el("div", "chess-wdl-bar");
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `${win} wins, ${draw} draws, ${loss} losses`);

  if (total <= 0) return bar;

  const segments = [
    { cls: "is-win", count: win, label: "Wins" },
    { cls: "is-draw", count: draw, label: "Draws" },
    { cls: "is-loss", count: loss, label: "Losses" },
  ];

  segments.forEach((seg) => {
    if (seg.count <= 0) return;
    const pct = (seg.count / total) * 100;
    const span = el("span", `chess-wdl-seg ${seg.cls}`);
    span.style.width = `${pct.toFixed(2)}%`;
    span.title = `${seg.label}: ${formatNumber(seg.count)} (${pct.toFixed(1)}%)`;
    bar.append(span);
  });

  return bar;
}

// --- /now compact widget (current Blitz and Rapid ratings only) ---

export function initNowChess(container) {
  const widget = container.querySelector("[data-now-chess]");
  if (!widget) return;

  const rapidEl = widget.querySelector("[data-now-chess-rapid]");
  const blitzEl = widget.querySelector("[data-now-chess-blitz]");
  const statusEl = widget.querySelector("[data-now-chess-status]");

  const controller = new AbortController();

  fetchChessData({ signal: controller.signal })
    .then((data) => {
      const rapid = data?.stats?.rapid?.rating;
      const blitz = data?.stats?.blitz?.rating;

      if (rapidEl) {
        rapidEl.textContent = rapid ? formatNumber(rapid) : "Unrated";
      }
      if (blitzEl) {
        blitzEl.textContent = blitz ? formatNumber(blitz) : "Unrated";
      }
      if (statusEl) {
        statusEl.textContent = data?.stale ? "Cached" : "Live";
      }
      widget.setAttribute("data-chess-state", "ready");
    })
    .catch((err) => {
      if (err?.name === "AbortError") return;
      if (rapidEl) rapidEl.textContent = "-";
      if (blitzEl) blitzEl.textContent = "-";
      if (statusEl) statusEl.textContent = "Offline";
      widget.setAttribute("data-chess-state", "error");
    });

  return () => {
    controller.abort();
  };
}

// --- /chess full telemetry page ---

export function initChessPage(container) {
  const root = container.querySelector("[data-chess-page]");
  if (!root) return;

  const loadingEl = root.querySelector("[data-chess-loading]");
  const errorEl = root.querySelector("[data-chess-error]");
  const errorMsgEl = root.querySelector("[data-chess-error-msg]");
  const contentEl = root.querySelector("[data-chess-content]");
  const syncMetaEl = root.querySelector("[data-chess-sync]");
  const refreshBtn = root.querySelector("[data-chess-refresh]");
  const retryBtn = root.querySelector("[data-chess-retry]");

  const profileHost = root.querySelector("[data-chess-profile]");
  const overviewHost = root.querySelector("[data-chess-overview]");
  const modesGrid = root.querySelector("[data-chess-modes]");
  const puzzlesSection = root.querySelector("[data-chess-puzzles-section]");
  const puzzlesHost = root.querySelector("[data-chess-puzzles]");
  const chartTabsHost = root.querySelector("[data-chess-chart-tabs]");
  const chartReadoutEl = root.querySelector("[data-chess-chart-readout]");
  const chartDeltaEl = root.querySelector("[data-chess-chart-delta]");
  const chartHost = root.querySelector("[data-chess-chart]");
  const formHost = root.querySelector("[data-chess-form]");
  const streakHost = root.querySelector("[data-chess-streak]");
  const accuracyHost = root.querySelector("[data-chess-accuracy]");
  const colorHost = root.querySelector("[data-chess-colors]");
  const openingsHost = root.querySelector("[data-chess-openings]");
  const terminationsHost = root.querySelector("[data-chess-terminations]");
  const gameFiltersHost = root.querySelector("[data-chess-game-filters]");
  const gameStatusEl = root.querySelector("[data-chess-game-status]");
  const gamesHost = root.querySelector("[data-chess-games]");

  let activeController = null;
  let currentData = null;
  let activeChartMode = null;
  let activeGameFilter = "all";
  let destroyed = false;

  function setViewState(state, message = "") {
    if (loadingEl) loadingEl.hidden = state !== "loading";
    if (errorEl) errorEl.hidden = state !== "error";
    if (contentEl) contentEl.hidden = state !== "ready";
    if (errorMsgEl && message) errorMsgEl.textContent = message;
  }

  function renderProfile(data) {
    if (!profileHost || !overviewHost) return;
    const p = data.profile || {};
    const s = data.summary || {};

    profileHost.replaceChildren();

    const identityRow = el("div", "chess-identity");

    const avatarUrl = safeExternalUrl(p.avatar);
    if (avatarUrl) {
      const frame = el("div", "chess-avatar");
      const img = document.createElement("img");
      img.src = avatarUrl;
      img.alt = `${p.username || CHESS_CONFIG.username} Chess.com avatar`;
      img.loading = "eager";
      img.decoding = "async";
      frame.append(img);
      identityRow.append(frame);
    }

    const headText = el("div", "chess-identity-text");
    const nameLine = el("div", "chess-name-line");
    if (p.title) {
      nameLine.append(el("span", "chess-title-badge", p.title));
    }
    const h1 = el("h1", "", p.username || CHESS_CONFIG.username);
    nameLine.append(h1);
    headText.append(nameLine);

    const badges = el("div", "chess-meta-badges");
    if (p.league)
      badges.append(el("span", "chess-pill is-accent", `${p.league} League`));
    if (p.country_code) badges.append(el("span", "chess-pill", p.country_code));
    if (p.location) badges.append(el("span", "chess-pill", p.location));
    if (p.status) badges.append(el("span", "chess-pill", p.status));
    if (p.verified)
      badges.append(el("span", "chess-pill is-accent", "Verified"));
    if (badges.childNodes.length) headText.append(badges);

    const subMeta = el("dl", "chess-profile-meta");
    const metaRows = [
      ["Joined", formatDate(p.joined)],
      ["Last online", formatRelativeTime(p.last_online)],
      ["Followers", formatNumber(p.followers ?? 0)],
    ];
    if (data.stats?.fide) {
      metaRows.push(["FIDE", formatNumber(data.stats.fide)]);
    }
    metaRows.forEach(([k, v]) => {
      const pair = el("div", "chess-profile-meta-item");
      pair.append(el("dt", "", k), el("dd", "", v));
      subMeta.append(pair);
    });
    headText.append(subMeta);

    const actionRow = el("div", "chess-profile-actions");
    const profileLink = makeExternalLink(
      p.url || CHESS_CONFIG.profileUrl,
      "Open on Chess.com →",
      "btn",
    );
    if (profileLink) actionRow.append(profileLink);
    headText.append(actionRow);

    identityRow.append(headText);
    profileHost.append(identityRow);

    // Side overview rail
    overviewHost.replaceChildren();
    overviewHost.append(el("p", "eyebrow", "Career Summary"));

    const headlineGrid = el("div", "chess-career-grid");
    const careerStats = [
      {
        label: "Highest Current",
        value: s.highest_rating ? formatNumber(s.highest_rating) : "-",
        sub: s.highest_mode ? getModeLabel(s.highest_mode) : "Unrated",
      },
      {
        label: "All-Time Peak",
        value: s.best_ever_rating ? formatNumber(s.best_ever_rating) : "-",
        sub: s.best_ever_mode ? getModeLabel(s.best_ever_mode) : "Unrated",
      },
      {
        label: "Rated Games",
        value: formatNumber(s.total_games || 0),
        sub: `${formatPercent(s.win_rate || 0)} win rate`,
      },
      {
        label: "Record (W-D-L)",
        value: `${formatNumber(s.total_win || 0)}-${formatNumber(s.total_draw || 0)}-${formatNumber(s.total_loss || 0)}`,
        sub: s.total_games
          ? `${formatPercent((((s.total_win || 0) + (s.total_draw || 0) * 0.5) / s.total_games) * 100)} score`
          : "No games yet",
      },
    ];

    careerStats.forEach((item) => {
      const cell = el("div", "chess-career-cell");
      cell.append(
        el("span", "chess-career-label", item.label),
        el("strong", "chess-career-val", item.value),
        el("span", "chess-career-sub", item.sub),
      );
      headlineGrid.append(cell);
    });

    overviewHost.append(headlineGrid);
    if ((s.total_games || 0) > 0) {
      const barWrap = el("div", "chess-career-bar");
      barWrap.append(
        buildWdlBar(s.total_win || 0, s.total_draw || 0, s.total_loss || 0),
      );
      const legend = el("div", "chess-wdl-legend");
      legend.append(
        el("span", "is-win", `W ${formatNumber(s.total_win || 0)}`),
        el("span", "is-draw", `D ${formatNumber(s.total_draw || 0)}`),
        el("span", "is-loss", `L ${formatNumber(s.total_loss || 0)}`),
      );
      barWrap.append(legend);
      overviewHost.append(barWrap);
    }
  }

  function renderModes(data) {
    if (!modesGrid) return;
    modesGrid.replaceChildren();
    const stats = data.stats || {};

    const playedModes = MODE_ORDER.filter((m) => stats[m]);
    const listToRender = playedModes.length
      ? playedModes
      : ["rapid", "blitz", "bullet", "daily"];

    listToRender.forEach((modeKey) => {
      const mode = stats[modeKey];
      const card = el("article", `chess-mode-card${mode ? "" : " is-unrated"}`);

      const head = el("div", "chess-mode-head");
      head.append(el("span", "chess-mode-name", getModeLabel(modeKey)));
      head.append(
        el(
          "span",
          "chess-mode-last",
          mode?.last_date ? formatRelativeTime(mode.last_date) : "Unrated",
        ),
      );
      card.append(head);

      if (!mode) {
        card.append(
          el("div", "chess-mode-rating", "-"),
          el("p", "chess-mode-empty", "No rated games recorded yet."),
        );
        modesGrid.append(card);
        return;
      }

      const ratingRow = el("div", "chess-mode-rating-row");
      ratingRow.append(
        el("div", "chess-mode-rating", formatNumber(mode.rating)),
      );
      if (mode.rd) {
        ratingRow.append(el("span", "chess-mode-rd", `±${mode.rd} RD`));
      }
      card.append(ratingRow);

      const peakRow = el("div", "chess-mode-peak");
      if (mode.best_rating) {
        const peakText = el(
          "span",
          "",
          `Peak ${formatNumber(mode.best_rating)}${mode.best_date ? ` · ${formatDate(mode.best_date)}` : ""}`,
        );
        peakRow.append(peakText);
        const peakLink = makeExternalLink(
          mode.best_game,
          "Game ↗",
          "chess-inline-link",
        );
        if (peakLink) peakRow.append(peakLink);
      } else {
        peakRow.append(el("span", "", "Peak rating pending"));
      }
      card.append(peakRow);

      card.append(buildWdlBar(mode.win, mode.draw, mode.loss));

      const wdlRow = el("div", "chess-mode-wdl");
      wdlRow.append(
        el("span", "is-win", `${formatNumber(mode.win)}W`),
        el("span", "is-draw", `${formatNumber(mode.draw)}D`),
        el("span", "is-loss", `${formatNumber(mode.loss)}L`),
        el("span", "chess-mode-wr", `${formatPercent(mode.win_rate)} WR`),
      );
      card.append(wdlRow);

      const foot = el("div", "chess-mode-foot");
      foot.append(el("span", "", `${formatNumber(mode.total)} games`));
      if (mode.timeout_percent > 0) {
        foot.append(el("span", "", `${mode.timeout_percent}% timeout`));
      }
      card.append(foot);

      modesGrid.append(card);
    });
  }

  function renderPuzzles(data) {
    if (!puzzlesSection || !puzzlesHost) return;
    const t = data.stats?.tactics;
    const pr = data.stats?.puzzle_rush;
    const fide = data.stats?.fide;

    const cards = [];
    if (t?.highest_rating) {
      cards.push({
        label: "Tactics Peak",
        value: formatNumber(t.highest_rating),
        meta: t.highest_date
          ? `Set ${formatDate(t.highest_date)}`
          : "All-time best",
      });
    }
    if (t?.lowest_rating) {
      cards.push({
        label: "Tactics Floor",
        value: formatNumber(t.lowest_rating),
        meta: t.lowest_date
          ? `Logged ${formatDate(t.lowest_date)}`
          : "Historical low",
      });
    }
    if (pr?.best_score) {
      cards.push({
        label: "Puzzle Rush Best",
        value: formatNumber(pr.best_score),
        meta: pr.best_attempts
          ? `${formatNumber(pr.best_attempts)} attempts`
          : "Personal record",
      });
    }
    if (pr?.daily_score) {
      cards.push({
        label: "Puzzle Rush Today",
        value: formatNumber(pr.daily_score),
        meta: pr.daily_attempts
          ? `${formatNumber(pr.daily_attempts)} attempts`
          : "Daily run",
      });
    }
    if (fide) {
      cards.push({
        label: "FIDE Rating",
        value: formatNumber(fide),
        meta: "Declared OTB rating",
      });
    }

    if (!cards.length) {
      puzzlesSection.hidden = true;
      return;
    }

    puzzlesSection.hidden = false;
    puzzlesHost.replaceChildren();
    cards.forEach((item) => {
      const cell = el("div", "chess-puzzle-card");
      cell.append(
        el("span", "chess-puzzle-label", item.label),
        el("strong", "chess-puzzle-val", item.value),
        el("span", "chess-puzzle-meta", item.meta),
      );
      puzzlesHost.append(cell);
    });
  }

  function renderRatingChart(data) {
    if (!chartTabsHost || !chartHost) return;
    const historyMap = data.analytics?.rating_history || {};
    const availableModes = MODE_ORDER.filter(
      (m) => Array.isArray(historyMap[m]) && historyMap[m].length > 0,
    );

    chartTabsHost.replaceChildren();
    chartHost.replaceChildren();

    if (!availableModes.length) {
      if (chartDeltaEl) chartDeltaEl.textContent = "-";
      if (chartReadoutEl)
        chartReadoutEl.textContent = "No recent rated games to plot.";
      chartHost.append(
        el(
          "p",
          "chess-empty-note",
          "Play a few rated games to generate a trajectory curve.",
        ),
      );
      return;
    }

    if (!activeChartMode || !availableModes.includes(activeChartMode)) {
      // Pick the mode with the most points (tie-break: rapid, blitz, bullet, daily)
      activeChartMode = availableModes.reduce((best, cur) =>
        historyMap[cur].length > historyMap[best].length ? cur : best,
      );
    }

    availableModes.forEach((mode) => {
      const btn = el(
        "button",
        `chess-tab-btn${mode === activeChartMode ? " active" : ""}`,
      );
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(mode === activeChartMode));
      btn.append(
        el("span", "", getModeLabel(mode)),
        el("span", "filter-count", `[${historyMap[mode].length}]`),
      );
      btn.addEventListener("click", () => {
        activeChartMode = mode;
        renderRatingChart(data);
      });
      chartTabsHost.append(btn);
    });

    const points = historyMap[activeChartMode];
    const first = points[0];
    const last = points[points.length - 1];
    const delta = last.rating - first.rating;

    if (chartDeltaEl) {
      const sign = delta > 0 ? "+" : "";
      chartDeltaEl.textContent = `${sign}${delta} over last ${points.length} ${points.length === 1 ? "game" : "games"}`;
      chartDeltaEl.className = `chess-chart-delta ${delta > 0 ? "is-pos" : delta < 0 ? "is-neg" : ""}`;
    }

    if (chartReadoutEl) {
      chartReadoutEl.textContent = `Latest: ${formatNumber(last.rating)} (${last.result.toUpperCase()} · ${formatDate(last.end_time)})`;
    }

    if (points.length < 2) {
      chartHost.append(
        el(
          "p",
          "chess-empty-note",
          `Only 1 recent rated ${getModeLabel(activeChartMode)} game (${formatNumber(last.rating)}). Need at least 2 points for a trend line.`,
        ),
      );
      return;
    }

    const W = 640;
    const H = 200;
    const padL = 46;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const ratings = points.map((pt) => pt.rating);
    const minVal = Math.min(...ratings);
    const maxVal = Math.max(...ratings);
    const span = Math.max(20, maxVal - minVal);
    const yMin = Math.floor((minVal - span * 0.12) / 5) * 5;
    const yMax = Math.ceil((maxVal + span * 0.12) / 5) * 5;
    const ySpan = Math.max(10, yMax - yMin);

    const xFor = (idx) => padL + (idx / (points.length - 1)) * plotW;
    const yFor = (val) => padT + (1 - (val - yMin) / ySpan) * plotH;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "chess-sparkline-svg",
      role: "img",
      "aria-label": `${getModeLabel(activeChartMode)} rating trend from ${first.rating} to ${last.rating}`,
    });

    // Grid lines (3 horizontal guides)
    const ticks = [yMax, Math.round((yMax + yMin) / 2), yMin];
    ticks.forEach((tick) => {
      const y = yFor(tick);
      svg.append(
        svgEl("line", {
          x1: padL,
          y1: y.toFixed(1),
          x2: W - padR,
          y2: y.toFixed(1),
          class: "chess-chart-grid",
        }),
      );
      const label = svgEl("text", {
        x: padL - 8,
        y: (y + 3.5).toFixed(1),
        "text-anchor": "end",
        class: "chess-chart-axis",
      });
      label.textContent = String(tick);
      svg.append(label);
    });

    // Area polygon under line
    const coords = points.map((pt, i) => [xFor(i), yFor(pt.rating)]);
    const linePoints = coords
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" ");
    const areaPoints = [
      `${coords[0][0].toFixed(1)},${(padT + plotH).toFixed(1)}`,
      ...coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`),
      `${coords[coords.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)}`,
    ].join(" ");

    svg.append(
      svgEl("polygon", { points: areaPoints, class: "chess-chart-area" }),
    );
    svg.append(
      svgEl("polyline", { points: linePoints, class: "chess-chart-line" }),
    );

    // X-axis start & end dates
    const startLabel = svgEl("text", {
      x: padL,
      y: H - 6,
      "text-anchor": "start",
      class: "chess-chart-axis",
    });
    startLabel.textContent = formatDate(first.end_time);
    svg.append(startLabel);

    const endLabel = svgEl("text", {
      x: W - padR,
      y: H - 6,
      "text-anchor": "end",
      class: "chess-chart-axis",
    });
    endLabel.textContent = formatDate(last.end_time);
    svg.append(endLabel);

    // Interactive point markers
    points.forEach((pt, i) => {
      const [x, y] = coords[i];
      const dot = svgEl("rect", {
        x: (x - 3.2).toFixed(1),
        y: (y - 3.2).toFixed(1),
        width: 6.4,
        height: 6.4,
        class: `chess-chart-node is-${pt.result}`,
        tabindex: "0",
      });
      const title = svgEl("title");
      title.textContent = `${pt.rating} (${pt.result.toUpperCase()}) · ${formatDate(pt.end_time)}`;
      dot.append(title);

      const showReadout = () => {
        if (chartReadoutEl) {
          chartReadoutEl.textContent = `Rating ${formatNumber(pt.rating)} · ${pt.result.toUpperCase()} · ${formatDate(pt.end_time)}`;
        }
      };
      dot.addEventListener("mouseenter", showReadout);
      dot.addEventListener("focus", showReadout);
      svg.append(dot);
    });

    chartHost.append(svg);
  }

  function renderFormAndColors(data) {
    const analytics = data.analytics || {};

    if (formHost) {
      formHost.replaceChildren();
      const form = Array.isArray(analytics.form) ? analytics.form : [];
      if (!form.length) {
        formHost.append(
          el("span", "chess-empty-note", "No recent games found."),
        );
      } else {
        form.forEach((entry) => {
          const resultCls =
            entry.result === "W"
              ? "is-win"
              : entry.result === "L"
                ? "is-loss"
                : "is-draw";
          const safe = safeExternalUrl(entry.url);
          const tile = safe
            ? el("a", `chess-form-tile ${resultCls}`, entry.result)
            : el("span", `chess-form-tile ${resultCls}`, entry.result);
          if (safe) {
            tile.href = safe;
            tile.target = "_blank";
            tile.rel = "noopener noreferrer";
          }
          tile.title = `${entry.result} vs ${entry.opponent || "opponent"} (${getModeLabel(entry.time_class)} · ${formatDate(entry.end_time)})`;
          formHost.append(tile);
        });
      }
    }

    if (streakHost) {
      const st = analytics.current_streak;
      if (st && st.count > 0) {
        const label =
          st.type === "win"
            ? `${st.count} Win Streak`
            : st.type === "loss"
              ? `${st.count} Loss Streak`
              : `${st.count} Draw Streak`;
        streakHost.textContent = label;
        streakHost.className = `chess-pill ${st.type === "win" ? "is-accent" : ""}`;
        streakHost.hidden = false;
      } else {
        streakHost.hidden = true;
      }
    }

    if (accuracyHost) {
      if (analytics.avg_accuracy != null && analytics.accuracy_games > 0) {
        accuracyHost.textContent = `Avg Accuracy ${formatPercent(analytics.avg_accuracy)} (${analytics.accuracy_games} reviewed)`;
        accuracyHost.hidden = false;
      } else {
        accuracyHost.hidden = true;
      }
    }

    if (colorHost) {
      colorHost.replaceChildren();
      const white = analytics.by_color?.white || {
        games: 0,
        win: 0,
        draw: 0,
        loss: 0,
        win_rate: 0,
      };
      const black = analytics.by_color?.black || {
        games: 0,
        win: 0,
        draw: 0,
        loss: 0,
        win_rate: 0,
      };

      [
        { key: "white", label: "As White", rec: white },
        { key: "black", label: "As Black", rec: black },
      ].forEach(({ key, label, rec }) => {
        const box = el("div", "chess-color-box");
        const top = el("div", "chess-color-head");
        const nameWrap = el("span", "chess-color-name");
        nameWrap.append(
          el("span", `chess-piece-swatch is-${key}`),
          document.createTextNode(label),
        );
        top.append(
          nameWrap,
          el("strong", "chess-color-wr", formatPercent(rec.win_rate)),
        );
        box.append(top);
        box.append(buildWdlBar(rec.win, rec.draw, rec.loss));
        box.append(
          el(
            "div",
            "chess-color-sub",
            `${rec.games} games · ${rec.win}W / ${rec.draw}D / ${rec.loss}L`,
          ),
        );
        colorHost.append(box);
      });
    }
  }

  function renderOpeningsAndTerminations(data) {
    const analytics = data.analytics || {};

    if (openingsHost) {
      openingsHost.replaceChildren();
      const openings = Array.isArray(analytics.top_openings)
        ? analytics.top_openings
        : [];
      if (!openings.length) {
        openingsHost.append(
          el(
            "p",
            "chess-empty-note",
            "Not enough recent games with opening data.",
          ),
        );
      } else {
        const list = el("ul", "chess-openings-list");
        openings.forEach((op) => {
          const li = el("li", "chess-opening-row");
          const top = el("div", "chess-opening-top");
          const nameWrap = el("div", "chess-opening-title");
          if (op.eco_code) {
            nameWrap.append(el("span", "chess-eco-badge", op.eco_code));
          }
          nameWrap.append(el("span", "chess-opening-name", op.name));
          top.append(
            nameWrap,
            el(
              "span",
              "chess-opening-score",
              `${formatPercent(op.win_rate)} · ${op.games}g`,
            ),
          );
          li.append(top);
          li.append(buildWdlBar(op.win, op.draw, op.loss));
          li.append(
            el(
              "div",
              "chess-opening-sub",
              `${op.win}W · ${op.draw}D · ${op.loss}L`,
            ),
          );
          list.append(li);
        });
        openingsHost.append(list);
      }
    }

    if (terminationsHost) {
      terminationsHost.replaceChildren();
      const term = analytics.terminations || {};
      const total = analytics.sample_size || 0;
      if (total <= 0) {
        terminationsHost.append(
          el("p", "chess-empty-note", "No recent games to analyze."),
        );
      } else {
        const rows = [
          {
            label: "Won by Checkmate",
            count: term.win_by_checkmate || 0,
            kind: "win",
          },
          {
            label: "Won by Resignation",
            count: term.win_by_resignation || 0,
            kind: "win",
          },
          {
            label: "Won on Time",
            count: term.win_by_timeout || 0,
            kind: "win",
          },
          {
            label: "Lost by Checkmate",
            count: term.loss_by_checkmate || 0,
            kind: "loss",
          },
          {
            label: "Lost by Resignation",
            count: term.loss_by_resignation || 0,
            kind: "loss",
          },
          {
            label: "Lost on Time",
            count: term.loss_by_timeout || 0,
            kind: "loss",
          },
          { label: "Draws", count: term.draws || 0, kind: "draw" },
        ].filter((r) => r.count > 0);

        if (!rows.length) {
          terminationsHost.append(
            el("p", "chess-empty-note", "No termination breakdown yet."),
          );
        } else {
          const maxCount = Math.max(...rows.map((r) => r.count), 1);
          const list = el("ul", "chess-term-list");
          rows.forEach((r) => {
            const li = el("li", "chess-term-row");
            const head = el("div", "chess-term-head");
            head.append(
              el("span", "", r.label),
              el(
                "span",
                "chess-term-count",
                `${r.count} (${formatPercent((r.count / total) * 100)})`,
              ),
            );
            const track = el("div", "chess-term-track");
            const fill = el("span", `chess-term-fill is-${r.kind}`);
            fill.style.width = `${((r.count / maxCount) * 100).toFixed(1)}%`;
            track.append(fill);
            li.append(head, track);
            list.append(li);
          });
          terminationsHost.append(list);
        }
      }
    }
  }

  function renderGames(data) {
    if (!gameFiltersHost || !gamesHost) return;
    const allGames = Array.isArray(data.recent_games) ? data.recent_games : [];

    // Rebuild filter buttons with live counts
    gameFiltersHost.replaceChildren();
    FILTER_MODES.forEach((mode) => {
      const count =
        mode === "all"
          ? allGames.length
          : allGames.filter((g) => g.time_class === mode).length;
      if (mode !== "all" && count === 0) return;

      const btn = el(
        "button",
        `chess-tab-btn${activeGameFilter === mode ? " active" : ""}`,
      );
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(activeGameFilter === mode));
      btn.append(
        el("span", "", mode === "all" ? "All" : getModeLabel(mode)),
        el("span", "filter-count", `[${count}]`),
      );
      btn.addEventListener("click", () => {
        activeGameFilter = mode;
        renderGames(data);
      });
      gameFiltersHost.append(btn);
    });

    const filtered =
      activeGameFilter === "all"
        ? allGames
        : allGames.filter((g) => g.time_class === activeGameFilter);

    if (gameStatusEl) {
      gameStatusEl.textContent =
        activeGameFilter === "all"
          ? `Showing ${filtered.length} recent ${filtered.length === 1 ? "game" : "games"}`
          : `Showing ${filtered.length} ${getModeLabel(activeGameFilter).toLowerCase()} ${filtered.length === 1 ? "game" : "games"}`;
    }

    gamesHost.replaceChildren();
    if (!filtered.length) {
      gamesHost.append(
        el("p", "chess-empty-note", "No recent games in this category."),
      );
      return;
    }

    const list = el("ul", "chess-games-list");
    filtered.forEach((g) => {
      const li = el("li", `chess-game-row is-${g.result}`);

      // Outcome column
      const outcomeCol = el("div", "chess-game-outcome");
      outcomeCol.append(
        el("span", `chess-result-badge is-${g.result}`, g.result.toUpperCase()),
        el("span", "chess-game-term", g.termination || "Finished"),
      );

      // Matchup column
      const matchupCol = el("div", "chess-game-matchup");
      const oppLine = el("div", "chess-game-opp-line");
      oppLine.append(
        el("span", `chess-piece-swatch is-${g.color}`, ""),
        el("span", "chess-game-vs", "vs"),
        el("strong", "chess-game-opp", g.opponent || "Unknown"),
        el(
          "span",
          "chess-game-rating",
          g.opponent_rating ? `(${g.opponent_rating})` : "",
        ),
      );
      const subLine = el("div", "chess-game-sub");
      const metaBits = [
        `${getModeLabel(g.time_class)} ${g.time_control}`,
        g.player_rating ? `Me ${g.player_rating}` : "",
        g.moves ? `${g.moves} moves` : "",
        g.accuracy != null ? `${formatPercent(g.accuracy)} acc` : "",
        !g.rated ? "Casual" : "",
      ].filter(Boolean);
      subLine.textContent = metaBits.join(" · ");

      matchupCol.append(oppLine, subLine);
      if (g.opening) {
        const openingLine = el("div", "chess-game-opening");
        if (g.eco_code) {
          openingLine.append(el("span", "chess-eco-inline", g.eco_code));
        }
        openingLine.append(document.createTextNode(g.opening));
        matchupCol.append(openingLine);
      }

      // Date + Link column
      const rightCol = el("div", "chess-game-right");
      rightCol.append(
        el("time", "chess-game-date", formatRelativeTime(g.end_time)),
      );
      const reviewLink = makeExternalLink(
        g.url,
        "Review →",
        "chess-inline-link",
      );
      if (reviewLink) rightCol.append(reviewLink);

      li.append(outcomeCol, matchupCol, rightCol);
      list.append(li);
    });

    gamesHost.append(list);
  }

  function renderAll(data) {
    currentData = data;
    if (syncMetaEl) {
      const suffix = data.stale ? " · Stale cache" : "";
      syncMetaEl.textContent = `Synced ${formatRelativeTime(data.fetched_at)}${suffix}`;
    }
    renderProfile(data);
    renderModes(data);
    renderPuzzles(data);
    renderRatingChart(data);
    renderFormAndColors(data);
    renderOpeningsAndTerminations(data);
    renderGames(data);
    setViewState("ready");
  }

  async function load(force = false) {
    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;

    if (!currentData) {
      setViewState("loading");
      if (syncMetaEl) {
        syncMetaEl.textContent = "Connecting to Chess.com…";
      }
    }
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Syncing…";
    }

    try {
      const data = await fetchChessData({ force, signal: controller.signal });
      if (destroyed) return;
      renderAll(data);
    } catch (err) {
      if (err?.name === "AbortError" || destroyed) return;
      if (!currentData) {
        setViewState(
          "error",
          "Could not reach api.morax.dev/chess right now. Chess.com or the backend proxy might be temporarily unavailable.",
        );
      }
      if (syncMetaEl) {
        syncMetaEl.textContent = "Sync failed";
      }
    } finally {
      if (!destroyed && refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "Refresh";
      }
    }
  }

  const onRefresh = () => load(true);
  const onRetry = () => load(true);
  refreshBtn?.addEventListener("click", onRefresh);
  retryBtn?.addEventListener("click", onRetry);

  load(false);

  return () => {
    destroyed = true;
    activeController?.abort();
    refreshBtn?.removeEventListener("click", onRefresh);
    retryBtn?.removeEventListener("click", onRetry);
  };
}

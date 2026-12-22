#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEFAULT_API_BASE = "https://nekoweb.org/api";
const DEFAULT_TARGET_PATH = "/morax.nekoweb.org";
const DEFAULT_CHUNK_SIZE = 50 * 1024 * 1024; // 50 MiB
const MAX_RATE_LIMIT_WAIT_MS = 120_000;
const USER_AGENT = "morax-blog-deploy/1.0";
const ELEMENTS_CSS_SOURCE = path.resolve(
  import.meta.dirname,
  "..",
  "nekoweb",
  "elements.css",
);

function parseArgs(argv) {
  let dryRun = false;
  let distDir = path.resolve(process.cwd(), "dist");

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--dist") {
      const next = argv[++i];
      if (!next) {
        throw new Error("--dist requires a directory path");
      }
      distDir = path.resolve(process.cwd(), next);
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node scripts/deploy-nekoweb.mjs [--dry-run] [--dist <dir>]\n\n" +
          "Environment variables:\n" +
          "  NEKOWEB_API_KEY      Nekoweb API key (required unless --dry-run)\n" +
          "  NEKOWEB_TARGET_PATH  Target folder on Nekoweb (default: /morax.nekoweb.org)\n" +
          "  NEKOWEB_API_BASE     Override API base URL (default: https://nekoweb.org/api)",
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { dryRun, distDir };
}

function normalizeRemotePath(rawPath) {
  const trimmed = (rawPath ?? "/").trim();
  if (!trimmed || trimmed === "/") return "/";
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeadingSlash.replace(/\/+$/, "");
}

function joinRemotePath(base, segment) {
  const cleanSegment = segment.replace(/^\/+/, "");
  return base === "/" ? `/${cleanSegment}` : `${base}/${cleanSegment}`;
}

function formatMiB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += countFiles(fullPath);
    } else {
      total += 1;
    }
  }
  return total;
}

function readExact(fd, offset, length) {
  const buffer = Buffer.allocUnsafe(length);
  let bytesReadTotal = 0;
  while (bytesReadTotal < length) {
    const n = fs.readSync(
      fd,
      buffer,
      bytesReadTotal,
      length - bytesReadTotal,
      offset + bytesReadTotal,
    );
    if (n === 0) break;
    bytesReadTotal += n;
  }
  return bytesReadTotal === length
    ? buffer
    : buffer.subarray(0, bytesReadTotal);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stageAndZip(distDir, tmpDir) {
  if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
    throw new Error(
      `Build directory not found: ${distDir}. Run 'make build' first.`,
    );
  }
  if (!fs.existsSync(path.join(distDir, "index.html"))) {
    throw new Error(
      `Expected ${path.join(distDir, "index.html")} to exist. Run 'make build' first.`,
    );
  }

  const stageDir = path.join(tmpDir, "stage");
  fs.cpSync(distDir, stageDir, { recursive: true });

  // Strip Cloudflare Pages-specific _headers file from Nekoweb bundle
  const cfHeaders = path.join(stageDir, "_headers");
  if (fs.existsSync(cfHeaders)) {
    fs.rmSync(cfHeaders);
  }

  const old404 = path.join(stageDir, "404.html");
  const new404 = path.join(stageDir, "not_found.html");
  let renamed404 = false;
  if (fs.existsSync(old404)) {
    fs.renameSync(old404, new404);
    renamed404 = true;
  } else if (!fs.existsSync(new404)) {
    console.warn("Warning: neither 404.html nor not_found.html found in dist/");
  }

  let stagedElementsCss = false;
  if (fs.existsSync(ELEMENTS_CSS_SOURCE)) {
    fs.copyFileSync(ELEMENTS_CSS_SOURCE, path.join(stageDir, "elements.css"));
    stagedElementsCss = true;
  }

  const topLevelEntries = fs.readdirSync(stageDir);
  if (topLevelEntries.length === 0) {
    throw new Error(`Staged directory is empty: ${stageDir}`);
  }

  const zipPath = path.join(tmpDir, "site.zip");
  const zipResult = spawnSync(
    "zip",
    ["-r", "-q", zipPath, "--", ...topLevelEntries],
    {
      cwd: stageDir,
      encoding: "utf8",
    },
  );

  if (zipResult.error) {
    if (zipResult.error.code === "ENOENT") {
      throw new Error("'zip' command not found in PATH. Please install zip.");
    }
    throw zipResult.error;
  }
  if (zipResult.status !== 0) {
    const details = (zipResult.stderr || zipResult.stdout || "").trim();
    throw new Error(
      `zip failed with exit code ${zipResult.status}${details ? `: ${details}` : ""}`,
    );
  }

  const fileCount = countFiles(stageDir);
  const zipSize = fs.statSync(zipPath).size;

  return { zipPath, fileCount, zipSize, renamed404, stagedElementsCss };
}

function createApiClient(apiBase, apiKey) {
  const base = apiBase.replace(/\/+$/, "");

  return async function apiRequest(endpoint, init = {}) {
    const url = `${base}${endpoint}`;
    const headers = {
      Authorization: apiKey,
      "User-Agent": USER_AGENT,
      ...(init.headers ?? {}),
    };

    const res = await fetch(url, { ...init, headers });
    const text = await res.text();

    if (!res.ok) {
      const snippet = text.trim().slice(0, 400);
      throw new Error(
        `Nekoweb API ${init.method ?? "GET"} ${endpoint} failed (${res.status} ${res.statusText})` +
          (snippet ? `: ${snippet}` : ""),
      );
    }

    return text;
  };
}

async function waitForRateLimits(apiRequest) {
  const raw = await apiRequest("/files/limits", { method: "GET" });
  let limits;
  try {
    limits = JSON.parse(raw);
  } catch {
    throw new Error(
      `Unexpected non-JSON response from /files/limits: ${raw.slice(0, 200)}`,
    );
  }

  for (const bucket of ["big_uploads", "zip"]) {
    const info = limits?.[bucket];
    if (!info || typeof info.remaining !== "number" || info.remaining > 0)
      continue;

    const resetMs = typeof info.reset === "number" ? info.reset : -1;
    const waitMs = resetMs > 0 ? resetMs - Date.now() + 1000 : 0;

    if (waitMs > MAX_RATE_LIMIT_WAIT_MS) {
      const resetAt = new Date(resetMs).toISOString();
      throw new Error(
        `Nekoweb '${bucket}' rate limit exhausted (resets at ${resetAt}). Aborting before modifying remote files.`,
      );
    }
    if (waitMs > 0) {
      const seconds = Math.ceil(waitMs / 1000);
      console.log(
        `Nekoweb '${bucket}' rate limit reached; waiting ${seconds}s until reset...`,
      );
      await sleep(waitMs);
    }
  }
}

async function uploadBigZip(apiRequest, zipPath, zipSize, chunkSize) {
  const createRaw = await apiRequest("/files/big/create", { method: "GET" });
  let created;
  try {
    created = JSON.parse(createRaw);
  } catch {
    throw new Error(
      `Unexpected non-JSON response from /files/big/create: ${createRaw.slice(0, 200)}`,
    );
  }

  const bigId =
    created?.id !== undefined && created?.id !== null ? String(created.id) : "";
  if (!bigId) {
    throw new Error(
      `Nekoweb /files/big/create did not return an upload id: ${createRaw}`,
    );
  }

  const totalChunks = Math.max(1, Math.ceil(zipSize / chunkSize));
  const fd = fs.openSync(zipPath, "r");
  try {
    for (let i = 0; i < totalChunks; i++) {
      const offset = i * chunkSize;
      const length = Math.min(chunkSize, zipSize - offset);
      const chunk = readExact(fd, offset, length);

      const form = new FormData();
      form.append("id", bigId);
      form.append(
        "file",
        new Blob([chunk], { type: "application/zip" }),
        "site.zip",
      );

      await apiRequest("/files/big/append", {
        method: "POST",
        body: form,
      });

      console.log(
        `Uploaded chunk ${i + 1}/${totalChunks} (${formatMiB(chunk.length)})`,
      );
    }
  } finally {
    fs.closeSync(fd);
  }

  return bigId;
}

async function clearStaleAstroDir(apiRequest, targetPath) {
  const listRaw = await apiRequest(
    `/files/readfolder?pathname=${encodeURIComponent(targetPath)}`,
    { method: "GET" },
  );

  let entries;
  try {
    entries = JSON.parse(listRaw);
  } catch {
    throw new Error(
      `Unexpected non-JSON response from /files/readfolder: ${listRaw.slice(0, 200)}`,
    );
  }

  if (!Array.isArray(entries)) {
    throw new Error(
      `Expected array from /files/readfolder, got: ${listRaw.slice(0, 200)}`,
    );
  }

  const hasAstroDir = entries.some(
    (entry) => entry?.name === "_astro" && entry?.dir === true,
  );
  if (!hasAstroDir) {
    console.log("No existing _astro directory on Nekoweb; skipping cleanup.");
    return;
  }

  const astroPath = joinRemotePath(targetPath, "_astro");
  console.log(`Clearing stale ${astroPath} on Nekoweb...`);
  await apiRequest("/files/delete", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ pathname: astroPath }),
  });
}

async function importBigZip(apiRequest, bigId, targetPath) {
  console.log(`Importing archive to ${targetPath} on Nekoweb...`);
  await apiRequest(`/files/import/${encodeURIComponent(bigId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ path: targetPath }),
  });
}

async function main() {
  const { dryRun, distDir } = parseArgs(process.argv.slice(2));
  const apiKey = (process.env.NEKOWEB_API_KEY ?? "").trim();
  const apiBase = (process.env.NEKOWEB_API_BASE ?? DEFAULT_API_BASE).trim();
  const targetPath = normalizeRemotePath(
    process.env.NEKOWEB_TARGET_PATH ?? DEFAULT_TARGET_PATH,
  );
  const chunkSizeEnv = Number(process.env.NEKOWEB_CHUNK_SIZE);
  const chunkSize =
    Number.isFinite(chunkSizeEnv) && chunkSizeEnv > 0
      ? chunkSizeEnv
      : DEFAULT_CHUNK_SIZE;

  if (!dryRun && !apiKey) {
    console.error(
      "Error: NEKOWEB_API_KEY environment variable is required.\n" +
        "Export NEKOWEB_API_KEY and rerun 'make deploy-nekoweb'.",
    );
    process.exit(1);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "morax-nekoweb-"));
  try {
    const { zipPath, fileCount, zipSize, renamed404, stagedElementsCss } =
      stageAndZip(distDir, tmpDir);
    const notes = [
      renamed404 ? "404.html -> not_found.html" : "",
      stagedElementsCss ? "staged elements.css" : "",
    ].filter(Boolean);
    console.log(
      `Staged ${fileCount} files (${formatMiB(zipSize)} zip` +
        (notes.length ? `, ${notes.join(", ")}` : "") +
        ")",
    );

    if (dryRun) {
      console.log(
        `[dry-run] Would check rate limits, upload zip to ${apiBase}, clear ` +
          `${joinRemotePath(targetPath, "_astro")} if present, and import to ${targetPath}.`,
      );
      return;
    }

    const apiRequest = createApiClient(apiBase, apiKey);
    await waitForRateLimits(apiRequest);
    const bigId = await uploadBigZip(apiRequest, zipPath, zipSize, chunkSize);
    await clearStaleAstroDir(apiRequest, targetPath);
    await importBigZip(apiRequest, bigId, targetPath);

    console.log("Deployed to morax.nekoweb.org successfully.");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(
    `Nekoweb deploy failed: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
});

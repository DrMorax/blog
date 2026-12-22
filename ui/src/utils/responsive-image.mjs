import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transform as transformCss } from "lightningcss";
import sharp from "sharp";

const PUBLIC_DIR = path.resolve("public");
const CACHE_DIR = path.resolve(".astro", "img-cache");
const URL_PREFIX = "/_astro/img";

const generatedFiles = new Set();
const pendingWrites = new Map();

function sanitizeKey(publicUrl) {
  return publicUrl
    .replace(/^\/+/, "")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

async function ensureVariant(filePath, outFile, width, format) {
  generatedFiles.add(outFile);
  const cachePath = path.join(CACHE_DIR, outFile);
  if (fs.existsSync(cachePath)) return;

  if (pendingWrites.has(cachePath)) {
    await pendingWrites.get(cachePath);
    return;
  }

  const job = (async () => {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    let pipeline = sharp(filePath).rotate().resize({
      width,
      withoutEnlargement: true,
    });
    if (format === "avif") {
      pipeline = pipeline.avif({ quality: 52, effort: 4 });
    } else if (format === "webp") {
      pipeline = pipeline.webp({ quality: 78, effort: 5 });
    }
    const tmpPath = `${cachePath}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
    await pipeline.toFile(tmpPath);
    fs.renameSync(tmpPath, cachePath);
  })();

  pendingWrites.set(cachePath, job);
  try {
    await job;
  } finally {
    pendingWrites.delete(cachePath);
  }
}

export async function getResponsiveImage(
  publicUrl,
  { widths = [420, 680, 960] } = {},
) {
  if (typeof publicUrl !== "string" || !publicUrl.startsWith("/")) {
    return null;
  }

  const relPath = decodeURIComponent(publicUrl.split("?")[0]).replace(
    /^\/+/,
    "",
  );
  const filePath = path.resolve(PUBLIC_DIR, relPath);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
    return null;
  }

  const stat = fs.statSync(filePath);
  if (!stat.isFile()) return null;

  const meta = await sharp(filePath).metadata();
  if (!meta.width || !meta.height) return null;

  const hash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(filePath))
    .update("v1")
    .digest("hex")
    .slice(0, 10);

  const key = sanitizeKey(relPath);
  const uniqueWidths = Array.from(
    new Set(
      widths
        .map((w) => Math.min(w, meta.width))
        .filter((w) => Number.isFinite(w) && w > 0),
    ),
  ).sort((a, b) => a - b);

  if (!uniqueWidths.length) uniqueWidths.push(meta.width);

  const avifEntries = [];
  const webpEntries = [];

  await Promise.all(
    uniqueWidths.flatMap((w) => {
      const avifName = `${key}-${w}w.${hash}.avif`;
      const webpName = `${key}-${w}w.${hash}.webp`;
      avifEntries.push({ w, url: `${URL_PREFIX}/${avifName}` });
      webpEntries.push({ w, url: `${URL_PREFIX}/${webpName}` });
      return [
        ensureVariant(filePath, avifName, w, "avif"),
        ensureVariant(filePath, webpName, w, "webp"),
      ];
    }),
  );

  avifEntries.sort((a, b) => a.w - b.w);
  webpEntries.sort((a, b) => a.w - b.w);

  return {
    src: publicUrl,
    width: meta.width,
    height: meta.height,
    avifSrcSet: avifEntries.map((e) => `${e.url} ${e.w}w`).join(", "),
    webpSrcSet: webpEntries.map((e) => `${e.url} ${e.w}w`).join(", "),
    fallbackSrc: webpEntries[Math.min(1, webpEntries.length - 1)].url,
  };
}

function processBuiltHtml(dir, out = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      processBuiltHtml(fullPath, out);
    } else if (entry.name.endsWith(".html")) {
      const html = fs.readFileSync(fullPath, "utf8");
      for (const match of html.matchAll(
        /\/_astro\/img\/([a-zA-Z0-9._-]+\.(?:avif|webp))/g,
      )) {
        out.add(match[1]);
      }

      // Minify unminified <style is:inline> blocks carried inside Barba containers
      let changed = false;
      const minified = html.replace(
        /<style([^>]*)>([\s\S]*?)<\/style>/gi,
        (full, attrs, css) => {
          if (!css || (!css.includes("\n") && !css.includes("/*"))) {
            return full;
          }
          try {
            const res = transformCss({
              filename: fullPath,
              code: Buffer.from(css),
              minify: true,
            });
            const nextCss = res.code.toString();
            if (nextCss.length < css.length) {
              changed = true;
              return `<style${attrs}>${nextCss}</style>`;
            }
          } catch {
            // Keep original CSS if lightningcss encounters non-standard syntax.
          }
          return full;
        },
      );
      if (changed) {
        fs.writeFileSync(fullPath, minified, "utf8");
      }
    }
  }
  return out;
}

export function publicImagesIntegration() {
  return {
    name: "morax-public-images",
    hooks: {
      "astro:config:setup"({ updateConfig }) {
        updateConfig({
          vite: {
            plugins: [
              {
                name: "morax-public-images-dev",
                configureServer(server) {
                  server.middlewares.use((req, res, next) => {
                    const reqUrl = (req.url || "").split("?")[0];
                    if (!reqUrl.startsWith(`${URL_PREFIX}/`)) {
                      next();
                      return;
                    }
                    const fileName = path.basename(reqUrl);
                    const filePath = path.join(CACHE_DIR, fileName);
                    if (!fs.existsSync(filePath)) {
                      next();
                      return;
                    }
                    const contentType = fileName.endsWith(".avif")
                      ? "image/avif"
                      : fileName.endsWith(".webp")
                        ? "image/webp"
                        : "application/octet-stream";
                    res.setHeader("Content-Type", contentType);
                    res.setHeader(
                      "Cache-Control",
                      "public, max-age=31536000, immutable",
                    );
                    fs.createReadStream(filePath).pipe(res);
                  });
                },
              },
            ],
          },
        });
      },
      "astro:build:done"({ dir }) {
        const distDir = fileURLToPath(dir);
        const referenced = processBuiltHtml(distDir);
        if (!referenced.size) return;
        const outDir = path.join(distDir, "_astro", "img");
        fs.mkdirSync(outDir, { recursive: true });
        for (const fileName of referenced) {
          const srcPath = path.join(CACHE_DIR, fileName);
          if (fs.existsSync(srcPath)) {
            fs.copyFileSync(srcPath, path.join(outDir, fileName));
          }
        }
      },
    },
  };
}

export async function transformHtmlImages(
  html,
  {
    widths = [480, 768, 1200],
    sizes = "(max-width: 50rem) calc(100vw - 2rem), 736px",
  } = {},
) {
  if (typeof html !== "string" || !html.includes("<img")) return html;

  const matches = [...html.matchAll(/<img\b([^>]*?)\/?>/gi)];
  if (!matches.length) return html;

  let imageIndex = 0;
  let result = "";
  let lastIndex = 0;

  for (const match of matches) {
    const [fullTag, rawAttrs] = match;
    const start = match.index ?? 0;
    result += html.slice(lastIndex, start);
    lastIndex = start + fullTag.length;

    const srcMatch = rawAttrs.match(/\bsrc=(["'])([^"']+)\1/i);
    const src = srcMatch?.[2];
    if (!src || !src.startsWith("/") || !/\.(jpe?g|png)$/i.test(src)) {
      result += fullTag;
      continue;
    }

    const info = await getResponsiveImage(src, { widths });
    if (!info) {
      result += fullTag;
      continue;
    }

    const idx = imageIndex++;
    const cleanedAttrs = rawAttrs
      .replace(/\bsrc=(["'])[^"']+\1/i, "")
      .replace(/\b(width|height|loading|decoding|fetchpriority)=(["'])[^"']*\2/gi, "")
      .trim();

    const loading = idx === 0 ? "eager" : "lazy";
    const decoding = "async";
    const priorityAttr = idx === 0 ? ' fetchpriority="high"' : "";
    const extra = cleanedAttrs ? ` ${cleanedAttrs}` : "";

    result +=
      `<picture>` +
      `<source type="image/avif" srcset="${info.avifSrcSet}" sizes="${sizes}">` +
      `<source type="image/webp" srcset="${info.webpSrcSet}" sizes="${sizes}">` +
      `<img${extra} src="${info.fallbackSrc}" data-full-src="${src}" width="${info.width}" height="${info.height}" loading="${loading}" decoding="${decoding}"${priorityAttr}>` +
      `</picture>`;
  }

  result += html.slice(lastIndex);
  return result;
}

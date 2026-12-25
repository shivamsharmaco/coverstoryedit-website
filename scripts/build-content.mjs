#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { Marked } from "marked";
import sharp from "sharp";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const ENTRIES_DIR = path.join(CONTENT_DIR, "entries");
const SITE_FILE = path.join(CONTENT_DIR, "site.md");
const OUT_FILE = path.join(ROOT, "js", "data.js");
const INDEX_HTML = path.join(ROOT, "index.html");
const ASSETS_DIR = path.join(ROOT, "assets");
const MEDIA_OUT_DIR = path.join(ASSETS_DIR, "media");
const OG_CARD_OUT = path.join(ASSETS_DIR, "og-card.png");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function unquote(str) {
  const s = str.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    if (s.startsWith('"')) {
      try {
        return JSON.parse(s);
      } catch {
        return s.slice(1, -1);
      }
    }
    return s.slice(1, -1).replace(/''/g, "'");
  }
  return s;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === "" || s === "null" || s === "~") return "";
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(s) && !(s.length > 1 && s.startsWith("0") && !s.startsWith("0."))) {
    return Number(s);
  }
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((item) => parseScalar(item));
  }
  return unquote(s);
}

function isBlockScalar(rest) {
  return /^[|>][-+]?$/.test(rest);
}

function parseYamlLines(lines, startIdx = 0, baseIndent = 0) {
  let i = startIdx;
  let result = null;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      i++;
      continue;
    }

    const indent = rawLine.search(/\S/);
    if (indent < baseIndent) break;

    if (trimmed.startsWith("- ") || trimmed === "-") {
      if (result === null) result = [];
      if (!Array.isArray(result)) break;

      const afterDash = trimmed.slice(1).trim();
      if (!afterDash) {
        const child = parseYamlLines(lines, i + 1, indent + 2);
        result.push(child.value);
        i = child.nextIdx;
        continue;
      }

      const colonIdx = afterDash.indexOf(":");
      if (colonIdx !== -1 && !afterDash.startsWith('"') && !afterDash.startsWith("'")) {
        const obj = {};
        const key = afterDash.slice(0, colonIdx).trim();
        const rest = afterDash.slice(colonIdx + 1).trim();
        if (isBlockScalar(rest)) {
          const ml = readMultiline(lines, i + 1, indent + 4, rest.startsWith(">"));
          obj[key] = ml.text;
          i = ml.nextIdx;
        } else if (rest === "") {
          const child = parseYamlLines(lines, i + 1, indent + 4);
          obj[key] = child.value ?? "";
          i = child.nextIdx;
        } else {
          obj[key] = parseScalar(rest);
          i++;
        }

        const more = parseYamlLines(lines, i, indent + 2);
        if (more.value && typeof more.value === "object" && !Array.isArray(more.value)) {
          Object.assign(obj, more.value);
        }
        i = more.nextIdx;
        result.push(obj);
        continue;
      }

      result.push(parseScalar(afterDash));
      i++;
      continue;
    }

    if (result === null) result = {};
    if (Array.isArray(result)) break;

    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) {
      i++;
      continue;
    }

    const key = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();

    if (isBlockScalar(rest)) {
      const ml = readMultiline(lines, i + 1, indent + 2, rest.startsWith(">"));
      result[key] = ml.text;
      i = ml.nextIdx;
    } else if (rest === "") {
      let next = i + 1;
      while (next < lines.length && !lines[next].trim()) next++;
      if (next < lines.length && lines[next].search(/\S/) > indent) {
        const child = parseYamlLines(lines, next, lines[next].search(/\S/));
        result[key] = child.value;
        i = child.nextIdx;
      } else {
        result[key] = "";
        i++;
      }
    } else {
      result[key] = parseScalar(rest);
      i++;
    }
  }

  return { value: result ?? {}, nextIdx: i };
}

function readMultiline(lines, startIdx, minIndent, folded) {
  const out = [];
  let i = startIdx;
  let actualIndent = null;
  while (i < lines.length) {
    const raw = lines[i];
    if (!raw.trim()) {
      out.push("");
      i++;
      continue;
    }
    const indent = raw.search(/\S/);
    if (indent < minIndent) break;
    if (actualIndent === null) actualIndent = indent;
    out.push(raw.slice(actualIndent));
    i++;
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  const text = folded ? out.join(" ").replace(/\s+/g, " ").trim() : out.join("\n");
  return { text, nextIdx: i };
}

function parseFrontmatterFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: raw.trim() };
  }
  const yamlLines = match[1].split("\n");
  const { value } = parseYamlLines(yamlLines, 0, 0);
  return { data: value || {}, body: match[2].trim() };
}

const markdown = new Marked({
  renderer: {
    // The entry title is the page's h1, so body headings start at h2.
    heading({ tokens, depth }) {
      const level = Math.min(Math.max(depth, 2), 4);
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
    },
    link({ href, title, tokens }) {
      const external = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noreferrer"' : "";
      const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : "";
      return `<a href="${escapeHtmlAttr(href)}"${titleAttr}${external}>${this.parser.parseInline(tokens)}</a>`;
    }
  }
});

// Returns the body as rendered HTML blocks. Standalone images become figures and
// the first blockquote becomes the pull quote, both of which have their own slots.
function parseMarkdownBody(md) {
  const blocks = [];
  const inlineFigures = [];
  let inlineQuote = "";
  if (!md) return { blocks, inlineFigures, inlineQuote };

  for (const token of markdown.lexer(md)) {
    if (token.type === "space" || token.type === "def") continue;

    if (token.type === "paragraph") {
      const parts = token.tokens.filter((t) => t.type !== "br" && t.raw.trim());
      if (parts.length && parts.every((t) => t.type === "image")) {
        for (const img of parts) {
          inlineFigures.push({ src: normalizeAssetPath(img.href), caption: img.text });
        }
        continue;
      }
    }

    if (token.type === "blockquote" && !inlineQuote) {
      inlineQuote = token.tokens
        .filter((t) => t.tokens)
        .map((t) => markdown.Parser.parseInline(t.tokens, markdown.defaults))
        .join(" ")
        .trim();
      if (inlineQuote) continue;
    }

    const html = markdown.parser([token]).trim();
    if (html) blocks.push(html);
  }

  return { blocks, inlineFigures, inlineQuote };
}

function normalizeAssetPath(val) {
  if (!val || typeof val !== "string") return val;
  const s = val.trim();
  if (s.startsWith("/content/")) return s.slice(1);
  return s;
}

function formatDateDisplay(dateStr, fallbackLogged) {
  if (dateStr) {
    const m = String(dateStr).trim().match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if (m) {
      const year = m[1];
      const monthIdx = Number(m[2]) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        return `${MONTHS[monthIdx]} ${year}`;
      }
    }
  }
  return fallbackLogged || "";
}

function parseSpotifyEmbed(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const s = rawUrl.trim();
  if (!s) return null;
  const match = s.match(/open\.spotify\.com\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/);
  if (!match) return null;
  const kind = match[1];
  const id = match[2];
  return {
    embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
    height: kind === "track" || kind === "episode" ? 152 : 352
  };
}

const optimizedCache = new Map();

async function optimizeImage(assetPath, maxWidth = 1000) {
  if (!assetPath || typeof assetPath !== "string") return assetPath;
  const normalized = normalizeAssetPath(assetPath);
  if (/^https?:\/\//i.test(normalized) || normalized.startsWith("data:")) {
    return normalized;
  }

  const absSrc = path.join(ROOT, normalized);
  if (!fs.existsSync(absSrc)) {
    return normalized;
  }

  const ext = path.extname(absSrc).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp", ".avif", ".tiff", ".gif"].includes(ext)) {
    return normalized;
  }

  const cacheKey = `${normalized}@${maxWidth}`;
  if (optimizedCache.has(cacheKey)) {
    return optimizedCache.get(cacheKey);
  }

  fs.mkdirSync(MEDIA_OUT_DIR, { recursive: true });
  const baseName = path.basename(absSrc, ext).replace(/[^a-zA-Z0-9_-]/g, "-");
  const outName = `${baseName}-${maxWidth}.webp`;
  const absOut = path.join(MEDIA_OUT_DIR, outName);
  const relOut = `assets/media/${outName}`;

  await sharp(absSrc)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(absOut);

  optimizedCache.set(cacheKey, relOut);
  return relOut;
}

// Picks the strongest colour in a picture: the homepage takes on this colour while the picture is in focus.
async function pickColor(assetPath) {
  const abs = path.join(ROOT, normalizeAssetPath(assetPath || "") || "");
  if (!assetPath || !fs.existsSync(abs)) return "#d8d8d4";
  const { data } = await sharp(abs).resize(56, 56, { fit: "cover" }).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0, l: 0 }));
  let total = 0;
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    if (chroma < 0.08) continue;
    const l = (max + min) / 2;
    const s = chroma / (1 - Math.abs(2 * l - 1));
    const h = 60 * (max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4);
    const w = chroma * chroma;
    const bin = bins[Math.floor(h / 15) % 24];
    bin.w += w; bin.h += h * w; bin.s += s * w; bin.l += l * w;
    total += w;
  }
  if (total < 25) return "#d8d8d4";
  const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const h = top.h / top.w;
  const s = Math.min(0.82, Math.max(0.5, (top.s / top.w) * 1.1));
  const l = Math.min(0.6, Math.max(0.36, top.l / top.w));
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * v).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// Black or white text for the navigation, depending on how bright the top of the cover picture is.
async function pickTopInk(assetPath) {
  const abs = path.join(ROOT, normalizeAssetPath(assetPath));
  if (!fs.existsSync(abs)) return "#ffffff";
  const { width, height } = await sharp(abs).metadata();
  const strip = await sharp(abs).extract({ left: 0, top: 0, width, height: Math.max(1, Math.round(height * 0.12)) }).removeAlpha().toBuffer();
  const { channels } = await sharp(strip).stats();
  return 0.2126 * channels[0].mean + 0.7152 * channels[1].mean + 0.0722 * channels[2].mean > 165 ? "#000000" : "#ffffff";
}

async function generateOgCard(editionLabel) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const safeEdition = String(editionLabel || "Edition 2027")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#000000"/>
  <line x1="80" y1="92" x2="1120" y2="92" stroke="#222222" stroke-width="1"/>
  <text x="80" y="72" fill="#888888" font-family="DejaVu Sans Mono, monospace" font-size="18" letter-spacing="3">COVERSTORYEDIT.COM</text>
  <text x="1120" y="72" text-anchor="end" fill="#888888" font-family="DejaVu Sans Mono, monospace" font-size="18" letter-spacing="2">${safeEdition.toUpperCase()}</text>
  <text x="600" y="346" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="122" letter-spacing="10">COVER STORY</text>
  <line x1="80" y1="538" x2="1120" y2="538" stroke="#222222" stroke-width="1"/>
  <text x="80" y="576" fill="#666666" font-family="DejaVu Sans Mono, monospace" font-size="16" letter-spacing="2">FILMS · MUSIC · READING · ODDITIES</text>
</svg>`;

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(OG_CARD_OUT);
}

function escapeHtmlAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function syncIndexHtmlMeta(descriptor) {
  if (!fs.existsSync(INDEX_HTML)) return;
  let html = fs.readFileSync(INDEX_HTML, "utf8");
  const desc = escapeHtmlAttr(descriptor || "COVER STORY · Living archive.");

  html = html.replace(
    /(<meta\s+name="description"\s+content=")[^"]*(")/i,
    `$1${desc}$2`
  );
  html = html.replace(
    /(<meta\s+property="og:description"\s+content=")[^"]*(")/i,
    `$1${desc}$2`
  );
  html = html.replace(
    /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i,
    `$1${desc}$2`
  );

  fs.writeFileSync(INDEX_HTML, html, "utf8");
}

async function main() {
  if (!fs.existsSync(SITE_FILE)) {
    throw new Error(`Missing ${SITE_FILE}`);
  }

  const parsedSite = parseFrontmatterFile(SITE_FILE);
  const site = parsedSite.data;
  const aboutBody = parseMarkdownBody(parsedSite.body).blocks;

  // Optimize site images
  if (site.currently) {
    for (const key of ["watching", "reading"]) {
      if (site.currently[key]?.image) site.currently[key].color = await pickColor(site.currently[key].image);
    }
    if (site.currently.watching?.image) {
      site.currently.watching.image = await optimizeImage(site.currently.watching.image, 800);
    }
    if (site.currently.reading?.image) {
      site.currently.reading.image = await optimizeImage(site.currently.reading.image, 800);
    }
    if (site.currently.listening?.progress !== undefined) {
      site.currently.listening.progress = Number(site.currently.listening.progress) || 0;
    }
  }
  if (site.menuPreviews) {
    for (const k of Object.keys(site.menuPreviews)) {
      site.menuPreviews[k] = await optimizeImage(site.menuPreviews[k], 720);
    }
  }

  const entryFiles = fs.existsSync(ENTRIES_DIR)
    ? fs
        .readdirSync(ENTRIES_DIR)
        .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
        .sort()
    : [];

  const parsedEntries = [];
  for (const file of entryFiles) {
    const fullPath = path.join(ENTRIES_DIR, file);
    const { data, body } = parseFrontmatterFile(fullPath);
    const { blocks, inlineFigures, inlineQuote } = parseMarkdownBody(body);

    const slug = (data.slug && String(data.slug).trim()) || file.replace(/\.md$/, "");
    const rawCover = normalizeAssetPath(data.cover || "");
    // A close-up needs more pixels than the whole cover does
    const crop = String(data.orbitCrop || "").match(/[\d.]+/g)?.map((n) => Number(n) / 100);
    const orbitCrop = crop?.length === 3 && crop[2] > 0 && crop[2] <= 1 ? crop : null;
    const cover = await optimizeImage(rawCover, orbitCrop ? 1600 : 1000);
    const orbitCover = await optimizeImage(normalizeAssetPath(data.orbitCover || rawCover), 640);
    const dateStr = data.date ? String(data.date).trim() : "";

    const entry = {
      id: data.id ? String(data.id) : "",
      slug,
      title: data.title || data.shortTitle || slug,
      shortTitle: data.shortTitle || data.title || slug,
      subtitle: data.subtitle || "",
      category: data.category || "Oddities",
      creator: data.creator || "",
      year: data.year !== undefined && data.year !== "" ? String(data.year) : "",
      date: dateStr,
      logged: formatDateDisplay(dateStr, data.logged),
      cover,
      orbitCover
    };

    if (orbitCrop) entry.orbitCrop = orbitCrop;

    if (data.heroImage) {
      entry.heroImage = await optimizeImage(data.heroImage, 2200);
      entry.heroInk = await pickTopInk(data.heroImage);
      if (data.heroFocus) entry.heroFocus = String(data.heroFocus);
      if (data.heroCutout) entry.heroCutout = await optimizeImage(data.heroCutout, 2200);
    }
    entry.color = /^#[0-9a-f]{6}$/i.test(data.color || "") ? data.color : await pickColor(rawCover);

    if (data.storyUrl) {
      entry.storyUrl = String(data.storyUrl).trim();
    }

    const spotify = parseSpotifyEmbed(data.spotifyUrl);
    if (spotify) {
      entry.spotifyEmbed = spotify;
    }

    const rawFigures = Array.isArray(data.figures) && data.figures.length ? data.figures : inlineFigures;
    if (rawFigures.length) {
      entry.figures = [];
      for (const fig of rawFigures) {
        entry.figures.push({
          src: await optimizeImage(fig.src || "", 1200),
          caption: fig.caption || ""
        });
      }
    }

    entry.body = blocks;

    const quote = data.quote || inlineQuote;
    if (quote) {
      entry.quote = quote;
    }

    if (Array.isArray(data.links) && data.links.length) {
      entry.links = data.links
        .filter((l) => l && (l.label || l.href))
        .map((l) => ({ label: l.label || "Link ↗", href: l.href || "#" }));
    }

    parsedEntries.push({
      dateSort: dateStr || "",
      order: data.order !== undefined ? Number(data.order) : 9999,
      entry
    });
  }

  // Newest date first; fallback to manual order / slug
  parsedEntries.sort((a, b) => {
    if (a.dateSort && b.dateSort && a.dateSort !== b.dateSort) {
      return b.dateSort.localeCompare(a.dateSort);
    }
    if (a.dateSort && !b.dateSort) return -1;
    if (!a.dateSort && b.dateSort) return 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.entry.slug.localeCompare(b.entry.slug);
  });

  const entries = parsedEntries.map((item, idx) => {
    item.entry.id = String(idx + 1).padStart(2, "0");
    return item.entry;
  });

  const output = {
    editionLabel: site.editionLabel || "Edition 2027",
    descriptor: site.descriptor || "",
    coverStorySlug: site.coverStorySlug || (entries[0] ? entries[0].slug : ""),
    about: {
      title: site.aboutTitle || "Cover Story Edit",
      body: aboutBody
    },
    currently: site.currently || {},
    menuPreviews: site.menuPreviews || {},
    entries
  };

  const banner = [
    "/* ==========================================================================",
    "   COVER STORY EDIT - Generated Content Data Store",
    "   Built from content/site.md and content/entries/*.md via `npm run build`.",
    "   ========================================================================== */",
    ""
  ].join("\n");

  fs.writeFileSync(
    OUT_FILE,
    `${banner}window.COVER_STORY_DATA = ${JSON.stringify(output, null, 2)};\n`,
    "utf8"
  );

  await generateOgCard(output.editionLabel);
  syncIndexHtmlMeta(output.descriptor);

  console.log(`Built js/data.js (${entries.length} entries), ${optimizedCache.size} WebP assets, and assets/og-card.png.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

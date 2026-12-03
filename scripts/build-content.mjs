#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const ENTRIES_DIR = path.join(CONTENT_DIR, "entries");
const SITE_FILE = path.join(CONTENT_DIR, "site.md");
const OUT_FILE = path.join(ROOT, "js", "data.js");

/**
 * Minimal, solid YAML frontmatter parser (handles objects, lists of objects,
 * quoted strings, numbers, booleans, and folded/literal multiline strings).
 */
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
        if (rest === "|" || rest === ">") {
          const ml = readMultiline(lines, i + 1, indent + 4, rest === ">");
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

        // Read remaining keys belonging to this list item object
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

    if (rest === "|" || rest === ">") {
      const ml = readMultiline(lines, i + 1, indent + 2, rest === ">");
      result[key] = ml.text;
      i = ml.nextIdx;
    } else if (rest === "") {
      // Peek next non-empty line to see if nested object/list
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

function parseMarkdownBody(md) {
  if (!md) return { paragraphs: [], inlineFigures: [], inlineQuote: "" };
  const blocks = md.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const paragraphs = [];
  const inlineFigures = [];
  let inlineQuote = "";

  for (const block of blocks) {
    const imgMatch = block.match(/^!\[(.*?)\]\((.+?)\)$/);
    if (imgMatch) {
      inlineFigures.push({
        src: normalizeAssetPath(imgMatch[2].trim()),
        caption: imgMatch[1].trim()
      });
      continue;
    }
    if (block.startsWith(">")) {
      const q = block
        .split("\n")
        .map((l) => l.replace(/^>\s?/, ""))
        .join(" ")
        .trim();
      if (!inlineQuote) {
        inlineQuote = q;
        continue;
      }
    }
    paragraphs.push(block.replace(/\n+/g, " ").trim());
  }

  return { paragraphs, inlineFigures, inlineQuote };
}

function normalizeAssetPath(val) {
  if (!val || typeof val !== "string") return val;
  const s = val.trim();
  if (s.startsWith("/content/")) return s.slice(1);
  return s;
}

function main() {
  if (!fs.existsSync(SITE_FILE)) {
    throw new Error(`Missing ${SITE_FILE}`);
  }

  const site = parseFrontmatterFile(SITE_FILE).data;

  // Normalize site image paths
  if (site.currently) {
    if (site.currently.watching?.image) {
      site.currently.watching.image = normalizeAssetPath(site.currently.watching.image);
    }
    if (site.currently.reading?.image) {
      site.currently.reading.image = normalizeAssetPath(site.currently.reading.image);
    }
    if (site.currently.listening?.progress !== undefined) {
      site.currently.listening.progress = Number(site.currently.listening.progress) || 0;
    }
  }
  if (site.menuPreviews) {
    for (const k of Object.keys(site.menuPreviews)) {
      site.menuPreviews[k] = normalizeAssetPath(site.menuPreviews[k]);
    }
  }

  const entryFiles = fs.existsSync(ENTRIES_DIR)
    ? fs
        .readdirSync(ENTRIES_DIR)
        .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
        .sort()
    : [];

  const parsedEntries = entryFiles.map((file) => {
    const fullPath = path.join(ENTRIES_DIR, file);
    const { data, body } = parseFrontmatterFile(fullPath);
    const { paragraphs, inlineFigures, inlineQuote } = parseMarkdownBody(body);

    const slug = (data.slug && String(data.slug).trim()) || file.replace(/\.md$/, "");
    const cover = normalizeAssetPath(data.cover || "");
    const orbitCover = normalizeAssetPath(data.orbitCover || cover);

    const entry = {
      id: data.id ? String(data.id) : "",
      slug,
      title: data.title || data.shortTitle || slug,
      shortTitle: data.shortTitle || data.title || slug,
      subtitle: data.subtitle || "",
      category: data.category || "Oddities",
      creator: data.creator || "",
      year: data.year !== undefined && data.year !== "" ? String(data.year) : "",
      logged: data.logged || "",
      cover,
      orbitCover
    };

    if (data.heroImage) {
      entry.heroImage = normalizeAssetPath(data.heroImage);
    }

    const rawFigures = Array.isArray(data.figures) && data.figures.length ? data.figures : inlineFigures;
    if (rawFigures.length) {
      entry.figures = rawFigures.map((fig) => ({
        src: normalizeAssetPath(fig.src || ""),
        caption: fig.caption || ""
      }));
    }

    entry.body = paragraphs;

    const quote = data.quote || inlineQuote;
    if (quote) {
      entry.quote = quote;
    }

    if (Array.isArray(data.links) && data.links.length) {
      entry.links = data.links
        .filter((l) => l && (l.label || l.href))
        .map((l) => ({ label: l.label || "Link ↗", href: l.href || "#" }));
    }

    return {
      order: data.order !== undefined ? Number(data.order) : 9999,
      entry
    };
  });

  parsedEntries.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    if (a.entry.id && b.entry.id) return a.entry.id.localeCompare(b.entry.id);
    return a.entry.slug.localeCompare(b.entry.slug);
  });

  const entries = parsedEntries.map((item, idx) => {
    if (!item.entry.id) {
      item.entry.id = String(idx + 1).padStart(2, "0");
    }
    return item.entry;
  });

  const output = {
    editionLabel: site.editionLabel || "Edition 2027",
    descriptor: site.descriptor || "",
    coverStorySlug: site.coverStorySlug || (entries[0] ? entries[0].slug : ""),
    currently: site.currently || {},
    menuPreviews: site.menuPreviews || {},
    entries
  };

  const banner = [
    "/* ==========================================================================",
    "   COVER STORY EDIT — Generated Content Data Store",
    "   Built from content/site.md and content/entries/*.md via `npm run build`.",
    "   ========================================================================== */",
    ""
  ].join("\n");

  fs.writeFileSync(
    OUT_FILE,
    `${banner}window.COVER_STORY_DATA = ${JSON.stringify(output, null, 2)};\n`,
    "utf8"
  );

  console.log(`Built js/data.js with ${entries.length} entries.`);
}

main();

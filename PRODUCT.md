# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The creator (keeping a personal running record of films, music, reading, and oddities) and curious strangers who wander onto the site looking for specific cultural finds without social-feed noise.

## Product Purpose

Cover Story Edit (`coverstoryedit.com`) is a solo, un-bylined living archive and personal cultural publication starting in Edition 2027. Success means a zero-friction place to log whatever was watched, heard, read, or stumbled into (at any length, on no fixed schedule) while giving visitors a calm, focused reading and browsing experience.

## Positioning

Unlike platform-siloed trackers (Letterboxd, Goodreads, Spotify) or anonymous persona blogs, Cover Story Edit keeps films, music, reading, and random rabbit holes together on an owned domain without ratings, scores, algorithms, or a public byline.

## Operating Context

- Zero local files on the creator's computer: all writing, metadata updates, and image uploads happen in the browser via Pages CMS (`.pages.yml`) against GitHub (`content/site.md` and `content/entries/*.md`).
- Vercel runs `npm run build` (`scripts/build-content.mjs`) on every save to compile `js/data.js`, sort entries newest-first by `date`, optimize images to WebP in `assets/media/`, generate `assets/og-card.png`, and sync metadata into `index.html`.
- Active development lives on `feat/site-ui`; `main` stays on a Coming Soon page until real 2027 content is ready.

## Capabilities and Constraints

- Static web codebase (`index.html`, `css/styles.css`, `js/app.js`, `js/data.js`) with four fixed categories (`Films`, `Music`, `Reading`, `Oddities`), full-screen magazine covers on the homepage (`coverStorySlug` first, then other entries with a story page; scrolling slides the next one over), a black page with one accent colour that follows whatever is in focus (`color`, or taken from the image at build), spatial Currently section with movable cards (`Watching`, `Reading`, `Listening`, expandable `Note`), scroll-driven Orbit → Grid archive with an expandable search, Entry Reader (with optional dark-mode Spotify embed), Full-Screen Menu overlay, and CMS-editable About view.
- Currently → Listening play button remains a purely decorative toggle for now; no Draft toggle in Pages CMS (saving publishes straight to the branch).
- Undecided / pending human copy before launch: final Hero Descriptor and personal About page copy (explicitly authored by the creator, not AI).

## Brand Commitments

- Conversational, natural sentence-case voice written directly by the creator, never AI-generated essay prose.
- No public author name or personal email links on the site.
- No hover effects on the landing hero cover image; only the `Read entry →` link reacts.

## Evidence on Hand

- Live `feat/site-ui` codebase (`index.html`, `css/styles.css`, `js/app.js`, `scripts/build-content.mjs`, `.pages.yml`), Pages CMS integration, and `assets/og-card.png`.
- All 20 current entries in `content/entries/*.md` and `content/site.md` (with localized placeholder media in `content/images/`) are temporary placeholders until replaced by ~6–8 real 2027 entries prior to launching `main`.

## Product Principles

- Keep publishing frictionless: a two-sentence note with a single frame is as valid as a longer piece.
- Let each medium speak natively across four focused buckets (`Films`, `Music`, `Reading`, `Oddities`).
- Preserve the creator's own voice across all public copy; keep tooling invisible to visitors.
- Protect `main` in Coming Soon mode until real 2027 content, About copy, and Hero Descriptor are in place.

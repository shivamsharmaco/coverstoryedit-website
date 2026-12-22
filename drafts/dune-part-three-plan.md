# Content Plan: Dune: Part Three

**Category:** `Films`  
**Placement:** Candidate for `Films` archive entry and/or Hero Cover Story (`coverStorySlug` in `content/site.md`)  
**Voice:** Creator's own natural, sentence-case voice (planning notes only — no AI-generated essay prose).

---

## Part 1: Story & Character Arc *(saved for later)*

- **Core thread:** The trap of knowing (or fearing) what's coming — prophecy/foresight → loss of agency → the person left standing at the end.
- **Paul Atreides:** From hesitant kid surviving/protecting his family in *Part One* to who he becomes by the end of *Part Three*.
- **Comparisons:**
  - **Anakin Skywalker (*Star Wars*):** Emotional/desperate fall driven by fear and visions of the future; contrast with Paul's colder, heavier political/destiny trap.
  - **Eren Yeager (*Attack on Titan*):** The "slave to the future" feeling once you can see the end of the tunnel — how much choice is actually left?
  - **Others (TBD):** Optional brief nod to similar arcs if it adds flavor.
- **Suggested beats:**
  1. Opening: Paul then vs. Paul at the end (anchor with one specific *Part Three* moment).
  2. The Anakin comparison (overlap + key difference).
  3. The Eren comparison (agency + sympathy).
  4. Takeaway: why this archetype hits so hard.
- **Open questions to answer later:**
  - Full spoilers or light spoilers?
  - Victim of the future, or someone who still chose it?
  - Any other character comparisons?
  - Target length (tighter vs. 3–4 minute read)?

### Title directions (to riff on)
- `Paul Atreides and the trap of seeing what comes next.`
- `Dune: Part Three and how heroes become monsters.`
- `From Paul to Anakin to Eren.`
- `Dune: Part Three: losing Paul Atreides.`

---

## Part 2: Technical & Craft *(focusing here now)*

### Per-Story Identity & Architecture
- **Approach:** Total freedom — full bespoke design system / micro-page for each feature story (no forced reuse of Cover Story Edit's main `#000000` reader design system).
- **Proposed repo pattern:** `stories/<slug>/index.html` (with its own scoped CSS, JS, fonts, and assets), linked from the entry metadata in `content/entries/*.md` so the main archive/orbit/hero still works cleanly. Minimal back-link to Cover Story Edit styled to fit the story.
- **Locked Visual Direction:** **Vermilion Arrakis Zine** — full-bleed scorching vermilion-orange (`#D64609`) with heavy 70mm/risograph grain, ultra-bold condensed pitch-black display type, sharp-edged + slightly tilted overlapping collage cutouts (Arrakis orange mixed with stark B&W infrared Giedi Prime). Zero dark-mode corporate chrome, zero rounded corners, zero cards, un-bylined.
- **Planned Scroll Spreads:**
  1. **Opening (Vermilion):** Eclipse slice + B&W crowd + tall 70mm canyon slit + tilted leaping dune silhouettes + giant black `DUNE / PART THREE` type.
  2. **Who He Became (Vermilion + B&W Strip):** Vertical halftone triptych of Paul (`2021 → 2024 → 2026`), black-bar stamped labels (`ANAKIN SKYWALKER`, `EREN YEAGER`), single piercing spice-blue (`#2D8CFF`) slash behind Paul's eyes.
  3. **The Emperor (Color Whiplash → Saffron-Gold `#E69F19`):** Hard cut to blazing gold field, emerald-jade throne dominating the spread, raw B&W portrait fragments pinned around edges.
  4. **70mm IMAX & Hans Zimmer (60/40 Split):** Left vermilion with full-height `1.43:1` canyon frame breaking the margin; right raw B&W halftone styled like a back-cover vinyl tracklist (no sleek audio player widget).
  5. **Back Cover / Return (Bone-Cream Paper):** Single quiet silhouette + chunky stamped `← BACK TO COVER STORY EDIT` link.

### Hans Zimmer's Score (& Sound Design)
- *Cue / motif notes:* (TBD)
- *Moments where silence or bass hit hardest:* (TBD)
- *Evolution from Part One & Part Two:* (TBD)
- *Optional extra:* Embedded score player styled to match the story's design system.

### 70mm IMAX Experience
- *Scale, framing, and aspect-ratio moments:* (TBD)
- *Film grain / texture / projection feel:* (TBD)
- *Physical sound / theater immersion:* (TBD)
- *What wouldn't translate the same on a smaller screen:* (TBD)

---

## Part 3: Cover Story Edit CMS Checklist
- [ ] `slug`
- [ ] `shortTitle`
- [ ] `title` (sentence-case)
- [ ] `subtitle`
- [ ] `category`: `Films`
- [ ] `creator`: `Denis Villeneuve`
- [ ] `year`: `2026`
- [ ] `date`
- [ ] `cover` / `orbitCover` / `heroImage` (stills/figures)
- [ ] `quote` (optional pull-quote)
- [ ] `links` / Spotify embed (optional)

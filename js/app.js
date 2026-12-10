/* ==========================================================================
   COVER STORY EDIT — Phase 2 Motion & UI Controller
   - Continuous calm Orbit revolution + smooth hover deceleration
   - Scroll-driven Expanding Orbit Ring Portal -> Mixed-Ratio Archive Grid
   - Subtle Currently / (NOW) depth parallax (desktop)
   - Staggered IntersectionObserver reveals, 1px scroll progress, view transitions
   ========================================================================== */

(function () {
  "use strict";

  var DATA = window.COVER_STORY_DATA;
  if (!DATA) return;

  var CATEGORIES = ["All", "Films", "Music", "Reading", "Oddities"];
  var REDUCED_MOTION =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    category: "All",
    activeOrbitSlug: null,
    activeView: "home", // "home" | "entry" | "about"
    activeEntrySlug: null
  };

  // DOM References
  var mainHeroWrap = document.getElementById("main-stream");
  var mainSections = document.getElementById("main-sections");
  var readerSection = document.getElementById("entry-reader");
  var readerContent = document.getElementById("reader-content");
  var aboutView = document.getElementById("about-view");

  var heroSection = document.getElementById("hero");
  var heroMasthead = document.getElementById("hero-masthead");
  var mastheadWrap = document.getElementById("masthead-wrap");
  var heroParallax = document.getElementById("hero-parallax");
  var heroImage = document.getElementById("hero-image");
  var heroDescriptor = document.getElementById("hero-descriptor");
  var heroHeadline = document.getElementById("hero-headline");
  var heroCreditMain = document.getElementById("hero-credit-main");
  var heroCreditSub = document.getElementById("hero-credit-sub");
  var heroPlate = document.getElementById("hero-plate");
  var heroReadBtn = document.getElementById("hero-read-btn");

  var topbar = document.getElementById("topbar");
  var topbarBrand = document.getElementById("topbar-brand");
  var topbarCenter = document.getElementById("topbar-center");
  var scrollProgressEl = document.getElementById("scroll-progress");

  var currentlySection = document.getElementById("currently");
  var currentlyStage = document.getElementById("currently-stage");
  var currentlyWordTop = document.getElementById("currently-word-top");
  var currentlyWordBottom = document.getElementById("currently-word-bottom");

  var orbitRunway = document.getElementById("orbit-runway");
  var orbitSticky = document.getElementById("orbit-sticky");
  var orbitRing = document.getElementById("orbit-ring");
  var orbitCenter = document.getElementById("orbit-center");
  var orbitCenterTag = document.getElementById("orbit-center-tag");
  var orbitCenterTitle = document.getElementById("orbit-center-title");
  var orbitCenterAction = document.getElementById("orbit-center-action");
  var orbitCrownCaption = document.getElementById("orbit-crown-caption");
  var orbitCrownTitle = document.getElementById("orbit-crown-title");
  var orbitCrownMeta = document.getElementById("orbit-crown-meta");

  var archiveGridAnchor = document.getElementById("archive-grid-anchor");
  var archiveFilters = document.getElementById("archive-filters");
  var archiveCount = document.getElementById("archive-count");
  var contactGrid = document.getElementById("contact-grid");
  var viewGridBtn = document.getElementById("view-grid-btn");
  var viewOrbitBtn = document.getElementById("view-orbit-btn");

  var menuOverlay = document.getElementById("menu-overlay");
  var menuOpenBtn = document.getElementById("menu-open-btn");
  var menuCloseBtn = document.getElementById("menu-close-btn");
  var menuPreviewImg = document.getElementById("menu-preview-img");
  var menuArchiveCount = document.getElementById("menu-archive-count");
  var menuPreviewStats = document.getElementById("menu-preview-stats");

  var aboutBackBtn = document.getElementById("about-back-btn");

  var noteModal = document.getElementById("note-modal");
  var noteModalTitle = document.getElementById("note-modal-title");
  var noteModalBody = document.getElementById("note-modal-body");
  var noteModalClose = document.getElementById("note-modal-close");

  // Motion Runtime State
  var orbitItems = [];
  var orbitProgress = 0; // smoothed 0..1 across runway
  var spinAngle = 0;
  var spinSpeed = 1; // smoothly damps 1 -> 0 on hover
  var lastFrameTime = performance.now();
  var currentlyCards = [];

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function findEntry(slug) {
    for (var i = 0; i < DATA.entries.length; i++) {
      if (DATA.entries[i].slug === slug) return DATA.entries[i];
    }
    return DATA.entries[0];
  }

  function getFilteredEntries() {
    if (state.category === "All") return DATA.entries;
    return DATA.entries.filter(function (entry) {
      return entry.category === state.category;
    });
  }

  // ------------------------------------------------------------------------
  // 01. Edge-to-Edge Masthead Fit (Antonio 700)
  // ------------------------------------------------------------------------
  function fitMasthead() {
    if (!heroMasthead || !mastheadWrap) return;
    var containerWidth = mastheadWrap.clientWidth;
    if (!containerWidth) return;

    heroMasthead.style.fontSize = "100px";
    var textWidth = heroMasthead.scrollWidth;
    if (textWidth > 0) {
      var targetPx = (containerWidth / textWidth) * 100 * 0.99;
      heroMasthead.style.fontSize = targetPx.toFixed(1) + "px";
    }
  }

  // ------------------------------------------------------------------------
  // 02. Render Hard-Cropped Hero
  // ------------------------------------------------------------------------
  function splitMastheadChars() {
    if (!heroMasthead) return;
    var text = heroMasthead.getAttribute("data-text") || heroMasthead.textContent || "COVER STORY";
    var idx = 0;
    heroMasthead.innerHTML =
      '<span class="sr-only">' + text + '</span>' +
      text
        .split("")
        .map(function (ch) {
          if (ch === " ") {
            return '<span class="masthead-space" aria-hidden="true">&nbsp;</span>';
          }
          var html =
            '<span class="masthead-char-mask" aria-hidden="true">' +
              '<span class="masthead-char" style="--char-i:' + idx + '">' + ch + '</span>' +
            '</span>';
          idx += 1;
          return html;
        })
        .join("");
  }

  function renderHero() {
    splitMastheadChars();
    var coverEntry = findEntry(DATA.coverStorySlug);
    heroImage.src = coverEntry.heroImage || coverEntry.cover;
    heroImage.alt = coverEntry.shortTitle;
    heroDescriptor.textContent = DATA.descriptor;
    heroHeadline.textContent = coverEntry.title;
    heroCreditMain.textContent = coverEntry.creator + ", " + coverEntry.year;
    heroCreditSub.textContent = coverEntry.category + " · " + coverEntry.logged;
    heroReadBtn.setAttribute("aria-label", "Read entry: " + coverEntry.shortTitle);

    heroPlate.addEventListener("click", function () {
      openEntry(coverEntry.slug, document.getElementById("hero-frame"));
    });
    heroReadBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      openEntry(coverEntry.slug, document.getElementById("hero-frame"));
    });
  }

  // ------------------------------------------------------------------------
  // 03. Render Spatial "Currently / (NOW)" Canvas
  // ------------------------------------------------------------------------
  function renderCurrently() {
    var cur = DATA.currently;
    var isPlaying = false;
    currentlyStage.innerHTML =
      '<article class="artifact-card artifact-card--clickable currently__card--watching" data-depth="-14" data-open-slug="' + cur.watching.slug + '" role="button" tabindex="0" aria-label="Open ' + cur.watching.title + ' (' + cur.watching.kicker + ')">' +
        '<span class="artifact-card__kicker">' + cur.watching.kicker + '</span>' +
        '<div class="artifact-card__media">' +
          '<img src="' + cur.watching.image + '" alt="' + cur.watching.title + '" loading="eager" decoding="async" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.watching.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.watching.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--note" data-depth="12">' +
        '<span class="artifact-card__kicker">' + cur.note.kicker + '</span>' +
        '<p class="currently__note-text">' + cur.note.preview + '</p>' +
        '<div>' +
          '<button type="button" id="currently-note-btn" class="artifact-card__plus" aria-label="Expand full note"><svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><line x1="5" y1="1" x2="5" y2="9"/><line x1="1" y1="5" x2="9" y2="5"/></svg></button>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card artifact-card--clickable currently__card--reading" data-depth="16" data-open-slug="' + cur.reading.slug + '" role="button" tabindex="0" aria-label="Open ' + cur.reading.title + ' (' + cur.reading.kicker + ')">' +
        '<span class="artifact-card__kicker">' + cur.reading.kicker + '</span>' +
        '<div class="artifact-card__media artifact-card__media--mono">' +
          '<img src="' + cur.reading.image + '" alt="' + cur.reading.title + '" loading="eager" decoding="async" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.reading.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.reading.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--listening" data-depth="-20">' +
        '<span class="artifact-card__kicker">' + cur.listening.kicker + '</span>' +
        '<div class="audio-row">' +
          '<button type="button" id="listening-play-btn" class="audio-row__play" aria-label="Toggle listening indicator" aria-pressed="false"><svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><polygon points="2,1 9,5 2,9"/></svg></button>' +
          '<div class="audio-row__main">' +
            '<div class="audio-row__bar"><div class="audio-row__fill" style="width:' + cur.listening.progress + '%"></div></div>' +
            '<a href="#entry/' + cur.listening.slug + '" class="audio-row__track">' + cur.listening.artist + ' <span>— ' + cur.listening.track + '</span></a>' +
          '</div>' +
          '<span class="audio-row__time">' + cur.listening.duration + '</span>' +
        '</div>' +
      '</article>';

    currentlyCards = Array.prototype.slice.call(
      currentlyStage.querySelectorAll(".artifact-card")
    );

    currentlyStage.querySelectorAll("[data-open-slug]").forEach(function (card) {
      card.addEventListener("click", function () {
        var media = card.querySelector(".artifact-card__media") || card;
        openEntry(card.getAttribute("data-open-slug"), media);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          var media = card.querySelector(".artifact-card__media") || card;
          openEntry(card.getAttribute("data-open-slug"), media);
        }
      });
    });

    var listeningTrack = currentlyStage.querySelector(".audio-row__track");
    if (listeningTrack) {
      listeningTrack.addEventListener("click", function (e) {
        e.preventDefault();
        var card = currentlyStage.querySelector(".currently__card--listening");
        openEntry(cur.listening.slug, card);
      });
    }

    var noteBtn = document.getElementById("currently-note-btn");
    if (noteBtn) {
      noteBtn.addEventListener("click", openNoteModal);
    }

    var playBtn = document.getElementById("listening-play-btn");
    if (playBtn) {
      var playIcon = '<svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><polygon points="2,1 9,5 2,9"/></svg>';
      var pauseIcon = '<svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="2" height="7"/><rect x="6" y="1.5" width="2" height="7"/></svg>';
      playBtn.addEventListener("click", function () {
        isPlaying = !isPlaying;
        playBtn.setAttribute("aria-pressed", String(isPlaying));
        playBtn.innerHTML = isPlaying ? pauseIcon : playIcon;
      });
    }
  }

  // ------------------------------------------------------------------------
  // 04. Archive Filters & Expanding Orbit Ring -> Grid Morph
  // ------------------------------------------------------------------------
  function renderFilters() {
    archiveFilters.innerHTML = CATEGORIES.map(function (cat) {
      var active = cat === state.category ? " is-active" : "";
      var selected = cat === state.category ? "true" : "false";
      return (
        '<button type="button" class="filter-btn' + active + '" role="tab" aria-selected="' + selected + '" data-cat="' + cat + '">' +
          cat +
        '</button>'
      );
    }).join("");

    archiveFilters.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.category = btn.getAttribute("data-cat");
        state.activeOrbitSlug = null;
        renderFilters();
        renderArchive();
      });
    });
  }

  function renderContactGrid(entries) {
    if (!entries.length) {
      contactGrid.innerHTML = '<p class="contact-grid__empty">No entries in this category yet.</p>';
      return;
    }

    contactGrid.innerHTML = entries
      .map(function (entry, idx) {
        var mod = entry.category.toLowerCase();
        var loadMode = idx < 12 ? "eager" : "lazy";
        return (
          '<article class="sheet-card sheet-card--' + mod + '" data-slug="' + entry.slug + '" role="button" tabindex="0" aria-label="Open ' + entry.shortTitle + ', ' + entry.category + ' ' + entry.year + '">' +
            '<div class="sheet-card__media" data-target-slug="' + entry.slug + '">' +
              '<img src="' + entry.cover + '" alt="' + entry.shortTitle + '" loading="' + loadMode + '" decoding="async" />' +
            '</div>' +
            '<div class="sheet-card__meta">' +
              '<span class="sheet-card__title">' + entry.shortTitle + '</span>' +
              '<span class="sheet-card__tag">' + entry.category + ', ' + entry.year + '</span>' +
            '</div>' +
          '</article>'
        );
      })
      .join("");

    contactGrid.querySelectorAll(".sheet-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var media = card.querySelector(".sheet-card__media") || card;
        openEntry(card.getAttribute("data-slug"), media);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          var media = card.querySelector(".sheet-card__media") || card;
          openEntry(card.getAttribute("data-slug"), media);
        }
      });
    });
  }

  function getOrbitIdleHint() {
    var isTouchOrCompact =
      (window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches) ||
      window.innerWidth <= 1080;
    return isTouchOrCompact ? "Scroll down" : "Hover a frame or scroll";
  }

  function updateOrbitCenter(entry, totalCount) {
    if (!entry) {
      orbitCenterTag.textContent = totalCount + (totalCount === 1 ? " entry" : " entries");
      orbitCenterTitle.textContent = "Archive";
      orbitCenterAction.textContent = getOrbitIdleHint();
      orbitCenterAction.disabled = true;
      orbitCenterAction.onclick = null;
      return;
    }

    orbitCenterTag.textContent = entry.category + " · " + entry.year;
    orbitCenterTitle.textContent = entry.shortTitle;
    orbitCenterAction.textContent = "Open entry →";
    orbitCenterAction.disabled = false;
    orbitCenterAction.onclick = function () {
      var thumb = orbitRing.querySelector('.orbit-thumb[data-slug="' + entry.slug + '"]');
      openEntry(entry.slug, thumb || orbitCenter);
    };
  }

  function buildOrbit(entries) {
    orbitRing.innerHTML = entries
      .map(function (entry) {
        // Use exact same entry.cover src as Grid for seamless zero-pop morph handoff
        return (
          '<button type="button" class="orbit-thumb" data-slug="' + entry.slug + '" aria-label="Preview ' + entry.shortTitle + '">' +
            '<img src="' + entry.cover + '" alt="' + entry.shortTitle + '" loading="eager" decoding="async" />' +
          '</button>'
        );
      })
      .join("");

    var rand = mulberry32(20260717);
    var buttons = orbitRing.querySelectorAll(".orbit-thumb");
    var count = Math.max(buttons.length, 1);

    orbitItems = [];
    buttons.forEach(function (btn, i) {
      var slug = btn.getAttribute("data-slug");
      var entry = findEntry(slug);

      var item = {
        el: btn,
        targetEl: null,
        gridIndex: i,
        slug: slug,
        entry: entry,
        index: i,
        baseAngle: (i / count) * Math.PI * 2,
        widthFactor: 0.052 + rand() * 0.025,
        baseOpacity: 0.75 + rand() * 0.25,
        hoverScale: 1
      };
      orbitItems.push(item);

      btn.addEventListener("mouseenter", function () {
        state.activeOrbitSlug = slug;
        updateOrbitCenter(entry, entries.length);
      });

      btn.addEventListener("focus", function () {
        state.activeOrbitSlug = slug;
        updateOrbitCenter(entry, entries.length);
      });

      btn.addEventListener("click", function () {
        if (orbitProgress > 0.32 || state.activeOrbitSlug === slug) {
          openEntry(slug, btn);
        } else {
          state.activeOrbitSlug = slug;
          updateOrbitCenter(entry, entries.length);
        }
      });
    });

    orbitRing.onmouseleave = function () {
      state.activeOrbitSlug = null;
      updateOrbitCenter(null, entries.length);
    };

    updateOrbitCenter(null, entries.length);
  }

  function syncOrbitTargets(filteredEntries) {
    var gridOrder = {};
    for (var i = 0; i < filteredEntries.length; i++) {
      gridOrder[filteredEntries[i].slug] = i;
    }
    for (var j = 0; j < orbitItems.length; j++) {
      var it = orbitItems[j];
      var match = Object.prototype.hasOwnProperty.call(gridOrder, it.slug);
      it.gridIndex = match ? gridOrder[it.slug] : -1;
      it.targetEl = match
        ? contactGrid.querySelector('[data-target-slug="' + it.slug + '"]')
        : null;
    }
  }

  function renderArchive() {
    var entries = getFilteredEntries();
    archiveCount.textContent = entries.length + (entries.length === 1 ? " entry" : " entries");
    renderContactGrid(entries);
    if (!orbitItems.length) {
      buildOrbit(DATA.entries);
    }
    syncOrbitTargets(entries);
    if (REDUCED_MOTION) {
      archiveGridAnchor.classList.remove("is-morphing");
      archiveGridAnchor.style.pointerEvents = "";
      renderOrbitFrame(0, 0);
    }
  }

  // ------------------------------------------------------------------------
  // 05. Unified 60fps Motion Engine
  //     Phase 1 (0.00 -> 0.14): Full upright Orbit ring at rest
  //     Phase 2 (0.14 -> 0.42): Zoom into giant bottom-centered radial fan wheel
  //     Phase 3 (0.42 -> 0.66): Scroll-driven wheel scrub through featured covers
  //     Phase 4 (0.66 -> 0.99): True geometric FLIP morph straight into Grid slots
  // ------------------------------------------------------------------------
  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function wrapAngle(rad) {
    var twoPi = Math.PI * 2;
    return (((rad + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;
  }

  function computeRunwayProgress() {
    if (!orbitRunway || !orbitSticky || state.activeView !== "home") {
      return { p: 0, pastEnd: false };
    }
    var rect = orbitRunway.getBoundingClientRect();
    var topbarH = topbar ? topbar.offsetHeight : 52;
    var travel = Math.max(1, orbitRunway.offsetHeight - orbitSticky.offsetHeight);
    var raw = (topbarH - rect.top) / travel;
    return {
      p: clamp(raw, 0, 1),
      pastEnd: raw > 1.005
    };
  }

  function renderOrbitFrame(p, dt) {
    if (!orbitSticky || !orbitItems.length) return;
    var rect = orbitSticky.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Seamless handoff once every card has landed pixel-for-pixel in the Grid
    var landedInGrid = !REDUCED_MOTION && p >= 0.99;
    if (landedInGrid) {
      archiveGridAnchor.classList.remove("is-morphing");
      archiveGridAnchor.style.pointerEvents = "";
      archiveGridAnchor.style.setProperty("--grid-chrome-opacity", "1");
      orbitSticky.style.visibility = "hidden";
      viewOrbitBtn.classList.remove("is-active");
      viewGridBtn.classList.add("is-active");
      return;
    }

    orbitSticky.style.visibility = "visible";
    if (!REDUCED_MOTION) {
      archiveGridAnchor.classList.add("is-morphing");
    }
    var chromeOpacityEarly = REDUCED_MOTION ? 1 : smoothstep(0.84, 0.985, p);
    archiveGridAnchor.style.pointerEvents = chromeOpacityEarly > 0.2 ? "auto" : "none";

    var minDim = Math.min(rect.width, rect.height);
    var cx = rect.width / 2;
    var count = orbitItems.length;
    var angleStep = (Math.PI * 2) / Math.max(count, 1);

    // 4-phase normalized curves
    var zoomT = REDUCED_MOTION ? 0 : smoothstep(0.12, 0.42, p);
    var scrubT = REDUCED_MOTION ? 0 : smoothstep(0.4, 0.66, p);
    var morphGlobal = REDUCED_MOTION ? 0 : smoothstep(0.66, 0.985, p);

    // Ambient orbit spin slows smoothly when hovering OR as soon as zoom begins
    var isHovering = Boolean(state.activeOrbitSlug) && morphGlobal < 0.05;
    var targetSpeed = isHovering || REDUCED_MOTION || zoomT > 0.12 ? 0 : 1 - zoomT * 8;
    spinSpeed += (targetSpeed - spinSpeed) * 0.1;
    spinAngle += (dt / 90000) * Math.PI * 2 * spinSpeed;

    // Choreograph Phase 3 wheel scrub so Row 1 lands symmetrically left-to-right
    // across the radial fan right before Phase 4 morphs each card into its column
    var rowCenterIdx = Math.min(rect.width <= 780 ? 0.5 : 1.5, Math.max(0, (count - 1) / 2));
    var desiredEndAngle = -rowCenterIdx * angleStep;
    var scrubSweep = Math.min(Math.PI * 0.42, Math.max(2, count - 1) * angleStep * 0.42);
    var startFanAngle = desiredEndAngle + scrubSweep;
    var zoomAlignDelta = wrapAngle(startFanAngle - spinAngle);
    var wheelOffset = spinAngle + zoomAlignDelta * zoomT - scrubSweep * scrubT;

    // Resting full-circle orbit geometry
    var restRadius = minDim * 0.36;
    var restCy = rect.height * 0.5;

    // Zoomed radial fan geometry (5 large fanned cards across viewport width)
    var targetCardW = clamp(rect.width * 0.17, 148, 248);
    var effectiveStep = Math.max(angleStep, 0.28);
    var fanRadius = (targetCardW * 1.38) / effectiveStep;
    var crownY = rect.height * 0.57;
    var fanCy = crownY + fanRadius;

    var radius = restRadius + (fanRadius - restRadius) * zoomT;
    var cy = restCy + (fanCy - restCy) * zoomT;

    // Track whichever cover is closest to the 12 o'clock crown in the zoomed fan
    var crownItem = null;
    var bestAbsAngle = Infinity;

    for (var i = 0; i < count; i++) {
      var it = orbitItems[i];
      var a = wrapAngle(it.baseAngle + wheelOffset);
      var absA = Math.abs(a);
      if (absA < bestAbsAngle) {
        bestAbsAngle = absA;
        crownItem = it;
      }

      // Compute radial orbit / fan state
      var fanX = cx + Math.sin(a) * radius;
      var fanY = cy - Math.cos(a) * radius;
      var baseW = Math.max(32, minDim * it.widthFactor);
      var fanW = baseW + (targetCardW - baseW) * zoomT;
      var fanH = fanW * 1.5;
      var fanRotDeg = ((a * 180) / Math.PI) * zoomT;
      var fanInViewport = fanY < rect.height + fanH * 0.85 && fanY > -fanH * 0.85;

      // Subtle staggered FLIP morph from fan state -> exact live Grid slot
      var isMatched = Boolean(it.targetEl);
      var staggerIdx = isMatched ? it.gridIndex : it.index;
      var stagger = Math.min(Math.max(staggerIdx, 0), 12) * 0.005;
      var cardMorph = REDUCED_MOTION ? 0 : smoothstep(0.66 + stagger, 0.94 + stagger * 0.25, p);

      var finalX = fanX;
      var finalY = fanY;
      var finalW = fanW;
      var finalH = fanH;
      var finalRot = fanRotDeg;
      var cardScale = 1;
      var targetVisible = false;
      var filterExitT = 0;

      if (isMatched && cardMorph > 0) {
        var tRect = it.targetEl.getBoundingClientRect();
        var targetX = tRect.left + tRect.width / 2 - rect.left;
        var targetY = tRect.top + tRect.height / 2 - rect.top;
        var targetW = tRect.width;
        var targetH = tRect.height;

        finalX = fanX + (targetX - fanX) * cardMorph;
        finalY = fanY + (targetY - fanY) * cardMorph;
        finalW = fanW + (targetW - fanW) * cardMorph;
        finalH = fanH + (targetH - fanH) * cardMorph;
        finalRot = fanRotDeg * (1 - cardMorph);
        targetVisible = targetY < rect.height + targetH * 0.65 && targetY > -targetH;
      } else if (!isMatched && !REDUCED_MOTION) {
        // Filtered-out entries tuck smoothly inward along their radial spoke on scroll-down,
        // and bloom cleanly back out into the full fan/orbit on scroll-up
        var wingDelay = clamp(absA / 1.5, 0, 1) * 0.05;
        filterExitT = smoothstep(0.64 + wingDelay, 0.86 + wingDelay * 0.6, p);
        if (filterExitT > 0) {
          var spokePull = filterExitT * 92;
          var pulledR = Math.max(0, radius - spokePull);
          finalX = cx + Math.sin(a) * pulledR;
          finalY = cy - Math.cos(a) * pulledR;
          cardScale = 1 - filterExitT * 0.14;
        }
      }

      var isActive = it.slug === state.activeOrbitSlug && morphGlobal < 0.05;
      var targetHover = isActive ? (zoomT > 0.5 ? 1.05 : 1.36) : 1;
      it.hoverScale += (targetHover - it.hoverScale) * 0.16;

      var inViewport = finalY < rect.height + finalH * 1.15 && finalY > -finalH * 1.15;

      // Grayscale -> full color bloom on zoom, settling cleanly to Grid's brightness(0.9) on land
      var grayPct = Math.round((1 - zoomT) * 100);
      var crownFocus = clamp(1 - absA / 0.9, 0, 1);
      var fanBright = 0.84 + zoomT * (0.04 + crownFocus * 0.18);
      var brightVal = (fanBright + (0.9 - fanBright) * (isMatched ? cardMorph : 0)).toFixed(2);

      var opacity = it.baseOpacity + (1 - it.baseOpacity) * zoomT;
      if (isHovering && zoomT < 0.45) {
        opacity = isActive ? 1 : 0.24;
      } else if (!isMatched && filterExitT > 0) {
        opacity *= 1 - filterExitT;
        if (!inViewport) opacity = 0;
      } else if (zoomT >= 0.45 && cardMorph === 0 && !inViewport) {
        opacity = 0;
      } else if (isMatched && cardMorph > 0 && !targetVisible) {
        // Off-fold wing cards dissolve softly downward so Row 1-2 morph stays uncluttered
        opacity *= 1 - smoothstep(0.04, 0.4, cardMorph);
      } else if (isMatched && cardMorph > 0 && !fanInViewport) {
        // Matched cards originating from the back/lower arc glide in without popping
        opacity *= smoothstep(0, 0.24, cardMorph);
      }

      var totalScale = it.hoverScale * cardScale;
      it.el.style.width = finalW.toFixed(1) + "px";
      it.el.style.height = finalH.toFixed(1) + "px";
      it.el.style.opacity = opacity.toFixed(3);
      it.el.style.pointerEvents = opacity > 0.15 && chromeOpacityEarly <= 0.2 ? "auto" : "none";
      it.el.style.zIndex = isActive
        ? "24"
        : String(Math.round(10 + crownFocus * 8 * (1 - cardMorph)));
      it.el.style.setProperty("--orbit-gray", grayPct + "%");
      it.el.style.setProperty("--orbit-bright", brightVal);
      it.el.style.transform =
        "translate3d(" +
        finalX.toFixed(1) + "px, " +
        finalY.toFixed(1) + "px, 0) translate(-50%, -50%) rotate(" +
        finalRot.toFixed(2) + "deg) scale(" +
        totalScale.toFixed(3) + ")";
      it.el.classList.toggle("is-active", isActive);
    }

    // Center "Archive" text fades cleanly out before the zoomed arc rises
    var centerFade = 1 - smoothstep(0.08, 0.22, p);
    var centerScale = 1 - (1 - centerFade) * 0.06;
    orbitCenter.style.opacity = centerFade.toFixed(3);
    orbitCenter.style.transform =
      "translate(-50%, -50%) scale(" + centerScale.toFixed(3) + ")";
    orbitCenter.style.pointerEvents = centerFade > 0.2 ? "auto" : "none";

    // Crown caption shows during radial fan stage, fades cleanly out as cards morph into Grid
    if (orbitCrownCaption && crownItem) {
      var captionShow = smoothstep(0.36, 0.48, p) * (1 - smoothstep(0.64, 0.76, p));
      var activeDisplay = state.activeOrbitSlug ? findEntry(state.activeOrbitSlug) : crownItem.entry;
      orbitCrownTitle.textContent = activeDisplay.shortTitle;
      orbitCrownMeta.textContent = activeDisplay.category + " · " + activeDisplay.year + " · Click to read";
      orbitCrownCaption.style.opacity = captionShow.toFixed(3);
      orbitCrownCaption.style.transform =
        "translate3d(-50%, " + ((1 - captionShow) * 8).toFixed(1) + "px, 0)";
    }

    // Grid chrome (filter bar + card titles) fades in right as the morphing photos straighten & lock in
    archiveGridAnchor.style.setProperty("--grid-chrome-opacity", chromeOpacityEarly.toFixed(3));

    var inOrbitZone = p < 0.85 && orbitRunway.getBoundingClientRect().top <= window.innerHeight * 0.5;
    viewOrbitBtn.classList.toggle("is-active", inOrbitZone);
    viewGridBtn.classList.toggle("is-active", !inOrbitZone);
  }

  function renderHeroParallax() {
    if (REDUCED_MOTION || state.activeView !== "home" || !heroSection || !heroParallax) return;
    if (window.innerWidth <= 780) {
      heroParallax.style.transform = "translate3d(0, 0, 0)";
      return;
    }
    var rect = heroSection.getBoundingClientRect();
    if (rect.bottom < -80) return;
    var progress = clamp(-rect.top / Math.max(1, rect.height), 0, 1);
    var offsetY = progress * 26;
    heroParallax.style.transform = "translate3d(0, " + offsetY.toFixed(1) + "px, 0)";
  }

  function renderCurrentlyParallax() {
    if (REDUCED_MOTION || state.activeView !== "home" || window.innerWidth <= 920) return;
    if (!currentlySection) return;

    var rect = currentlySection.getBoundingClientRect();
    var vh = window.innerHeight;
    if (rect.bottom < -120 || rect.top > vh + 120) return;

    var centerOffset = (rect.top + rect.height / 2 - vh / 2) / (vh * 0.75);
    var norm = clamp(centerOffset, -1, 1);

    if (currentlyWordTop) {
      currentlyWordTop.style.transform = "translate3d(" + (norm * -26).toFixed(1) + "px, 0, 0)";
    }
    if (currentlyWordBottom) {
      currentlyWordBottom.style.transform = "translate3d(" + (norm * 26).toFixed(1) + "px, 0, 0)";
    }

    for (var i = 0; i < currentlyCards.length; i++) {
      var card = currentlyCards[i];
      var depth = parseFloat(card.getAttribute("data-depth")) || 0;
      card.style.transform = "translate3d(0, " + (norm * depth).toFixed(1) + "px, 0)";
    }
  }

  var DEFAULT_TITLE = document.title;
  var topbarNavLinks = topbar ? Array.prototype.slice.call(topbar.querySelectorAll(".topbar__nav [data-scroll-to], .topbar__nav [data-open-about]")) : [];
  var lastActiveNavKey = null;
  var lastFocusedEl = null;

  function setTopbarActive(key) {
    if (key === lastActiveNavKey) return;
    lastActiveNavKey = key;
    for (var i = 0; i < topbarNavLinks.length; i++) {
      var link = topbarNavLinks[i];
      var linkKey = link.getAttribute("data-scroll-to") || (link.hasAttribute("data-open-about") ? "about" : "");
      link.classList.toggle("is-active", Boolean(key) && linkKey === key);
    }
  }

  function updateTopbarNavActive() {
    if (state.activeView === "about") {
      setTopbarActive("about");
      return;
    }
    if (state.activeView === "entry") {
      setTopbarActive("grid");
      return;
    }
    var topbarH = topbar ? topbar.offsetHeight : 52;
    var probeY = topbarH + window.innerHeight * 0.28;
    var gridTop = archiveGridAnchor ? archiveGridAnchor.getBoundingClientRect().top : Infinity;
    var orbitTop = orbitRunway ? orbitRunway.getBoundingClientRect().top : Infinity;
    var curTop = currentlySection ? currentlySection.getBoundingClientRect().top : Infinity;

    if (gridTop <= probeY && orbitProgress >= 0.85) {
      setTopbarActive("grid");
    } else if (orbitTop <= probeY) {
      setTopbarActive("orbit");
    } else if (curTop <= probeY) {
      setTopbarActive("currently");
    } else {
      setTopbarActive(null);
    }
  }

  function updateScrollProgress() {
    if (!scrollProgressEl) return;
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = clamp(window.scrollY / maxScroll, 0, 1);
    scrollProgressEl.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }

  function tick(now) {
    var dt = Math.min(now - lastFrameTime, 48);
    lastFrameTime = now;

    if (state.activeView === "home") {
      var prog = computeRunwayProgress();
      if (prog.pastEnd) {
        orbitProgress = 1;
      } else {
        orbitProgress += (prog.p - orbitProgress) * (REDUCED_MOTION ? 1 : 0.16);
        if (Math.abs(prog.p - orbitProgress) < 0.001) orbitProgress = prog.p;
        if (prog.p >= 0.996 && orbitProgress > 0.985) orbitProgress = 1;
      }

      renderOrbitFrame(orbitProgress, dt);
      renderHeroParallax();
      renderCurrentlyParallax();
      updateTopbarNavActive();
    }

    updateScrollProgress();

    if (!REDUCED_MOTION) {
      requestAnimationFrame(tick);
    }
  }

  // ------------------------------------------------------------------------
  // 06. Smooth Navigation Helpers & Views (Home, Reader, About)
  // ------------------------------------------------------------------------
  function getDocTop(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function scrollToSection(targetKey) {
    var behavior = REDUCED_MOTION ? "auto" : "smooth";
    var topbarH = topbar ? topbar.offsetHeight : 52;

    if (targetKey === "currently") {
      window.scrollTo({
        top: Math.max(0, getDocTop(currentlySection) - topbarH),
        behavior: behavior
      });
      return;
    }

    if (targetKey === "orbit") {
      var travel = Math.max(0, orbitRunway.offsetHeight - orbitSticky.offsetHeight);
      // Land cleanly in the resting Orbit sweet-spot (fully formed calm ring)
      var targetY = getDocTop(orbitRunway) - topbarH + travel * 0.14;
      window.scrollTo({ top: Math.max(0, targetY), behavior: behavior });
      return;
    }

    if (targetKey === "grid") {
      window.scrollTo({
        top: Math.max(0, getDocTop(archiveGridAnchor) - topbarH),
        behavior: behavior
      });
    }
  }

  var activeReaderAnims = [];
  var lastEntryReturn = null;

  function cancelReaderTransition() {
    while (activeReaderAnims.length) {
      var anim = activeReaderAnims.pop();
      try {
        anim.cancel();
      } catch (e) {}
    }
    readerSection.classList.remove("is-expanding");
    readerSection.style.clipPath = "";
    var readerWrap = readerSection.querySelector(".container");
    if (readerWrap) readerWrap.style.transform = "";
  }

  function rectClipInsets(rect) {
    var topbarH = topbar ? topbar.offsetHeight : 52;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    return (
      "inset(" +
      Math.max(0, rect.top - topbarH).toFixed(1) + "px " +
      Math.max(0, vw - rect.right).toFixed(1) + "px " +
      Math.max(0, vh - rect.bottom).toFixed(1) + "px " +
      Math.max(0, rect.left).toFixed(1) + "px)"
    );
  }

  function isVisibleRect(rect) {
    if (!rect || rect.width < 12 || rect.height < 12) return false;
    return (
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth
    );
  }

  function animateReaderContents(withExpandDelay) {
    if (REDUCED_MOTION || !readerSection.animate) return;
    var baseDelay = withExpandDelay ? 120 : 20;
    var lines = readerContent.querySelectorAll(".reader-mask__line");
    lines.forEach(function (line, i) {
      var anim = line.animate(
        [
          { transform: "translate3d(0, 108%, 0)" },
          { transform: "translate3d(0, 0, 0)" }
        ],
        {
          duration: 620,
          delay: baseDelay + i * 70,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      activeReaderAnims.push(anim);
    });

    var mediaAndBody = readerContent.querySelectorAll(".reader__media, .reader__spotify, .reader__body");
    mediaAndBody.forEach(function (block, idx) {
      var anim = block.animate(
        [
          { transform: "translate3d(0, 22px, 0)", opacity: 0 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 }
        ],
        {
          duration: 560,
          delay: baseDelay + 120 + idx * 55,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      activeReaderAnims.push(anim);
    });
  }

  function showHome(scrollKey) {
    var wasEntry = state.activeView === "entry" && !readerSection.hidden;
    var closingSlug = state.activeEntrySlug;
    var originInfo = lastEntryReturn;
    lastEntryReturn = null;

    cancelReaderTransition();

    state.activeView = "home";
    state.activeEntrySlug = null;
    aboutView.hidden = true;
    mainHeroWrap.hidden = false;
    mainSections.hidden = false;
    topbarCenter.textContent = DATA.editionLabel;
    document.title = DEFAULT_TITLE;
    updateTopbarNavActive();

    history.replaceState(null, "", window.location.pathname);
    fitMasthead();

    var useGridCollapse =
      wasEntry &&
      !REDUCED_MOTION &&
      typeof readerSection.animate === "function" &&
      (scrollKey === "grid" || !scrollKey);

    if (!useGridCollapse) {
      readerSection.hidden = true;
      if (scrollKey) {
        requestAnimationFrame(function () {
          scrollToSection(scrollKey);
        });
      } else {
        window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
      }
      return;
    }

    var readerScrollY = window.scrollY;
    var targetY = 0;
    if (scrollKey === "grid") {
      if (originInfo && originInfo.fromGrid && originInfo.category === state.category) {
        targetY = originInfo.scrollY;
      } else {
        var topbarH = topbar ? topbar.offsetHeight : 52;
        targetY = Math.max(0, getDocTop(archiveGridAnchor) - topbarH);
      }
    } else if (originInfo) {
      targetY = originInfo.scrollY;
    }

    // Settle underlying Home layout to destination before collapsing Reader sheet
    window.scrollTo({ top: targetY, behavior: "auto" });
    var progAfter = computeRunwayProgress();
    orbitProgress = progAfter.pastEnd ? 1 : progAfter.p;
    renderOrbitFrame(orbitProgress, 0);
    renderHeroParallax();
    renderCurrentlyParallax();

    var readerWrap = readerSection.querySelector(".container");
    if (readerWrap && readerScrollY > 0) {
      readerWrap.style.transform = "translate3d(0, " + (-readerScrollY) + "px, 0)";
    }
    readerSection.classList.add("is-expanding");

    var targetEl = closingSlug
      ? contactGrid.querySelector('[data-target-slug="' + closingSlug + '"]')
      : null;
    var targetRect = targetEl ? targetEl.getBoundingClientRect() : null;
    var toClip = isVisibleRect(targetRect)
      ? rectClipInsets(targetRect)
      : "inset(0px 0px 100% 0px)";

    var closeAnim = readerSection.animate(
      [
        { clipPath: "inset(0px 0px 0px 0px)" },
        { clipPath: toClip }
      ],
      {
        duration: 420,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both"
      }
    );
    activeReaderAnims.push(closeAnim);
    closeAnim.onfinish = function () {
      cancelReaderTransition();
      readerSection.hidden = true;
      updateTopbarNavActive();
      updateScrollProgress();
    };
  }

  function renderAbout() {
    if (!DATA.about) return;
    var titleEl = document.getElementById("about-view-title");
    var bodyEl = document.getElementById("about-view-body");
    if (titleEl && DATA.about.title) {
      titleEl.textContent = DATA.about.title;
    }
    if (bodyEl && Array.isArray(DATA.about.body) && DATA.about.body.length) {
      bodyEl.innerHTML = DATA.about.body
        .map(function (p) {
          return "<p>" + p + "</p>";
        })
        .join("");
    }
  }

  function openAbout() {
    cancelReaderTransition();
    state.activeView = "about";
    state.activeEntrySlug = null;
    if (window.location.hash !== "#about") {
      history.pushState(null, "", "#about");
    }
    mainHeroWrap.hidden = true;
    mainSections.hidden = true;
    readerSection.hidden = true;
    aboutView.hidden = false;
    topbarCenter.textContent = "About";
    document.title = "About — COVER STORY";
    setTopbarActive("about");
    window.scrollTo(0, 0);
  }

  function renderReader(slug) {
    var entry = findEntry(slug);
    var idx = DATA.entries.indexOf(entry);
    var nextEntry = DATA.entries[(idx + 1) % DATA.entries.length];

    var isSingleMedia = !entry.figures || entry.figures.length <= 1;
    var figuresHtml = (entry.figures || [])
      .map(function (fig) {
        return (
          '<figure class="reader__figure">' +
            '<img src="' + fig.src + '" alt="' + entry.shortTitle + '" />' +
            '<figcaption class="reader__figcaption">' + fig.caption + '</figcaption>' +
          '</figure>'
        );
      })
      .join("");

    var bodyHtml = (entry.body || [])
      .map(function (p) {
        return "<p>" + p + "</p>";
      })
      .join("");

    var quoteHtml = entry.quote ? '<blockquote class="reader__quote">' + entry.quote + "</blockquote>" : "";

    var spotifyHtml =
      entry.spotifyEmbed && entry.spotifyEmbed.embedUrl
        ? '<div class="reader__spotify">' +
            '<iframe src="' + entry.spotifyEmbed.embedUrl + '" height="' + (entry.spotifyEmbed.height || 152) + '" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify player for ' + entry.shortTitle + '"></iframe>' +
          '</div>'
        : "";

    var extArrowSvg = '<svg class="icon-ext-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square" aria-hidden="true"><path d="M3 9L9 3M4.5 3H9V7.5"/></svg>';
    var linksHtml =
      entry.links && entry.links.length
        ? '<div class="reader__ext-links">' +
          entry.links
            .map(function (l) {
              var labelHtml = l.label.replace(/\s*↗\s*$/, "") + (l.label.indexOf("↗") !== -1 ? " " + extArrowSvg : "");
              var isExternal = /^https?:\/\//i.test(l.href || "");
              var extraAttrs = isExternal
                ? ' target="_blank" rel="noreferrer"'
                : ' data-placeholder-link="true"';
              return '<a href="' + l.href + '"' + extraAttrs + ">" + labelHtml + "</a>";
            })
            .join("") +
          "</div>"
        : "";

    var bylineParts = [];
    if (entry.category) bylineParts.push(entry.category);
    var creditPart = [entry.creator, entry.year].filter(Boolean).join(", ");
    if (creditPart) bylineParts.push(creditPart);
    if (entry.logged) bylineParts.push("Logged " + entry.logged);

    readerContent.innerHTML =
      '<button type="button" id="reader-back-btn" class="reader__back">← Archive</button>' +
      '<div class="reader-mask"><h1 class="reader__title reader-mask__line">' + entry.title + '</h1></div>' +
      (entry.subtitle ? '<div class="reader-mask reader-mask--subtitle"><p class="reader__subtitle reader-mask__line">' + entry.subtitle + '</p></div>' : '') +
      '<div class="reader-mask reader-mask--byline"><div class="reader__byline reader-mask__line">' + bylineParts.join(" · ") + '</div></div>' +

      (figuresHtml
        ? '<div class="reader__media' + (isSingleMedia ? " reader__media--single" : "") + '">' + figuresHtml + '</div>'
        : '') +

      spotifyHtml +

      '<div class="reader__body">' +
        bodyHtml +
        quoteHtml +
        linksHtml +
      '</div>' +

      '<a href="#entry/' + nextEntry.slug + '" class="reader__next">' +
        '<div class="reader__next-meta">' +
          '<span class="meta-mono">Next →</span>' +
          '<span class="reader__next-title">' + nextEntry.shortTitle + '</span>' +
        '</div>' +
        '<img class="reader__next-thumb" src="' + (nextEntry.orbitCover || nextEntry.cover) + '" alt="' + nextEntry.shortTitle + '" />' +
      '</a>';

    var backBtn = document.getElementById("reader-back-btn");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        showHome("grid");
      });
    }

    var nextLink = readerContent.querySelector(".reader__next");
    if (nextLink) {
      nextLink.addEventListener("click", function (e) {
        e.preventDefault();
        var nextThumb = nextLink.querySelector(".reader__next-thumb") || nextLink;
        openEntry(nextEntry.slug, nextThumb);
      });
    }

    readerContent.querySelectorAll('[data-placeholder-link="true"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
      });
    });

    topbarCenter.textContent = entry.category + ", " + entry.year;
    document.title = entry.shortTitle + " — COVER STORY";
  }

  function openEntry(slug, originEl) {
    if (state.activeView === "entry" && state.activeEntrySlug === slug && !readerSection.hidden) {
      return;
    }

    var fromHome = state.activeView === "home";
    var originRect = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    var canClipExpand =
      !REDUCED_MOTION &&
      typeof readerSection.animate === "function" &&
      isVisibleRect(originRect);

    cancelReaderTransition();

    if (fromHome) {
      lastEntryReturn = {
        slug: slug,
        scrollY: window.scrollY,
        category: state.category,
        fromGrid: Boolean(originEl && originEl.closest && originEl.closest("#archive-grid-anchor"))
      };
    }

    state.activeView = "entry";
    state.activeEntrySlug = slug;
    if (window.location.hash !== "#entry/" + slug) {
      history.pushState(null, "", "#entry/" + slug);
    }

    renderReader(slug);
    aboutView.hidden = true;
    setTopbarActive("grid");

    if (!canClipExpand) {
      mainHeroWrap.hidden = true;
      mainSections.hidden = true;
      readerSection.hidden = false;
      window.scrollTo(0, 0);
      animateReaderContents(false);
      return;
    }

    // Keep Home frozen underneath while Reader sheet grows out of the clicked photo
    readerSection.hidden = false;
    readerSection.classList.add("is-expanding");

    var expandAnim = readerSection.animate(
      [
        { clipPath: rectClipInsets(originRect) },
        { clipPath: "inset(0px 0px 0px 0px)" }
      ],
      {
        duration: 540,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both"
      }
    );
    activeReaderAnims.push(expandAnim);
    animateReaderContents(true);

    expandAnim.onfinish = function () {
      mainHeroWrap.hidden = true;
      mainSections.hidden = true;
      cancelReaderTransition();
      window.scrollTo(0, 0);
      updateScrollProgress();
    };
  }

  function handleHashRoute() {
    var hash = window.location.hash || "";
    if (hash.indexOf("#entry/") === 0) {
      openEntry(hash.slice("#entry/".length));
      return;
    }
    if (hash === "#about") {
      openAbout();
      return;
    }
    if (state.activeView === "entry") {
      showHome(lastEntryReturn && lastEntryReturn.fromGrid ? "grid" : null);
      return;
    }
    if (state.activeView !== "home") {
      cancelReaderTransition();
      state.activeView = "home";
      state.activeEntrySlug = null;
      readerSection.hidden = true;
      aboutView.hidden = true;
      mainHeroWrap.hidden = false;
      mainSections.hidden = false;
      topbarCenter.textContent = DATA.editionLabel;
      document.title = DEFAULT_TITLE;
      updateTopbarNavActive();
      fitMasthead();
    }
  }

  // ------------------------------------------------------------------------
  // 07. Animated Menu Overlay & Note Modal
  // ------------------------------------------------------------------------
  function openMenu() {
    lastFocusedEl = document.activeElement;
    menuOverlay.hidden = false;
    document.body.classList.add("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () {
      menuOverlay.classList.add("is-open");
      if (menuCloseBtn) menuCloseBtn.focus();
    });
  }

  function closeMenu() {
    if (menuOverlay.hidden && !menuOverlay.classList.contains("is-open")) return;
    menuOverlay.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () {
      if (!menuOverlay.classList.contains("is-open")) {
        menuOverlay.hidden = true;
      }
    }, REDUCED_MOTION ? 0 : 280);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function openNoteModal() {
    lastFocusedEl = document.activeElement;
    noteModalTitle.textContent = DATA.currently.note.kicker + " · " + DATA.currently.note.date;
    noteModalBody.textContent = DATA.currently.note.full;
    noteModal.hidden = false;
    document.body.classList.add("is-locked");
    requestAnimationFrame(function () {
      noteModal.classList.add("is-open");
      if (noteModalClose) noteModalClose.focus();
    });
  }

  function closeNoteModal() {
    if (noteModal.hidden && !noteModal.classList.contains("is-open")) return;
    noteModal.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    setTimeout(function () {
      if (!noteModal.classList.contains("is-open")) {
        noteModal.hidden = true;
      }
    }, REDUCED_MOTION ? 0 : 240);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function initMenu() {
    menuArchiveCount.textContent = String(DATA.entries.length);
    menuPreviewStats.textContent = DATA.entries.length + " entries · " + DATA.editionLabel;
    menuPreviewImg.src = DATA.menuPreviews.currently;

    menuOpenBtn.addEventListener("click", openMenu);
    menuCloseBtn.addEventListener("click", closeMenu);

    menuOverlay.querySelectorAll(".menu-list__link").forEach(function (link) {
      var key = link.getAttribute("data-menu-key");
      function preview() {
        if (DATA.menuPreviews[key] && menuPreviewImg.src !== DATA.menuPreviews[key]) {
          menuPreviewImg.style.opacity = "0.25";
          setTimeout(function () {
            menuPreviewImg.src = DATA.menuPreviews[key];
            menuPreviewImg.style.opacity = "1";
          }, 90);
        }
      }
      link.addEventListener("mouseenter", preview);
      link.addEventListener("focus", preview);
    });
  }

  // ------------------------------------------------------------------------
  // 08. Global Bindings & Init
  // ------------------------------------------------------------------------
  function initBindings() {
    topbarBrand.addEventListener("click", function (e) {
      e.preventDefault();
      showHome();
    });

    aboutBackBtn.addEventListener("click", function () {
      showHome();
    });

    document.querySelectorAll("[data-open-about]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeMenu();
        openAbout();
      });
    });

    document.querySelectorAll("[data-scroll-to]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var key = link.getAttribute("data-scroll-to");
        closeMenu();
        if (state.activeView !== "home") {
          showHome(key);
        } else {
          scrollToSection(key);
        }
      });
    });

    viewOrbitBtn.addEventListener("click", function () {
      scrollToSection("orbit");
    });

    viewGridBtn.addEventListener("click", function () {
      scrollToSection("grid");
    });

    noteModalClose.addEventListener("click", closeNoteModal);
    noteModal.addEventListener("click", function (e) {
      if (e.target === noteModal) closeNoteModal();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!noteModal.hidden) closeNoteModal();
        if (!menuOverlay.hidden) closeMenu();
      }
    });

    window.addEventListener("hashchange", handleHashRoute);
    window.addEventListener("resize", function () {
      fitMasthead();
      if (REDUCED_MOTION) renderOrbitFrame(0, 0);
    });

    if (REDUCED_MOTION) {
      window.addEventListener(
        "scroll",
        function () {
          updateScrollProgress();
          updateTopbarNavActive();
        },
        { passive: true }
      );
    }
  }

  function waitForImageDecode(img) {
    return new Promise(function (resolve) {
      if (!img || !img.src) {
        resolve();
        return;
      }
      function done() {
        resolve();
      }
      if (img.complete && img.naturalWidth > 0) {
        if (img.decode) {
          img.decode().then(done, done);
        } else {
          done();
        }
        return;
      }
      img.addEventListener("load", function () {
        if (img.decode) {
          img.decode().then(done, done);
        } else {
          done();
        }
      }, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }

  function preloadBelowFoldAssets() {
    var seen = {};
    var queue = [];

    function pushUrl(url) {
      if (!url || seen[url]) return;
      seen[url] = true;
      queue.push(url);
    }

    // Priority order: Currently -> Orbit & Archive covers -> Menu previews
    if (DATA.currently) {
      if (DATA.currently.watching) pushUrl(DATA.currently.watching.image);
      if (DATA.currently.reading) pushUrl(DATA.currently.reading.image);
    }
    var maxArchivePreload = Math.min(DATA.entries.length, 36);
    for (var i = 0; i < maxArchivePreload; i++) {
      pushUrl(DATA.entries[i].cover);
    }
    if (DATA.menuPreviews) {
      Object.keys(DATA.menuPreviews).forEach(function (k) {
        pushUrl(DATA.menuPreviews[k]);
      });
    }

    var cursor = 0;
    var concurrency = 4;

    function next() {
      if (cursor >= queue.length) return;
      var url = queue[cursor++];
      var img = new Image();
      img.decoding = "async";
      img.src = url;

      var advance = function () {
        next();
      };
      if (img.decode) {
        img.decode().then(advance, advance);
      } else {
        img.onload = advance;
        img.onerror = advance;
      }
    }

    for (var c = 0; c < Math.min(concurrency, queue.length); c++) {
      next();
    }
  }

  function scheduleBelowFoldPreload() {
    if (window.requestIdleCallback) {
      window.requestIdleCallback(preloadBelowFoldAssets, { timeout: 600 });
    } else {
      setTimeout(preloadBelowFoldAssets, 180);
    }
  }

  function releaseHeroIntro() {
    var released = false;
    function fire() {
      if (released) return;
      released = true;
      fitMasthead();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          document.documentElement.classList.remove("hero-intro-pending");
          document.documentElement.classList.add("hero-intro-ready");
          scheduleBelowFoldPreload();
          setTimeout(function () {
            document.documentElement.classList.add("hero-intro-settled");
          }, 950);
        });
      });
    }

    if (REDUCED_MOTION) {
      document.documentElement.classList.remove("hero-intro-pending");
      document.documentElement.classList.add("hero-intro-ready", "hero-intro-settled");
      scheduleBelowFoldPreload();
      return;
    }

    var fallback = setTimeout(fire, 450);
    var fontsPromise =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var heroPromise = waitForImageDecode(heroImage);

    Promise.all([fontsPromise, heroPromise]).then(function () {
      clearTimeout(fallback);
      fire();
    });
  }

  function init() {
    renderHero();
    renderCurrently();
    renderAbout();
    renderFilters();
    renderArchive();
    initMenu();
    initBindings();
    handleHashRoute();

    fitMasthead();
    releaseHeroIntro();

    if (REDUCED_MOTION) {
      renderOrbitFrame(0, 0);
      updateScrollProgress();
      updateTopbarNavActive();
    } else {
      lastFrameTime = performance.now();
      requestAnimationFrame(tick);
    }
  }

  init();
})();

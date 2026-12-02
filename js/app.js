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

  var CATEGORIES = ["All", "Film", "Music", "Reading", "Culture", "Notes"];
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

  var heroMasthead = document.getElementById("hero-masthead");
  var mastheadWrap = document.getElementById("masthead-wrap");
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
  var revealObserver = null;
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
  function renderHero() {
    var coverEntry = findEntry(DATA.coverStorySlug);
    heroImage.src = coverEntry.heroImage || coverEntry.cover;
    heroImage.alt = coverEntry.shortTitle;
    heroDescriptor.textContent = DATA.descriptor;
    heroHeadline.textContent = coverEntry.title;
    heroCreditMain.textContent = coverEntry.creator + ", " + coverEntry.year;
    heroCreditSub.textContent = coverEntry.category + " · " + coverEntry.logged;

    heroPlate.addEventListener("click", function () {
      openEntry(coverEntry.slug);
    });
    heroPlate.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openEntry(coverEntry.slug);
      }
    });
    heroReadBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      openEntry(coverEntry.slug);
    });
  }

  // ------------------------------------------------------------------------
  // 03. Render Spatial "Currently / (NOW)" Canvas
  // ------------------------------------------------------------------------
  function renderCurrently() {
    var cur = DATA.currently;
    var isPlaying = false;
    currentlyStage.innerHTML =
      '<article class="artifact-card artifact-card--clickable currently__card--watching" data-depth="-14" data-open-slug="' + cur.watching.slug + '" tabindex="0">' +
        '<span class="artifact-card__kicker">' + cur.watching.kicker + '</span>' +
        '<div class="artifact-card__media">' +
          '<img src="' + cur.watching.image + '" alt="' + cur.watching.title + '" loading="lazy" />' +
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
          '<button type="button" id="currently-note-btn" class="artifact-card__plus" aria-label="Expand full note">+</button>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card artifact-card--clickable currently__card--reading" data-depth="16" data-open-slug="' + cur.reading.slug + '" tabindex="0">' +
        '<span class="artifact-card__kicker">' + cur.reading.kicker + '</span>' +
        '<div class="artifact-card__media artifact-card__media--mono">' +
          '<img src="' + cur.reading.image + '" alt="' + cur.reading.title + '" loading="lazy" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.reading.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.reading.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--listening" data-depth="-20">' +
        '<span class="artifact-card__kicker">' + cur.listening.kicker + '</span>' +
        '<div class="audio-row">' +
          '<button type="button" id="listening-play-btn" class="audio-row__play" aria-label="Toggle audio placeholder">▶</button>' +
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
        openEntry(card.getAttribute("data-open-slug"));
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openEntry(card.getAttribute("data-open-slug"));
        }
      });
    });

    var noteBtn = document.getElementById("currently-note-btn");
    if (noteBtn) {
      noteBtn.addEventListener("click", openNoteModal);
    }

    var playBtn = document.getElementById("listening-play-btn");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        isPlaying = !isPlaying;
        playBtn.textContent = isPlaying ? "❚❚" : "▶";
      });
    }
  }

  // ------------------------------------------------------------------------
  // 04. Archive Filters, Staggered Reveals & Expanding Orbit Ring
  // ------------------------------------------------------------------------
  function initRevealObserver() {
    if (REDUCED_MOTION || !("IntersectionObserver" in window)) return;
    if (revealObserver) revealObserver.disconnect();

    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (item) {
          if (item.isIntersecting) {
            item.target.classList.add("is-visible");
            revealObserver.unobserve(item.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
  }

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
    initRevealObserver();

    contactGrid.innerHTML = entries
      .map(function (entry, i) {
        var mod = entry.category.toLowerCase();
        var revealClass = REDUCED_MOTION ? "" : " reveal";
        var delayMs = (i % 4) * 55;
        return (
          '<article class="sheet-card sheet-card--' + mod + revealClass + '" style="transition-delay:' + delayMs + 'ms" data-slug="' + entry.slug + '" tabindex="0">' +
            '<div class="sheet-card__media">' +
              '<img src="' + entry.cover + '" alt="' + entry.shortTitle + '" loading="lazy" />' +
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
      if (revealObserver) revealObserver.observe(card);
      card.addEventListener("click", function () {
        openEntry(card.getAttribute("data-slug"));
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openEntry(card.getAttribute("data-slug"));
        }
      });
    });
  }

  function updateOrbitCenter(entry, totalCount) {
    if (!entry) {
      orbitCenterTag.textContent = totalCount + (totalCount === 1 ? " entry" : " entries");
      orbitCenterTitle.textContent = "Archive";
      orbitCenterAction.textContent = "Hover a frame or scroll";
      orbitCenterAction.disabled = true;
      orbitCenterAction.onclick = null;
      return;
    }

    orbitCenterTag.textContent = entry.category + " · " + entry.year;
    orbitCenterTitle.textContent = entry.shortTitle;
    orbitCenterAction.textContent = "Open entry →";
    orbitCenterAction.disabled = false;
    orbitCenterAction.onclick = function () {
      openEntry(entry.slug);
    };
  }

  function buildOrbit(entries) {
    orbitRing.innerHTML = entries
      .map(function (entry) {
        var imgSrc = entry.orbitCover || entry.cover;
        return (
          '<button type="button" class="orbit-thumb" data-slug="' + entry.slug + '" aria-label="Preview ' + entry.shortTitle + '">' +
            '<img src="' + imgSrc + '" alt="' + entry.shortTitle + '" loading="lazy" />' +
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
        slug: slug,
        entry: entry,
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
        if (state.activeOrbitSlug === slug) {
          openEntry(slug);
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

  function renderArchive() {
    var entries = getFilteredEntries();
    archiveCount.textContent = entries.length + (entries.length === 1 ? " entry" : " entries");
    renderContactGrid(entries);
    buildOrbit(entries);
    if (REDUCED_MOTION) {
      renderOrbitFrame(0, 0);
    }
  }

  // ------------------------------------------------------------------------
  // 05. Unified 60fps Motion Engine (Expanding Orbit + Parallax + Progress)
  // ------------------------------------------------------------------------
  function computeRunwayProgress() {
    if (!orbitRunway || !orbitSticky || state.activeView !== "home") return 0;
    var rect = orbitRunway.getBoundingClientRect();
    var topbarH = topbar ? topbar.offsetHeight : 52;
    var travel = Math.max(1, orbitRunway.offsetHeight - orbitSticky.offsetHeight);
    var scrolledInto = topbarH - rect.top;
    return clamp(scrolledInto / travel, 0, 1);
  }

  function renderOrbitFrame(p, dt) {
    if (!orbitSticky || !orbitItems.length) return;
    var rect = orbitSticky.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var minDim = Math.min(rect.width, rect.height);
    var cx = rect.width / 2;
    var cy = rect.height / 2;
    var cornerDist = Math.hypot(cx, cy);

    // Spin smoothly decelerates to 0 while inspecting a hovered cover
    var isHovering = Boolean(state.activeOrbitSlug) && p < 0.55;
    var targetSpeed = isHovering || REDUCED_MOTION ? 0 : 1;
    spinSpeed += (targetSpeed - spinSpeed) * 0.08;

    // Steady, dramatic ring expansion across the entire scroll runway (zero dead gap)
    var expandT = REDUCED_MOTION ? 0 : clamp((p - 0.16) / 0.84, 0, 1);
    var expandEase = Math.pow(expandT, 1.45);
    spinAngle += (dt / 90000) * Math.PI * 2 * spinSpeed * (1 + expandEase * 1.1);

    // Radius grows from calm resting ring (0.37 * minDim) -> sweeping past corners right as Grid arrives
    var arriveT = REDUCED_MOTION ? 1 : clamp(p / 0.16, 0, 1);
    var restRadius = minDim * (0.34 + 0.04 * arriveT);
    var expandedRadius = cornerDist * 1.08;
    var radius = restRadius + (expandedRadius - restRadius) * expandEase;

    // Gentle fade only in the final 12% right as the Grid rises up
    var ringFade = REDUCED_MOTION ? 1 : 1 - clamp((p - 0.88) / 0.12, 0, 1);
    var expandScale = 1 + expandEase * 0.85;

    for (var i = 0; i < orbitItems.length; i++) {
      var it = orbitItems[i];
      var isActive = it.slug === state.activeOrbitSlug && p < 0.6;
      var targetHover = isActive ? 1.36 : 1;
      it.hoverScale += (targetHover - it.hoverScale) * 0.16;

      var a = it.baseAngle + spinAngle;
      var x = Math.sin(a) * radius;
      var y = -Math.cos(a) * radius;
      var w = Math.max(32, minDim * it.widthFactor);
      var totalScale = expandScale * it.hoverScale;

      var opacity = it.baseOpacity * ringFade;
      if (state.activeOrbitSlug && p < 0.6) {
        opacity = isActive ? ringFade : 0.24 * ringFade;
      }

      it.el.style.width = w.toFixed(1) + "px";
      it.el.style.opacity = opacity.toFixed(3);
      // Strictly upright (0deg rotation) as the ring expands outward
      it.el.style.transform =
        "translate3d(" +
        (cx + x).toFixed(1) + "px, " +
        (cy + y).toFixed(1) + "px, 0) translate(-50%, -50%) scale(" +
        totalScale.toFixed(3) + ")";
      it.el.classList.toggle("is-active", isActive);
    }

    // Center readout stays crisp while ring expands, fading cleanly right before Grid arrives
    var centerFade = REDUCED_MOTION ? 1 : 1 - clamp((p - 0.56) / 0.26, 0, 1);
    var centerScale = 1 - (1 - centerFade) * 0.06;
    orbitCenter.style.opacity = centerFade.toFixed(3);
    orbitCenter.style.transform =
      "translate(-50%, -50%) scale(" + centerScale.toFixed(3) + ")";
    orbitCenter.style.pointerEvents = centerFade > 0.2 ? "auto" : "none";

    // Sync Archive Grid/Orbit indicator buttons based on scroll position
    var inOrbitZone = p < 0.82 && orbitRunway.getBoundingClientRect().top <= window.innerHeight * 0.5;
    viewOrbitBtn.classList.toggle("is-active", inOrbitZone);
    viewGridBtn.classList.toggle("is-active", !inOrbitZone);
  }

  function renderCurrentlyParallax() {
    if (REDUCED_MOTION || state.activeView !== "home" || window.innerWidth <= 920) return;
    if (!currentlySection) return;

    var rect = currentlySection.getBoundingClientRect();
    var vh = window.innerHeight;
    if (rect.bottom < -120 || rect.top > vh + 120) return;

    // -1 (entering bottom) -> 0 (centered) -> +1 (leaving top)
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
      var targetP = computeRunwayProgress();
      orbitProgress += (targetP - orbitProgress) * (REDUCED_MOTION ? 1 : 0.14);
      if (Math.abs(targetP - orbitProgress) < 0.0005) orbitProgress = targetP;

      renderOrbitFrame(orbitProgress, dt);
      renderCurrentlyParallax();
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

  function showHome(scrollKey) {
    state.activeView = "home";
    state.activeEntrySlug = null;
    readerSection.hidden = true;
    aboutView.hidden = true;
    mainHeroWrap.hidden = false;
    mainSections.hidden = false;
    topbarCenter.textContent = DATA.editionLabel;

    history.replaceState(null, "", window.location.pathname);
    fitMasthead();

    if (scrollKey) {
      requestAnimationFrame(function () {
        scrollToSection(scrollKey);
      });
    } else {
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
    }
  }

  function openAbout() {
    state.activeView = "about";
    state.activeEntrySlug = null;
    if (window.location.hash !== "#about") {
      window.location.hash = "#about";
    }
    mainHeroWrap.hidden = true;
    mainSections.hidden = true;
    readerSection.hidden = true;
    aboutView.hidden = false;
    topbarCenter.textContent = "About";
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

    var linksHtml =
      entry.links && entry.links.length
        ? '<div class="reader__ext-links">' +
          entry.links
            .map(function (l) {
              return '<a href="' + l.href + '">' + l.label + "</a>";
            })
            .join("") +
          "</div>"
        : "";

    readerContent.innerHTML =
      '<button type="button" id="reader-back-btn" class="reader__back">← Archive</button>' +
      '<h1 class="reader__title">' + entry.title + '</h1>' +
      (entry.subtitle ? '<p class="reader__subtitle">' + entry.subtitle + '</p>' : '') +
      '<div class="reader__byline">' +
        entry.category + ' · ' + entry.creator + ', ' + entry.year + ' · Logged ' + entry.logged +
      '</div>' +

      (figuresHtml
        ? '<div class="reader__media' + (isSingleMedia ? " reader__media--single" : "") + '">' + figuresHtml + '</div>'
        : '') +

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

    topbarCenter.textContent = entry.category + ", " + entry.year;
  }

  function openEntry(slug) {
    state.activeView = "entry";
    state.activeEntrySlug = slug;
    if (window.location.hash !== "#entry/" + slug) {
      window.location.hash = "#entry/" + slug;
    }
    renderReader(slug);
    mainHeroWrap.hidden = true;
    mainSections.hidden = true;
    aboutView.hidden = true;
    readerSection.hidden = false;
    window.scrollTo(0, 0);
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
    if (state.activeView !== "home") {
      state.activeView = "home";
      state.activeEntrySlug = null;
      readerSection.hidden = true;
      aboutView.hidden = true;
      mainHeroWrap.hidden = false;
      mainSections.hidden = false;
      topbarCenter.textContent = DATA.editionLabel;
      fitMasthead();
    }
  }

  // ------------------------------------------------------------------------
  // 07. Animated Menu Overlay & Note Modal
  // ------------------------------------------------------------------------
  function openMenu() {
    menuOverlay.hidden = false;
    document.body.classList.add("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () {
      menuOverlay.classList.add("is-open");
    });
  }

  function closeMenu() {
    menuOverlay.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () {
      if (!menuOverlay.classList.contains("is-open")) {
        menuOverlay.hidden = true;
      }
    }, REDUCED_MOTION ? 0 : 280);
  }

  function openNoteModal() {
    noteModalTitle.textContent = DATA.currently.note.kicker + " · " + DATA.currently.note.date;
    noteModalBody.textContent = DATA.currently.note.full;
    noteModal.hidden = false;
    document.body.classList.add("is-locked");
    requestAnimationFrame(function () {
      noteModal.classList.add("is-open");
    });
  }

  function closeNoteModal() {
    noteModal.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    setTimeout(function () {
      if (!noteModal.classList.contains("is-open")) {
        noteModal.hidden = true;
      }
    }, REDUCED_MOTION ? 0 : 240);
  }

  function initMenu() {
    menuArchiveCount.textContent = String(DATA.entries.length);
    menuPreviewStats.textContent = DATA.entries.length + " entries · " + DATA.editionLabel;
    menuPreviewImg.src = DATA.menuPreviews.currently;

    menuOpenBtn.addEventListener("click", openMenu);
    menuCloseBtn.addEventListener("click", closeMenu);

    menuOverlay.querySelectorAll(".menu-list__link").forEach(function (link) {
      var key = link.getAttribute("data-menu-key");
      link.addEventListener("mouseenter", function () {
        if (DATA.menuPreviews[key] && menuPreviewImg.src !== DATA.menuPreviews[key]) {
          menuPreviewImg.style.opacity = "0.25";
          setTimeout(function () {
            menuPreviewImg.src = DATA.menuPreviews[key];
            menuPreviewImg.style.opacity = "1";
          }, 90);
        }
      });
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
      window.addEventListener("scroll", updateScrollProgress, { passive: true });
    }
  }

  function init() {
    renderHero();
    renderCurrently();
    renderFilters();
    renderArchive();
    initMenu();
    initBindings();
    handleHashRoute();

    fitMasthead();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitMasthead);
    }

    if (REDUCED_MOTION) {
      renderOrbitFrame(0, 0);
      updateScrollProgress();
    } else {
      lastFrameTime = performance.now();
      requestAnimationFrame(tick);
    }
  }

  init();
})();

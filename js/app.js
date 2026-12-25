/* ==========================================================================
   COVER STORY EDIT - Motion & UI Controller
   - Magazine covers that slide over each other, an accent colour that follows the focus
   - Continuous calm Orbit revolution + smooth hover deceleration
   - Scroll-driven Expanding Orbit Ring Portal -> Mixed-Ratio Archive Grid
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
    activeEntrySlug: null,
    listView: false
  };

  // DOM References
  var mainHeroWrap = document.getElementById("main-stream");
  var mainSections = document.getElementById("main-sections");
  var readerSection = document.getElementById("entry-reader");
  var readerContent = document.getElementById("reader-content");
  var aboutView = document.getElementById("about-view");

  var heroSection = document.getElementById("hero");
  var heroStage = document.getElementById("hero-stage");

  var topbar = document.getElementById("topbar");
  var topbarBrand = document.getElementById("topbar-brand");
  var topbarCenter = document.getElementById("topbar-center");
  var scrollProgressEl = document.getElementById("scroll-progress");

  var currentlySection = document.getElementById("currently");
  var currentlyStage = document.getElementById("currently-stage");

  var ghostWords = [document.getElementById("currently-word-top"), document.getElementById("currently-word-bottom")];
  var orbitDial = document.getElementById("orbit-dial");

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
  var viewListBtn = document.getElementById("view-list-btn");
  var archiveList = document.getElementById("archive-list");
  var listPeek = document.getElementById("list-peek");
  var siteFooter = document.querySelector(".site-footer");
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
  var issues = [];
  var crownEntry = null;
  var listEntry = null;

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
  // 01. Accent colour and type fitted to the page width
  // ------------------------------------------------------------------------
  var accentColor = "";

  function luminance(rgb) {
    var c = rgb.map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  // Lifts a dark colour just enough to read as type on black
  function onBlack(hex) {
    var rgb = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
    for (var n = 0; n < 30 && luminance(rgb) < 0.18; n++) {
      rgb = rgb.map(function (v) { return Math.min(255, v * 1.05 + 2); });
    }
    return "rgb(" + rgb.map(Math.round).join(",") + ")";
  }

  function setAccent(hex) {
    if (accentColor === hex) return;
    accentColor = hex;
    document.documentElement.style.setProperty("--accent", onBlack(hex));
  }

  function fitWidth(el, width) {
    if (!el || !width) return;
    el.style.fontSize = "100px";
    var w = el.getBoundingClientRect().width;
    if (w > 0) el.style.fontSize = ((width / w) * 99.4).toFixed(1) + "px";
  }

  function fitMasthead() {
    document.querySelectorAll(".mast, .fit").forEach(function (el) {
      var s = getComputedStyle(el.parentNode);
      fitWidth(el, el.parentNode.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight));
    });
  }

  function mastheadHtml() {
    var idx = 0;
    return "COVER STORY".split("").map(function (ch) {
      if (ch === " ") return '<span class="masthead-space">&nbsp;</span>';
      return '<span class="masthead-char-mask"><span class="masthead-char" style="--char-i:' + idx++ + '">' + ch + "</span></span>";
    }).join("");
  }

  var prefetchedUrls = {};
  function prefetchUrl(url) {
    if (!url || prefetchedUrls[url]) return;
    prefetchedUrls[url] = true;
    var img = new Image();
    img.decoding = "async";
    img.src = url;
  }

  function prefetchEntryMedia(slug) {
    var entry = findEntry(slug);
    if (!entry) return;
    if (entry.figures) {
      for (var i = 0; i < entry.figures.length; i++) {
        prefetchUrl(entry.figures[i].src);
      }
    }
  }

  // ------------------------------------------------------------------------
  // 02. Magazine covers: the cover story first, then the other story pages
  // ------------------------------------------------------------------------
  function renderHero() {
    var first = findEntry(DATA.coverStorySlug);
    var covers = [first].concat(DATA.entries.filter(function (e) {
      return e !== first && e.storyUrl && e.heroImage;
    })).slice(0, 4);

    heroSection.style.setProperty("--runs", (1 + (covers.length - 1) * 1.15 + (covers.length > 1 ? 0.15 : 0)).toFixed(2));
    heroStage.innerHTML = covers.map(function (e, i) {
      var vars = "--shade:" + (e.heroInk === "#000000" ? "255,255,255" : "0,0,0") + ";--marks:" + (e.heroInk === "#000000" ? "0,0,0" : "255,255,255") + ";--c:" + e.color + (e.heroFocus ? ";--focus:" + e.heroFocus : "");
      return (
        (i ? '<div class="issue__plate" style="' + vars + '"></div>' : "") +
        '<article class="issue" style="' + vars + '" data-slug="' + e.slug + '">' +
          '<div class="issue__art">' +
            '<div class="issue__move"><img src="' + (e.heroImage || e.cover) + '" alt="' + e.shortTitle + '" decoding="async"' + (i ? "" : ' fetchpriority="high"') + " /></div>" +
            '<div class="issue__mast" aria-hidden="true"><span class="mast">' + (i ? mastheadHtml().replace(/masthead-char"/g, 'masthead-still"') : mastheadHtml()) + "</span></div>" +
            (e.heroCutout ? '<div class="issue__move"><img src="' + e.heroCutout + '" alt="" decoding="async" /></div>' : "") +
          '<svg class="regmark" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4"/><path d="M7 0v14M0 7h14"/></svg><span class="inks" aria-hidden="true"><i style="background:#00a7d8"></i><i style="background:#e0218a"></i><i style="background:#ffd800"></i><i style="background:#111"></i></span>' +
            barcode("CSE " + ("0" + (i + 1)).slice(-2)) +
          "</div>" +
          '<div class="issue__band">' +
            '<h2 class="issue__title">' + e.title + "</h2>" +
            '<p class="issue__credit"><span>' + e.creator + ", " + e.year + "</span><span>" + glyph(e.category) + e.category + "</span></p>" +
            '<button type="button" class="issue__read" aria-label="Read entry: ' + e.shortTitle + '">Read entry</button>' +
            (i ? "" : '<p class="issue__descriptor">' + DATA.descriptor + "</p>") +
          "</div>" +
        "</article>"
      );
    }).join("") + (covers.length > 1
      ? '<div class="rack" role="group" aria-label="Covers">' + covers.map(function (e) {
          return '<button type="button" class="rack__btn" aria-label="Show cover: ' + e.shortTitle + '"><img src="' + (e.orbitCover || e.cover) + '" alt="" /></button>';
        }).join("") + "</div>"
      : "");

    var plates = heroStage.querySelectorAll(".issue__plate");
    var rack = heroStage.querySelectorAll(".rack__btn");
    heroStage.querySelectorAll(".issue").forEach(function (el, i) {
      issues.push({
        el: el, entry: covers[i], plate: i ? plates[i - 1] : null, btn: rack[i],
        read: el.querySelector(".issue__read"),
        mast: el.querySelector(".issue__mast"), moves: el.querySelectorAll(".issue__move")
      });
      el.addEventListener("click", function () { openEntry(covers[i].slug); });
    });
    rack.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        window.scrollTo({ top: i * 1.15 * heroStage.offsetHeight, behavior: REDUCED_MOTION ? "auto" : "smooth" });
      });
    });
  }

  var shownIssue = -1;
  function renderCovers() {
    if (state.activeView !== "home" || !issues.length) return;
    var h = heroStage.offsetHeight;
    var y = -heroSection.getBoundingClientRect().top;
    if (y > heroSection.offsetHeight) return;
    var top = 0;
    for (var i = 0; i < issues.length; i++) {
      var is = issues[i];
      var t = i ? clamp((y - (i - 1) * 1.15 * h - 0.15 * h) / h, 0, 1) : 1;
      if (REDUCED_MOTION) t = t >= 0.5 ? 1 : 0;
      if (t > 0.5) top = i;
      if (i) {
        // Flat colour arrives first, the printed picture follows it
        is.plate.style.clipPath = "inset(" + ((1 - clamp(t * 1.16, 0, 1)) * 100).toFixed(2) + "% 0 0 0)";
        is.el.style.clipPath = "inset(" + ((1 - clamp(t * 1.16 - 0.16, 0, 1)) * 100).toFixed(2) + "% 0 0 0)";
        is.el.style.visibility = is.plate.style.visibility = t > 0 ? "visible" : "hidden";
      }
      if (REDUCED_MOTION) continue;
      // Picture, title and figure sit at different depths and settle as the cover lands
      var enter = 1 - t;
      var leave = i === issues.length - 1 ? 0 : clamp((y - i * 1.15 * h - 0.15 * h) / h, 0, 1);
      is.moves[0].style.transform = "translate3d(0," + (enter * 9 - leave * 5).toFixed(2) + "%,0) scale(" + (1 + enter * 0.05).toFixed(3) + ")";
      is.mast.style.transform = "translate3d(0," + ((enter * 0.3 - leave * 0.05) * h).toFixed(1) + "px,0)";
      if (is.moves[1]) is.moves[1].style.transform = is.moves[0].style.transform;
    }
    if (top !== shownIssue) {
      shownIssue = top;
      issues.forEach(function (it, n) {
        if (it.btn) it.btn.classList.toggle("is-active", n === top);
        it.read.tabIndex = n === top ? 0 : -1;
      });
      topbar.style.setProperty("--cover-ink", issues[top].entry.heroInk || "#ffffff");
    }
  }

  // The accent: the colour of whatever is in focus right now
  function updateAccent() {
    if (state.activeView !== "home") {
      topbar.classList.remove("is-over-cover");
      return;
    }
    var vh = window.innerHeight;
    // See-through only while the covers are held in place, solid once they scroll away
    topbar.classList.toggle("is-over-cover", heroStage.getBoundingClientRect().top > -8);
    var active = null;
    if (siteFooter.getBoundingClientRect().top < vh) {
      active = swatchEntry || issues[0].entry;
    } else if (listEntry) {
      active = listEntry;
    } else if (orbitRunway.getBoundingClientRect().top < vh) {
      active = state.activeOrbitSlug && orbitProgress < 0.7 ? findEntry(state.activeOrbitSlug) : crownEntry;
    }
    if (active) setAccent(active.color);
  }

  // ------------------------------------------------------------------------
  // 03. Currently: cards dealt out of a stack, lit by their own colour
  // ------------------------------------------------------------------------
  var CARD_TILT = [-9, 6, 12, -5];
  var CARD_COLORS = [];

  function waveHtml(seed, progress) {
    var n = 0;
    for (var i = 0; i < seed.length; i++) n = (n * 31 + seed.charCodeAt(i)) | 0;
    var rand = mulberry32(n);
    var out = "";
    for (var b = 0; b < 54; b++) {
      var h = 0.16 + 0.84 * Math.pow(rand(), 1.4) * (0.45 + 0.55 * Math.sin((b / 54) * Math.PI));
      out += '<i style="--h:' + h.toFixed(2) + ";--n:" + ((b * 7) % 13) + '"' + ((b / 54) * 100 < progress ? ' class="is-done"' : "") + "></i>";
    }
    return out;
  }

  // Pick a card up and leave it somewhere else (mouse only, so it never fights with touch scrolling)
  function makeCardsMovable() {
    var top = 4;
    CARD_COLORS = [DATA.currently.watching.color, null, DATA.currently.reading.color, findEntry(DATA.currently.listening.slug).color];
    currentlyCards.forEach(function (card, i) {
      card.mx = card.my = card.vx = card.vy = 0;
      card.addEventListener("pointerenter", function () {
        if (CARD_COLORS[i]) setAccent(CARD_COLORS[i]);
      });
      card.addEventListener("pointerdown", function (e) {
        card.wasDragged = false;
        if (e.pointerType !== "mouse" || e.button || window.innerWidth <= 920 || e.target.closest("button")) return;
        var sx = e.clientX - card.mx;
        var sy = e.clientY - card.my;
        var x0 = e.clientX;
        var y0 = e.clientY;
        function move(ev) {
          if (!card.held && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          if (!card.held) {
            card.held = card.wasDragged = true;
            card.classList.add("is-held");
            card.style.zIndex = String(++top);
          }
          var nx = ev.clientX - sx;
          var ny = ev.clientY - sy;
          card.vx = (nx - card.mx) * 0.6 + card.vx * 0.4;
          card.vy = (ny - card.my) * 0.6 + card.vy * 0.4;
          card.mx = nx;
          card.my = ny;
          if (REDUCED_MOTION) card.style.transform = "translate(" + nx + "px," + ny + "px)";
        }
        function up() {
          card.held = false;
          card.classList.remove("is-held");
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
        }
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      });
      card.addEventListener("dragstart", function (e) { e.preventDefault(); });
    });

    currentlySection.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      torch = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    currentlySection.addEventListener("pointerleave", function () { torch = null; });
  }

  var torch = null;
  var light = { x: 0, y: 0 };

  function renderCurrentlyMotion() {
    if (REDUCED_MOTION || state.activeView !== "home") return;
    var vh = window.innerHeight;
    var rect = currentlySection.getBoundingClientRect();
    if (rect.bottom < -120 || rect.top > vh + 120) return;
    var wide = window.innerWidth > 920;
    var norm = clamp((rect.top + rect.height / 2 - vh / 2) / (vh * 0.75), -1, 1);

    // The light drifts across the letters by itself until the cursor takes it
    var goal = torch || { x: window.innerWidth * (0.5 - norm * 0.42), y: rect.top + rect.height * (0.5 - norm * 0.36) };
    light.x += (goal.x - light.x) * 0.12;
    light.y += (goal.y - light.y) * 0.12;
    ghostWords.forEach(function (w, i) {
      w.style.transform = "translate3d(" + (norm * (i ? 60 : -60)).toFixed(1) + "px,0,0)";
      var b = w.getBoundingClientRect();
      w.style.setProperty("--lx", (light.x - b.left).toFixed(0) + "px");
      w.style.setProperty("--ly", (light.y - b.top).toFixed(0) + "px");
    });

    var stageW = currentlyStage.offsetWidth;
    var stageTop = currentlyStage.getBoundingClientRect().top;
    currentlyCards.forEach(function (card, i) {
      if (!card.held && (card.vx || card.vy)) {
        card.mx += card.vx;
        card.my += card.vy;
        card.vx *= 0.9;
        card.vy *= 0.9;
        if (Math.abs(card.vx) + Math.abs(card.vy) < 0.1) card.vx = card.vy = 0;
      }
      var tilt = CARD_TILT[i];
      if (wide) {
        // Dealt from one stack into place as the section arrives
        var t = 1 - smoothstep(vh * 0.92, vh * (0.2 + i * 0.035), stageTop);
        t = 1 - t;
        t = 1 - Math.pow(1 - t, 2);
        var back = 1 - t;
        var dx = (stageW * 0.5 - (card.offsetLeft + card.offsetWidth / 2)) * back;
        var dy = (250 - (card.offsetTop + card.offsetHeight / 2)) * back;
        var depth = parseFloat(card.getAttribute("data-depth")) || 0;
        var lean = clamp(card.vx * 0.35, -9, 9);
        card.style.transform = "translate3d(" + (dx + card.mx).toFixed(1) + "px," + (dy + norm * depth * 2 + card.my).toFixed(1) + "px,0) rotate(" + (tilt * back + lean).toFixed(2) + "deg)";
      } else {
        var y = card.offsetTop + stageTop;
        var k = 1 - smoothstep(vh, vh * 0.62, y);
        card.style.transform = "translate3d(0," + (k * 70).toFixed(1) + "px,0) rotate(" + (tilt * 0.6 * k).toFixed(2) + "deg)";
      }
    });
  }

  function renderCurrently() {
    var cur = DATA.currently;
    var isPlaying = false;
    currentlyStage.innerHTML =
      '<article class="artifact-card artifact-card--clickable currently__card--watching" style="--own:' + onBlack(cur.watching.color) + '" data-depth="-14" data-open-slug="' + cur.watching.slug + '" role="button" tabindex="0" aria-label="Open ' + cur.watching.title + ' (' + cur.watching.kicker + ')">' +
        '<span class="artifact-card__kicker">' + cur.watching.kicker + '</span>' +
        '<div class="artifact-card__media">' +
          '<img src="' + cur.watching.image + '" alt="' + cur.watching.title + '" loading="eager" decoding="async" draggable="false" /><span class="perfs" aria-hidden="true"></span>' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.watching.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.watching.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--note" style="--own:#8a8a8a" data-depth="12">' +
        '<span class="artifact-card__kicker">' + cur.note.kicker + '</span>' +
        '<p class="currently__note-text">' + cur.note.preview + '</p>' +
        '<div>' +
          '<button type="button" id="currently-note-btn" class="artifact-card__plus" aria-label="Expand full note"><svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><line x1="5" y1="1" x2="5" y2="9"/><line x1="1" y1="5" x2="9" y2="5"/></svg></button>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card artifact-card--clickable currently__card--reading" style="--own:' + onBlack(cur.reading.color) + '" data-depth="16" data-open-slug="' + cur.reading.slug + '" role="button" tabindex="0" aria-label="Open ' + cur.reading.title + ' (' + cur.reading.kicker + ')">' +
        '<span class="ribbon" aria-hidden="true"></span>' +
        '<span class="artifact-card__kicker">' + cur.reading.kicker + '</span>' +
        '<div class="artifact-card__media artifact-card__media--mono">' +
          '<img src="' + cur.reading.image + '" alt="' + cur.reading.title + '" loading="eager" decoding="async" draggable="false" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.reading.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.reading.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--listening" style="--own:' + onBlack(findEntry(cur.listening.slug).color) + '" data-depth="-20">' +
        '<span class="artifact-card__kicker">' + cur.listening.kicker + '</span>' +
        '<div class="audio-row">' +
          '<button type="button" id="listening-play-btn" class="audio-row__play" aria-label="Toggle listening indicator" aria-pressed="false"><svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><polygon points="2,1 9,5 2,9"/></svg></button>' +
          '<div class="audio-row__main">' +
            '<div class="wave" aria-hidden="true">' + waveHtml(cur.listening.track, cur.listening.progress) + '</div>' +
            '<a href="#entry/' + cur.listening.slug + '" class="audio-row__track">' + cur.listening.artist + ' <span>- ' + cur.listening.track + '</span></a>' +
          '</div>' +
          '<span class="audio-row__time">' + cur.listening.duration + '</span>' +
        '</div>' +
      '</article>';

    currentlyCards = Array.prototype.slice.call(
      currentlyStage.querySelectorAll(".artifact-card")
    );

    currentlyStage.querySelectorAll("[data-open-slug]").forEach(function (card) {
      var slug = card.getAttribute("data-open-slug");
      card.addEventListener("pointerenter", function () {
        prefetchEntryMedia(slug);
      }, { passive: true });
      card.addEventListener("click", function () {
        if (card.wasDragged) return;
        openEntry(slug);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openEntry(slug);
        }
      });
    });

    var listeningTrack = currentlyStage.querySelector(".audio-row__track");
    if (listeningTrack) {
      listeningTrack.addEventListener("pointerenter", function () {
        prefetchEntryMedia(cur.listening.slug);
      }, { passive: true });
      listeningTrack.addEventListener("click", function (e) {
        e.preventDefault();
        openEntry(cur.listening.slug);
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
        currentlyStage.querySelector(".wave").classList.toggle("is-on", isPlaying);
      });
    }
    makeCardsMovable();
  }

  // ------------------------------------------------------------------------
  // 03b. Trinkets
  // ------------------------------------------------------------------------
  var GLYPHS = {
    Films: '<rect x="1" y="2" width="10" height="8"/><path d="M3.4 2v8M8.6 2v8M1 4.7h2.4M1 7.3h2.4M8.6 4.7H11M8.6 7.3H11"/>',
    Music: '<circle cx="6" cy="6" r="5"/><circle cx="6" cy="6" r="1.4"/><path d="M6 1v2.2"/>',
    Reading: '<path d="M6 3C4.5 1.9 2.8 1.8 1 2v7.6c1.800-.2 3.500-.1 5 1 1.500-1.100 3.200-1.200 5-1V2C9.200 1.800 7.500 1.900 6 3zM6 3v7.600"/>',
    Oddities: '<path d="M6 .8v10.400M.8 6h10.400M2.900 2.900l6.200 6.200M9.100 2.900L2.900 9.100"/>'
  };

  function glyph(category) {
    return '<svg class="glyph glyph--' + category.toLowerCase() + '" viewBox="0 0 12 12" aria-hidden="true">' + (GLYPHS[category] || GLYPHS.Oddities) + "</svg>";
  }

  // A real, scannable Code 128 barcode
  var C128 = "212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232";
  function barcode(text) {
    var codes = [104];
    var sum = 104;
    for (var i = 0; i < text.length; i++) {
      var v = text.charCodeAt(i) - 32;
      codes.push(v);
      sum += v * (i + 1);
    }
    codes.push(sum % 103);
    var bars = codes.map(function (c) { return C128.substr(c * 6, 6); }).join("") + "2331112";
    var x = 0;
    var d = "";
    for (var b = 0; b < bars.length; b++) {
      var w = +bars[b];
      if (b % 2 === 0) d += "M" + x + " 0h" + w + "v10h-" + w + "z";
      x += w;
    }
    return '<div class="barcode" aria-hidden="true"><svg viewBox="0 0 ' + x + ' 10" preserveAspectRatio="none" shape-rendering="crispEdges"><path d="' + d + '"/></svg>' + text + "</div>";
  }

  // Tonight's moon, worked out from a known new moon
  function moonSvg() {
    var age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) / 29.530588;
    var lit = Math.round((1 - Math.cos(age * 2 * Math.PI)) * 50);
    var rx = Math.abs(Math.cos(age * 2 * Math.PI)) * 5;
    var waxing = age < 0.5;
    var crescent = lit < 50;
    var path = "M6 1A5 5 0 0 " + (waxing ? 1 : 0) + " 6 11A" + rx.toFixed(2) + " 5 0 0 " + ((waxing ? crescent : !crescent) ? 0 : 1) + " 6 1z";
    return '<svg class="moon" viewBox="0 0 12 12" role="img" aria-label="Moon tonight, ' + lit + '% lit"><title>Moon tonight, ' + lit + '% lit</title><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width=".6" opacity=".6"/><path d="' + path + '" fill="currentColor"/></svg>';
  }

  function setEdition() {
    topbarCenter.innerHTML = DATA.editionLabel + moonSvg();
  }

  function renderSwatches() {
    var nav = document.getElementById("swatches");
    var name = document.getElementById("swatch-name");
    nav.innerHTML = DATA.entries.map(function (e) {
      return '<a href="#entry/' + e.slug + '" data-slug="' + e.slug + '" aria-label="' + e.shortTitle + '"><i style="background:' + e.color + '"></i></a>';
    }).join("");
    nav.querySelectorAll("a").forEach(function (a) {
      var entry = findEntry(a.getAttribute("data-slug"));
      function on() { swatchEntry = entry; name.textContent = entry.shortTitle; }
      function off() { swatchEntry = null; name.textContent = ""; }
      a.addEventListener("mouseenter", on);
      a.addEventListener("focus", on);
      a.addEventListener("mouseleave", off);
      a.addEventListener("blur", off);
      a.addEventListener("click", function (e) { e.preventDefault(); off(); openEntry(entry.slug); });
    });
  }
  var swatchEntry = null;

  function drawDial() {
    var d = "";
    for (var i = 0; i < 120; i++) {
      var a = (i / 120) * Math.PI * 2;
      var r2 = i % 10 ? 101.6 : 103.6;
      d += "M" + (Math.sin(a) * 100).toFixed(2) + " " + (-Math.cos(a) * 100).toFixed(2) + "L" + (Math.sin(a) * r2).toFixed(2) + " " + (-Math.cos(a) * r2).toFixed(2);
    }
    orbitDial.setAttribute("viewBox", "-105 -105 210 210");
    orbitDial.innerHTML = '<g><path d="' + d + '" stroke-width=".35"/></g><path d="M0 -106.500l-1.700 -3.400h3.400z" fill="#fff" stroke="none"/>';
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
              '<span class="sheet-card__tag">' + glyph(entry.category) + entry.category + ', ' + entry.year + '</span>' +
            '</div>' +
          '</article>'
        );
      })
      .join("");

    contactGrid.querySelectorAll(".sheet-card").forEach(function (card) {
      var slug = card.getAttribute("data-slug");
      card.addEventListener("pointerenter", function () {
        prefetchEntryMedia(slug);
      }, { passive: true });
      card.addEventListener("click", function () {
        openEntry(slug);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openEntry(slug);
        }
      });
    });
  }

  function renderArchiveList(entries) {
    archiveList.innerHTML = entries.map(function (e) {
      return '<li><a href="#entry/' + e.slug + '" data-slug="' + e.slug + '"><b>' + e.shortTitle + "</b><span>" + e.creator + "</span><span>" + glyph(e.category) + e.category + "</span><span>" + e.year + "</span></a></li>";
    }).join("");
    archiveList.querySelectorAll("a").forEach(function (a) {
      var entry = findEntry(a.getAttribute("data-slug"));
      function on() {
        listEntry = entry;
        listPeek.src = entry.orbitCover || entry.cover;
        listPeek.classList.add("is-on");
        if (REDUCED_MOTION) updateAccent();
      }
      a.addEventListener("mouseenter", on);
      a.addEventListener("focus", on);
      a.addEventListener("blur", clearPeek);
      a.addEventListener("click", function (e) {
        e.preventDefault();
        clearPeek();
        openEntry(entry.slug);
      });
    });
  }

  function clearPeek() {
    listEntry = null;
    listPeek.classList.remove("is-on");
    if (REDUCED_MOTION) updateAccent();
  }

  function setListView(on) {
    state.listView = on;
    contactGrid.hidden = on;
    archiveList.hidden = !on;
    clearPeek();
    syncOrbitTargets(getFilteredEntries());
    syncViewSwitch(false);
  }

  function syncViewSwitch(inOrbit) {
    viewOrbitBtn.classList.toggle("is-active", inOrbit);
    viewGridBtn.classList.toggle("is-active", !inOrbit && !state.listView);
    viewListBtn.classList.toggle("is-active", !inOrbit && state.listView);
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
      openEntry(entry.slug);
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
        prefetchEntryMedia(slug);
      });

      btn.addEventListener("focus", function () {
        state.activeOrbitSlug = slug;
        updateOrbitCenter(entry, entries.length);
        prefetchEntryMedia(slug);
      });

      btn.addEventListener("click", function () {
        if (orbitProgress > 0.32 || state.activeOrbitSlug === slug) {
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

  function syncOrbitTargets(filteredEntries) {
    var gridOrder = {};
    for (var i = 0; i < filteredEntries.length; i++) {
      gridOrder[filteredEntries[i].slug] = i;
    }
    for (var j = 0; j < orbitItems.length; j++) {
      var it = orbitItems[j];
      var match = !state.listView && Object.prototype.hasOwnProperty.call(gridOrder, it.slug);
      it.gridIndex = match ? gridOrder[it.slug] : -1;
      it.targetEl = match
        ? contactGrid.querySelector('[data-target-slug="' + it.slug + '"]')
        : null;
    }
  }

  // The grid packs tall and wide cards out of order, so the wheel follows what the eye sees:
  // its first cards are the ones in the top row, left to right.
  function matchWheelToGrid() {
    if (state.category !== "All" || state.listView || state.activeView !== "home") return;
    var seen = orbitItems.filter(function (it) { return it.targetEl; }).map(function (it) {
      var r = it.targetEl.getBoundingClientRect();
      return { it: it, x: r.left, y: r.bottom };
    });
    if (!seen.length || !seen[0].y) return;
    seen.sort(function (a, b) { return Math.abs(a.y - b.y) > 60 ? a.y - b.y : a.x - b.x; });
    seen.forEach(function (s, i) {
      s.it.gridIndex = s.it.index = i;
      s.it.baseAngle = (i / seen.length) * Math.PI * 2;
    });
  }

  function renderArchive() {
    var entries = getFilteredEntries();
    archiveCount.textContent = entries.length + (entries.length === 1 ? " entry" : " entries");
    renderContactGrid(entries);
    renderArchiveList(entries);
    if (!orbitItems.length) {
      buildOrbit(DATA.entries);
    }
    syncOrbitTargets(entries);
    matchWheelToGrid();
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
      syncViewSwitch(false);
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
    var scrubT = REDUCED_MOTION ? 0 : smoothstep(0.4, 0.74, p);
    var morphGlobal = REDUCED_MOTION ? 0 : smoothstep(0.75, 0.985, p);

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
      var cardMorph = REDUCED_MOTION ? 0 : smoothstep(0.75 + stagger, 0.955 + stagger * 0.25, p);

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
        filterExitT = smoothstep(0.73 + wingDelay, 0.88 + wingDelay * 0.6, p);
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
      var brightVal = (fanBright + (1 - fanBright) * (isMatched ? cardMorph : 0)).toFixed(2);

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

    var dialR = (restRadius + minDim * 0.075) * (radius / restRadius);
    orbitDial.style.width = orbitDial.style.height = (dialR * 2.1).toFixed(1) + "px";
    orbitDial.style.transform = "translate(-50%,-50%) translateY(" + (cy - rect.height / 2).toFixed(1) + "px)";
    orbitDial.style.opacity = (0.42 * (1 - smoothstep(0.12, 0.3, p))).toFixed(3);
    orbitDial.firstChild.setAttribute("transform", "rotate(" + ((wheelOffset * 180) / Math.PI).toFixed(2) + ")");

    crownEntry = crownItem ? crownItem.entry : null;

    // Center "Archive" text fades cleanly out before the zoomed arc rises
    var centerFade = 1 - smoothstep(0.08, 0.22, p);
    var centerScale = 1 - (1 - centerFade) * 0.06;
    orbitCenter.style.opacity = centerFade.toFixed(3);
    orbitCenter.style.transform =
      "translate(-50%, -50%) scale(" + centerScale.toFixed(3) + ")";
    orbitCenter.style.pointerEvents = centerFade > 0.2 ? "auto" : "none";

    // Crown caption shows during radial fan stage, fades cleanly out as cards morph into Grid
    if (orbitCrownCaption && crownItem) {
      var captionShow = smoothstep(0.36, 0.48, p) * (1 - smoothstep(0.73, 0.8, p));
      var activeDisplay = state.activeOrbitSlug ? findEntry(state.activeOrbitSlug) : crownItem.entry;
      orbitCrownTitle.textContent = activeDisplay.shortTitle;
      orbitCrownTitle.style.color = onBlack(activeDisplay.color);
      orbitCrownMeta.textContent = activeDisplay.category + " · " + activeDisplay.year + " · Click to read";
      orbitCrownCaption.style.opacity = captionShow.toFixed(3);
      orbitCrownCaption.style.transform =
        "translate3d(-50%, " + ((1 - captionShow) * 8).toFixed(1) + "px, 0)";
    }

    // Grid chrome (filter bar + card titles) fades in right as the morphing photos straighten & lock in
    archiveGridAnchor.style.setProperty("--grid-chrome-opacity", chromeOpacityEarly.toFixed(3));

    var inOrbitZone = p < 0.85 && orbitRunway.getBoundingClientRect().top <= window.innerHeight * 0.5;
    syncViewSwitch(inOrbitZone);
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
      renderCovers();
      renderCurrentlyMotion();
      updateTopbarNavActive();
    }

    updateAccent();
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

  var savedHomeScrollY = null;

  function showHome(scrollKey) {
    var returningFromReader = state.activeView === "entry" || state.activeView === "about";
    var savedY = savedHomeScrollY;
    savedHomeScrollY = null;

    state.activeView = "home";
    state.activeEntrySlug = null;
    readerSection.hidden = true;
    aboutView.hidden = true;
    mainHeroWrap.hidden = false;
    mainSections.hidden = false;
    setEdition();
    document.title = DEFAULT_TITLE;

    history.replaceState(null, "", window.location.pathname);
    fitMasthead();

    if (scrollKey === "restore" && savedY !== null) {
      window.scrollTo({ top: savedY, behavior: "auto" });
      var prog = computeRunwayProgress();
      orbitProgress = prog.pastEnd ? 1 : prog.p;
      renderOrbitFrame(orbitProgress, 0);
      renderCovers();
      renderCurrentlyMotion();
      updateTopbarNavActive();
      updateScrollProgress();
      return;
    }

    if (scrollKey) {
      if (returningFromReader) {
        var topbarH = topbar ? topbar.offsetHeight : 52;
        var destY = 0;
        if (scrollKey === "currently") {
          destY = Math.max(0, getDocTop(currentlySection) - topbarH);
        } else if (scrollKey === "orbit") {
          var travel = Math.max(0, orbitRunway.offsetHeight - orbitSticky.offsetHeight);
          destY = Math.max(0, getDocTop(orbitRunway) - topbarH + travel * 0.14);
        } else if (scrollKey === "grid") {
          destY = Math.max(0, getDocTop(archiveGridAnchor) - topbarH);
        }
        window.scrollTo({ top: destY, behavior: "auto" });
        var progDest = computeRunwayProgress();
        orbitProgress = progDest.pastEnd ? 1 : progDest.p;
        renderOrbitFrame(orbitProgress, 0);
        renderCovers();
        renderCurrentlyMotion();
        updateTopbarNavActive();
        updateScrollProgress();
      } else {
        requestAnimationFrame(function () {
          scrollToSection(scrollKey);
        });
      }
    } else {
      window.scrollTo({ top: 0, behavior: returningFromReader || REDUCED_MOTION ? "auto" : "smooth" });
      var progTop = computeRunwayProgress();
      orbitProgress = progTop.pastEnd ? 1 : progTop.p;
      renderOrbitFrame(orbitProgress, 0);
      updateTopbarNavActive();
      updateScrollProgress();
    }
  }

  function renderAbout() {
    if (!DATA.about) return;
    var titleEl = document.getElementById("about-view-title");
    var bodyEl = document.getElementById("about-view-body");
    if (titleEl && DATA.about.title) {
      titleEl.textContent = DATA.about.title;
    }
    if (bodyEl && Array.isArray(DATA.about.body) && DATA.about.body.length) {
      bodyEl.innerHTML = DATA.about.body.join("");
    }
  }

  function openAbout() {
    if (state.activeView === "home") {
      savedHomeScrollY = window.scrollY;
    }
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
    document.title = "About · COVER STORY";
    setTopbarActive("about");
    updateAccent();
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
            '<img src="' + fig.src + '" alt="' + entry.shortTitle + '" loading="eager" decoding="async" />' +
            '<figcaption class="reader__figcaption">' + fig.caption + '</figcaption>' +
          '</figure>'
        );
      })
      .join("");

    var bodyHtml = (entry.body || []).join("");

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
      '<h1 class="reader__title">' + entry.title + '</h1>' +
      (entry.subtitle ? '<p class="reader__subtitle">' + entry.subtitle + '</p>' : '') +
      '<div class="reader__byline">' + bylineParts.join(" · ") + '</div>' +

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
        showHome(savedHomeScrollY !== null ? "restore" : "grid");
      });
    }

    var nextLink = readerContent.querySelector(".reader__next");
    if (nextLink) {
      nextLink.addEventListener("pointerenter", function () {
        prefetchEntryMedia(nextEntry.slug);
      }, { passive: true });
      nextLink.addEventListener("click", function (e) {
        e.preventDefault();
        openEntry(nextEntry.slug);
      });
    }

    readerContent.querySelectorAll('[data-placeholder-link="true"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
      });
    });

    topbarCenter.textContent = entry.category + ", " + entry.year;
    document.title = entry.shortTitle + " · COVER STORY";
  }

  function openEntry(slug) {
    var targetEntry = findEntry(slug);
    // findEntry falls back to the newest entry; an unknown link goes to the archive instead.
    if (!targetEntry || targetEntry.slug !== slug) {
      showHome("grid");
      return;
    }
    if (targetEntry.storyUrl) {
      window.location.href = targetEntry.storyUrl;
      return;
    }

    if (state.activeView === "home") {
      savedHomeScrollY = window.scrollY;
    }

    state.activeView = "entry";
    state.activeEntrySlug = slug;
    if (window.location.hash !== "#entry/" + slug) {
      history.pushState(null, "", "#entry/" + slug);
    }

    renderReader(slug);
    mainHeroWrap.hidden = true;
    mainSections.hidden = true;
    aboutView.hidden = true;
    readerSection.hidden = false;
    setTopbarActive("grid");
    updateAccent();
    window.scrollTo(0, 0);
    updateScrollProgress();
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
      showHome(savedHomeScrollY !== null ? "restore" : null);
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
      setListView(false);
      scrollToSection("grid");
    });

    viewListBtn.addEventListener("click", function () {
      setListView(true);
      scrollToSection("grid");
    });

    archiveList.addEventListener("mouseleave", clearPeek);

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
      matchWheelToGrid();
      if (REDUCED_MOTION) renderOrbitFrame(0, 0);
    });

    if (REDUCED_MOTION) {
      window.addEventListener(
        "scroll",
        function () {
          updateScrollProgress();
          updateTopbarNavActive();
          renderCovers();
          updateAccent();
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
    for (var f = 0; f < maxArchivePreload; f++) {
      var figs = DATA.entries[f].figures;
      if (figs && figs.length) {
        for (var j = 0; j < figs.length; j++) {
          pushUrl(figs[j].src);
        }
      }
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
    var heroPromise = waitForImageDecode(heroStage.querySelector("img"));

    Promise.all([fontsPromise, heroPromise]).then(function () {
      clearTimeout(fallback);
      fire();
    });
  }

  function init() {
    renderHero();
    renderCurrently();
    renderAbout();
    setEdition();
    renderSwatches();
    drawDial();
    renderFilters();
    renderArchive();
    initMenu();
    initBindings();
    handleHashRoute();

    fitMasthead();
    if (document.fonts) {
      // Fonts can arrive after the first measurement
      document.fonts.ready.then(fitMasthead);
      document.fonts.addEventListener("loadingdone", fitMasthead);
    }
    releaseHeroIntro();

    if (REDUCED_MOTION) {
      renderOrbitFrame(0, 0);
      updateScrollProgress();
      updateTopbarNavActive();
      renderCovers();
      updateAccent();
    } else {
      lastFrameTime = performance.now();
      requestAnimationFrame(tick);
    }
  }

  init();
})();

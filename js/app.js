/* ==========================================================================
   COVER STORY EDIT — Phase 1 UI Controller (De-AI Editorial Build)
   Handles masthead edge-to-edge fit, borderless mixed-ratio archive,
   upright Orbit layout, Menu Overlay, Entry Reader, and About view.
   ========================================================================== */

(function () {
  "use strict";

  var DATA = window.COVER_STORY_DATA;
  if (!DATA) return;

  var CATEGORIES = ["All", "Film", "Music", "Reading", "Culture", "Notes"];

  var state = {
    category: "All",
    viewMode: "grid",
    activeOrbitSlug: null,
    activeView: "home", // "home" | "entry" | "about"
    activeEntrySlug: null
  };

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

  var topbarBrand = document.getElementById("topbar-brand");
  var topbarCenter = document.getElementById("topbar-center");

  var currentlyStage = document.getElementById("currently-stage");
  var archiveFilters = document.getElementById("archive-filters");
  var archiveCount = document.getElementById("archive-count");
  var contactGrid = document.getElementById("contact-grid");
  var orbitView = document.getElementById("orbit-view");
  var orbitRing = document.getElementById("orbit-ring");
  var orbitCenterTag = document.getElementById("orbit-center-tag");
  var orbitCenterTitle = document.getElementById("orbit-center-title");
  var orbitCenterAction = document.getElementById("orbit-center-action");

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
      '<article class="artifact-card artifact-card--clickable currently__card--watching" data-open-slug="' + cur.watching.slug + '" tabindex="0">' +
        '<span class="artifact-card__kicker">' + cur.watching.kicker + '</span>' +
        '<div class="artifact-card__media">' +
          '<img src="' + cur.watching.image + '" alt="' + cur.watching.title + '" loading="lazy" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.watching.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.watching.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--note">' +
        '<span class="artifact-card__kicker">' + cur.note.kicker + '</span>' +
        '<p class="currently__note-text">' + cur.note.preview + '</p>' +
        '<div>' +
          '<button type="button" id="currently-note-btn" class="artifact-card__plus" aria-label="Expand full note">+</button>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card artifact-card--clickable currently__card--reading" data-open-slug="' + cur.reading.slug + '" tabindex="0">' +
        '<span class="artifact-card__kicker">' + cur.reading.kicker + '</span>' +
        '<div class="artifact-card__media artifact-card__media--mono">' +
          '<img src="' + cur.reading.image + '" alt="' + cur.reading.title + '" loading="lazy" />' +
        '</div>' +
        '<div class="artifact-card__footer">' +
          '<span class="artifact-card__title">' + cur.reading.title + '</span>' +
          '<span class="artifact-card__meta">' + cur.reading.meta + '</span>' +
        '</div>' +
      '</article>' +

      '<article class="artifact-card currently__card--listening">' +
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
  // 04. Archive Filters, Mixed-Ratio Borderless Grid & Static Upright Orbit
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
    contactGrid.innerHTML = entries
      .map(function (entry) {
        var mod = entry.category.toLowerCase();
        return (
          '<article class="sheet-card sheet-card--' + mod + '" data-slug="' + entry.slug + '" tabindex="0">' +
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
      orbitCenterTitle.textContent = "Cover Story";
      orbitCenterAction.textContent = "Hover or select a frame";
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

  function layoutOrbit(entries) {
    var rect = orbitView.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var minDim = Math.min(rect.width, rect.height);
    var radius = minDim * 0.39;
    var cx = rect.width / 2;
    var cy = rect.height / 2;

    var rand = mulberry32(20260717);
    var buttons = orbitRing.querySelectorAll(".orbit-thumb");
    var count = buttons.length;

    buttons.forEach(function (btn, i) {
      var angle = (i / Math.max(count, 1)) * Math.PI * 2;
      var widthFactor = 0.052 + rand() * 0.025;
      var baseOpacity = 0.75 + rand() * 0.25;
      var slug = btn.getAttribute("data-slug");
      var isActive = slug === state.activeOrbitSlug;

      var x = Math.sin(angle) * radius;
      var y = -Math.cos(angle) * radius;
      var width = Math.max(32, minDim * widthFactor);
      var scale = isActive ? 1.36 : 1;

      btn.style.width = width.toFixed(1) + "px";
      btn.style.opacity = baseOpacity.toFixed(2);
      btn.style.transform =
        "translate(-50%, -50%) translate(" +
        (cx + x).toFixed(1) + "px, " +
        (cy + y).toFixed(1) + "px) scale(" + scale + ")";

      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-dimmed", Boolean(state.activeOrbitSlug && !isActive));
    });
  }

  function renderOrbit(entries) {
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

    orbitRing.querySelectorAll(".orbit-thumb").forEach(function (btn) {
      var slug = btn.getAttribute("data-slug");
      var entry = findEntry(slug);

      btn.addEventListener("mouseenter", function () {
        state.activeOrbitSlug = slug;
        layoutOrbit(entries);
        updateOrbitCenter(entry, entries.length);
      });

      btn.addEventListener("focus", function () {
        state.activeOrbitSlug = slug;
        layoutOrbit(entries);
        updateOrbitCenter(entry, entries.length);
      });

      btn.addEventListener("click", function () {
        if (state.activeOrbitSlug === slug) {
          openEntry(slug);
        } else {
          state.activeOrbitSlug = slug;
          layoutOrbit(entries);
          updateOrbitCenter(entry, entries.length);
        }
      });
    });

    orbitRing.onmouseleave = function () {
      state.activeOrbitSlug = null;
      layoutOrbit(entries);
      updateOrbitCenter(null, entries.length);
    };

    updateOrbitCenter(null, entries.length);
    layoutOrbit(entries);
  }

  function setArchiveView(mode) {
    state.viewMode = mode === "orbit" ? "orbit" : "grid";
    var isOrbit = state.viewMode === "orbit";

    contactGrid.hidden = isOrbit;
    orbitView.hidden = !isOrbit;

    viewGridBtn.classList.toggle("is-active", !isOrbit);
    viewGridBtn.setAttribute("aria-pressed", String(!isOrbit));
    viewOrbitBtn.classList.toggle("is-active", isOrbit);
    viewOrbitBtn.setAttribute("aria-pressed", String(isOrbit));

    if (isOrbit) {
      layoutOrbit(getFilteredEntries());
    }
  }

  function renderArchive() {
    var entries = getFilteredEntries();
    archiveCount.textContent = entries.length + (entries.length === 1 ? " entry" : " entries");
    renderContactGrid(entries);
    renderOrbit(entries);
    setArchiveView(state.viewMode);
  }

  // ------------------------------------------------------------------------
  // 05. View Switching: Home Stream, Entry Reader, Dedicated About View
  // ------------------------------------------------------------------------
  function showHome(scrollTargetId) {
    state.activeView = "home";
    state.activeEntrySlug = null;
    readerSection.hidden = true;
    aboutView.hidden = true;
    mainHeroWrap.hidden = false;
    mainSections.hidden = false;
    topbarCenter.textContent = DATA.editionLabel;

    if (scrollTargetId) {
      if (window.location.hash !== "#" + scrollTargetId) {
        window.location.hash = "#" + scrollTargetId;
      }
      var el = document.getElementById(scrollTargetId);
      if (el) el.scrollIntoView();
    } else {
      history.replaceState(null, "", window.location.pathname);
      window.scrollTo(0, 0);
    }

    fitMasthead();
    if (state.viewMode === "orbit") {
      layoutOrbit(getFilteredEntries());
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
        showHome("archive");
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
      if (state.viewMode === "orbit") {
        layoutOrbit(getFilteredEntries());
      }
    }
  }

  // ------------------------------------------------------------------------
  // 06. Full-Screen Menu Overlay & Note Overlay
  // ------------------------------------------------------------------------
  function openMenu() {
    menuOverlay.hidden = false;
    document.body.classList.add("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    menuOverlay.hidden = true;
    document.body.classList.remove("is-locked");
    menuOpenBtn.setAttribute("aria-expanded", "false");
  }

  function openNoteModal() {
    noteModalTitle.textContent = DATA.currently.note.kicker + " · " + DATA.currently.note.date;
    noteModalBody.textContent = DATA.currently.note.full;
    noteModal.hidden = false;
    document.body.classList.add("is-locked");
  }

  function closeNoteModal() {
    noteModal.hidden = true;
    document.body.classList.remove("is-locked");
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
        if (DATA.menuPreviews[key]) {
          menuPreviewImg.src = DATA.menuPreviews[key];
        }
      });
      link.addEventListener("click", function () {
        var view = link.getAttribute("data-set-view");
        if (view) setArchiveView(view);
        closeMenu();
        if (link.hasAttribute("data-open-about")) {
          openAbout();
          return;
        }
        var href = link.getAttribute("href") || "";
        if (state.activeView !== "home" && href.indexOf("#") === 0) {
          showHome(href.slice(1));
        }
      });
    });
  }

  // ------------------------------------------------------------------------
  // 07. Bind Global UI Controls & Init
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

    document.querySelectorAll("[data-set-view]").forEach(function (link) {
      link.addEventListener("click", function () {
        var view = link.getAttribute("data-set-view");
        if (view) setArchiveView(view);
        if (state.activeView !== "home") {
          showHome("archive");
        }
      });
    });

    document.querySelectorAll("[data-nav]").forEach(function (link) {
      link.addEventListener("click", function () {
        if (state.activeView !== "home") {
          var href = link.getAttribute("href") || "";
          if (href.indexOf("#") === 0) {
            showHome(href.slice(1));
          }
        }
      });
    });

    viewGridBtn.addEventListener("click", function () {
      setArchiveView("grid");
    });

    viewOrbitBtn.addEventListener("click", function () {
      setArchiveView("orbit");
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
      if (state.viewMode === "orbit" && !orbitView.hidden) {
        layoutOrbit(getFilteredEntries());
      }
    });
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
  }

  init();
})();

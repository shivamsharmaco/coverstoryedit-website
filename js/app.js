/* ==========================================================================
   COVER STORY EDIT — Phase 1 UI State & View Controller
   Focuses strictly on layout geometry, filtering, view switching, and routing.
   Animations & kinetic physics intentionally deferred to Phase 2.
   ========================================================================== */

(function () {
  "use strict";

  var DATA = window.COVER_STORY_DATA;
  if (!DATA) return;

  var CATEGORIES = ["ALL", "FILM", "MUSIC", "READING", "CULTURE", "NOTES"];

  var state = {
    category: "ALL",
    viewMode: "grid", // "grid" | "orbit"
    activeOrbitSlug: null,
    activeEntrySlug: null,
    isPlayingPlaceholder: false
  };

  // DOM References
  var mainHeroWrap = document.getElementById("main-stream");
  var mainSections = document.getElementById("main-sections");
  var readerSection = document.getElementById("entry-reader");
  var readerContent = document.getElementById("reader-content");

  var heroMasthead = document.getElementById("hero-masthead");
  var mastheadWrap = document.getElementById("masthead-wrap");
  var heroImage = document.getElementById("hero-image");
  var heroDescriptor = document.getElementById("hero-descriptor");
  var heroHeadline = document.getElementById("hero-headline");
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

  var noteModal = document.getElementById("note-modal");
  var noteModalBody = document.getElementById("note-modal-body");
  var noteModalClose = document.getElementById("note-modal-close");

  var dispatchForm = document.getElementById("dispatch-form");
  var dispatchEmail = document.getElementById("dispatch-email");
  var dispatchStatus = document.getElementById("dispatch-status");

  // Deterministic PRNG matching original Coming Soon layout stability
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
    if (state.category === "ALL") return DATA.entries;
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

    // Measure text width at a known reference size and scale cleanly to fill ~99% width
    heroMasthead.style.fontSize = "100px";
    var textWidth = heroMasthead.scrollWidth;
    if (textWidth > 0) {
      var targetPx = (containerWidth / textWidth) * 100 * 0.99;
      heroMasthead.style.fontSize = targetPx.toFixed(1) + "px";
    }
  }

  // ------------------------------------------------------------------------
  // 02. Render Hero
  // ------------------------------------------------------------------------
  function renderHero() {
    var coverEntry = findEntry(DATA.coverStorySlug);
    heroImage.src = coverEntry.heroImage || coverEntry.cover;
    heroImage.alt = coverEntry.shortTitle;
    heroDescriptor.innerHTML = DATA.descriptor.replace("\n", "<br />");
    heroHeadline.textContent = coverEntry.title;

    heroReadBtn.addEventListener("click", function () {
      openEntry(coverEntry.slug);
    });
  }

  // ------------------------------------------------------------------------
  // 03. Render "Currently / In Rotation" Spatial Canvas
  // ------------------------------------------------------------------------
  function renderCurrently() {
    var cur = DATA.currently;
    currentlyStage.innerHTML =
      '<article class="artifact-card artifact-card--clickable currently__card--watching" data-open-slug="' + cur.watching.slug + '" tabindex="0">' +
        '<span class="artifact-card__kicker">' + cur.watching.kicker + '</span>' +
        '<div class="artifact-card__media artifact-card__media--cinema">' +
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
          '<button type="button" id="listening-play-btn" class="audio-row__play" aria-label="Play preview placeholder">▶</button>' +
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
        state.isPlayingPlaceholder = !state.isPlayingPlaceholder;
        playBtn.textContent = state.isPlayingPlaceholder ? "❚❚" : "▶";
      });
    }
  }

  // ------------------------------------------------------------------------
  // 04. Archive Filters, Visual Contact Sheet Grid & Static Upright Orbit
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
        return (
          '<article class="sheet-card" data-slug="' + entry.slug + '" tabindex="0">' +
            '<div class="sheet-card__media">' +
              '<img src="' + entry.cover + '" alt="' + entry.shortTitle + '" loading="lazy" />' +
              '<span class="sheet-card__index">' + entry.id + '</span>' +
            '</div>' +
            '<div class="sheet-card__meta">' +
              '<span class="sheet-card__title">' + entry.shortTitle + '</span>' +
              '<span class="sheet-card__tag">' + entry.category + '</span>' +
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
      orbitCenterTag.textContent = "ARCHIVE // " + totalCount + " ENTRIES";
      orbitCenterTitle.textContent = "COVER STORY";
      orbitCenterAction.textContent = "Hover or select a frame";
      orbitCenterAction.disabled = true;
      orbitCenterAction.onclick = null;
      return;
    }

    orbitCenterTag.textContent = "[" + entry.category + "]";
    orbitCenterTitle.textContent = entry.shortTitle;
    orbitCenterAction.textContent = entry.year + " // Open →";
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
      var widthFactor = 0.044 + rand() * 0.022;
      var baseOpacity = 0.75 + rand() * 0.25;
      var slug = btn.getAttribute("data-slug");
      var isActive = slug === state.activeOrbitSlug;

      var x = Math.sin(angle) * radius;
      var y = -Math.cos(angle) * radius;
      var width = Math.max(26, minDim * widthFactor);
      var scale = isActive ? 1.36 : 1;

      btn.style.width = width.toFixed(1) + "px";
      btn.style.opacity = baseOpacity.toFixed(2);
      // Strictly upright (0deg rotation) — zero outer circle stroke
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
        return (
          '<button type="button" class="orbit-thumb" data-slug="' + entry.slug + '" aria-label="Preview ' + entry.shortTitle + '">' +
            '<img src="' + entry.cover + '" alt="' + entry.shortTitle + '" loading="lazy" />' +
          '</button>'
        );
      })
      .join("");

    var buttons = orbitRing.querySelectorAll(".orbit-thumb");
    buttons.forEach(function (btn) {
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

    orbitRing.addEventListener("mouseleave", function () {
      state.activeOrbitSlug = null;
      layoutOrbit(entries);
      updateOrbitCenter(null, entries.length);
    });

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
    archiveCount.textContent = entries.length + (entries.length === 1 ? " ENTRY" : " ENTRIES");
    renderContactGrid(entries);
    renderOrbit(entries);
    setArchiveView(state.viewMode);
  }

  // ------------------------------------------------------------------------
  // 05. Flexible Entry Reader View (#entry/<slug>)
  // ------------------------------------------------------------------------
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
      '<div class="reader__utility">' +
        '<button type="button" id="reader-back-btn" class="reader__back">← ARCHIVE</button>' +
        '<div class="reader__badges">' +
          '<span class="tag-badge">' + entry.category + '</span>' +
          '<span class="mono-label">' + entry.logged + '</span>' +
        '</div>' +
      '</div>' +

      '<h1 class="reader__title">' + entry.title + '</h1>' +
      (entry.subtitle ? '<p class="reader__subtitle">' + entry.subtitle + '</p>' : '') +

      '<div class="reader__credits">' +
        '<div class="reader__credit-cell"><span>Category</span><span>' + entry.category + '</span></div>' +
        '<div class="reader__credit-cell"><span>Subject</span><span>' + entry.creator + '</span></div>' +
        '<div class="reader__credit-cell"><span>Year</span><span>' + entry.year + '</span></div>' +
        '<div class="reader__credit-cell"><span>Logged</span><span>' + entry.logged + '</span></div>' +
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
          '<span class="mono-label">NEXT ENTRY →</span>' +
          '<span class="reader__next-title">' + nextEntry.shortTitle + '</span>' +
        '</div>' +
        '<img class="reader__next-thumb" src="' + nextEntry.cover + '" alt="' + nextEntry.shortTitle + '" />' +
      '</a>';

    var backBtn = document.getElementById("reader-back-btn");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        closeEntry("archive");
      });
    }

    topbarCenter.textContent = entry.category + " // " + entry.year;
  }

  function openEntry(slug) {
    state.activeEntrySlug = slug;
    if (window.location.hash !== "#entry/" + slug) {
      window.location.hash = "#entry/" + slug;
    }
    renderReader(slug);
    mainHeroWrap.hidden = true;
    mainSections.hidden = true;
    readerSection.hidden = false;
    window.scrollTo(0, 0);
  }

  function closeEntry(scrollTargetId) {
    state.activeEntrySlug = null;
    readerSection.hidden = true;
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

  function handleHashRoute() {
    var hash = window.location.hash || "";
    if (hash.indexOf("#entry/") === 0) {
      var slug = hash.slice("#entry/".length);
      openEntry(slug);
      return;
    }

    if (state.activeEntrySlug) {
      state.activeEntrySlug = null;
      readerSection.hidden = true;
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
  // 06. Full-Screen Menu Overlay & Note Modal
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
    noteModalBody.textContent = DATA.currently.note.full;
    noteModal.hidden = false;
    document.body.classList.add("is-locked");
  }

  function closeNoteModal() {
    noteModal.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function initMenu() {
    menuArchiveCount.textContent = String(DATA.entries.length).padStart(2, "0");
    menuPreviewStats.textContent = DATA.entries.length + " ENTRIES · 4 IN ROTATION";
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
        if (state.activeEntrySlug && link.getAttribute("href").indexOf("#") === 0) {
          closeEntry(link.getAttribute("href").slice(1));
        }
      });
    });

    menuOverlay.querySelectorAll("[data-close-menu]").forEach(function (el) {
      el.addEventListener("click", closeMenu);
    });
  }

  // ------------------------------------------------------------------------
  // 07. Bind Global UI Controls & Init
  // ------------------------------------------------------------------------
  function initBindings() {
    topbarBrand.addEventListener("click", function (e) {
      e.preventDefault();
      closeEntry();
    });

    document.querySelectorAll("[data-set-view]").forEach(function (link) {
      link.addEventListener("click", function () {
        var view = link.getAttribute("data-set-view");
        if (view) setArchiveView(view);
        if (state.activeEntrySlug) {
          closeEntry("archive");
        }
      });
    });

    document.querySelectorAll("[data-nav]").forEach(function (link) {
      link.addEventListener("click", function () {
        if (state.activeEntrySlug) {
          var href = link.getAttribute("href") || "";
          if (href.indexOf("#") === 0) {
            closeEntry(href.slice(1));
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

    dispatchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var val = dispatchEmail.value.trim();
      if (!val || val.indexOf("@") === -1) {
        dispatchStatus.textContent = "ENTER A VALID EMAIL ADDRESS.";
        return;
      }
      dispatchEmail.value = "";
      dispatchStatus.textContent = "SAVED (PLACEHOLDER) — DISPATCH CONNECTED LATER.";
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

/* ==========================================================================
   folklore & evermore — Smooth Silk Golden String, Element Interactions, Audio
   ========================================================================== */
(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  /* ------------------------------------------------------------------------
     1. Prologue Mist Parallax
     ------------------------------------------------------------------------ */
  const mistImg = document.getElementById("prologue-mist");
  const prologue = document.getElementById("prologue");

  /* ------------------------------------------------------------------------
     2. Season Gate — The Braid Blooms from B&W to Burnt-Orange Color
     ------------------------------------------------------------------------ */
  const seasonGate = document.getElementById("season-gate");
  const seasonBraid = document.getElementById("season-braid");
  const seasonText = document.getElementById("season-text");

  /* Photobook depth & chapter indicator refs */
  const folkGallery = document.getElementById("folk-gallery");
  const folkTall = document.getElementById("folk-tall");
  const folkStack = document.getElementById("folk-stack");
  const everTrunkImg = document.getElementById("ever-trunk-img");
  const storyChapter = document.getElementById("story-chapter");
  const chapterSections = [
    { id: "prologue", label: "Music · 2020" },
    { id: "folklore", label: "folklore · jul 2020" },
    { id: "season-gate", label: "december 11, 2020" },
    { id: "evermore", label: "evermore · dec 2020" },
    { id: "winter-gate", label: "willow · winter" },
    { id: "tracklist", label: "liner notes · 2020" },
    { id: "close", label: "Music · 2020" },
  ]
    .map((c) => ({ ...c, el: document.getElementById(c.id) }))
    .filter((c) => c.el);

  /* ------------------------------------------------------------------------
     3. Winter Gate — Clean Snowfall over Willow Woods
     ------------------------------------------------------------------------ */
  const winterGate = document.getElementById("winter-gate");
  const winterPhoto = document.getElementById("winter-photo");
  const winterTitle = document.getElementById("winter-title");
  const snowCanvas = document.getElementById("snow-canvas");
  const snowCtx = snowCanvas ? snowCanvas.getContext("2d") : null;

  let winterVisible = false;
  const flakes = Array.from({ length: 64 }, (_, i) => ({
    x: (i * 0.193 + 0.04) % 1,
    y: (i * 0.371 + 0.09) % 1,
    r: 1 + (i % 4) * 0.75,
    speed: 0.024 + (i % 6) * 0.009,
    sway: 0.006 + (i % 3) * 0.004,
    phase: i * 0.85,
  }));

  /* ------------------------------------------------------------------------
     4. Continuous Scroll-Illuminated Golden String (True Smooth Spline)
        - Zero piecewise jumps / zig-zags (C1-continuous Catmull-Rom spline)
        - Anchors directly to real DOM elements so it weaves playfully through
          the actual story and physically nudges/illuminates elements it passes
     ------------------------------------------------------------------------ */
  const stringCanvas = document.getElementById("gold-string-canvas");
  const stringCtx = stringCanvas ? stringCanvas.getContext("2d") : null;

  const SPARK_MAX = 110;
  const sparks = [];
  let smoothTipDocY = 0;
  let lastTipDocY = 0;
  let docHeight = 1;
  let vpW = window.innerWidth || 1280;
  let vpH = window.innerHeight || 720;

  let waypoints = [];
  let splineSamples = [];
  let lightRanges = [];
  let reactiveItems = [];
  let warmStartY = 0;
  let warmEndY = 1;

  // Smoothed cursor position for silky spring-damper bowing
  let mouseX = -9999;
  let mouseY = -9999;
  let smoothMouseX = -9999;
  let smoothMouseY = -9999;
  let pointerActive = false;
  window.addEventListener(
    "pointermove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!pointerActive) {
        smoothMouseX = mouseX;
        smoothMouseY = mouseY;
        pointerActive = true;
      }
    },
    { passive: true }
  );
  window.addEventListener(
    "pointerleave",
    () => {
      pointerActive = false;
    },
    { passive: true }
  );

  function absRect(el) {
    const r = el.getBoundingClientRect();
    const sy = window.scrollY;
    return {
      left: r.left,
      right: r.right,
      top: r.top + sy,
      bottom: r.bottom + sy,
      cx: r.left + r.width / 2,
      cy: r.top + sy + r.height / 2,
      w: r.width,
      h: r.height,
    };
  }

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  }

  function buildPath() {
    docHeight = Math.max(document.documentElement.scrollHeight, vpH + 1);
    const mobile = vpW < 760;
    const sidePad = mobile ? 20 : Math.max(30, vpW * 0.055);

    lightRanges = ["folklore", "tracklist"]
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map((el) => {
        const r = absRect(el);
        return [r.top, r.bottom];
      });

    // Clear previous registration and collect real DOM targets
    reactiveItems = [];
    const register = (el, opts) => {
      if (!el) return;
      el.classList.add("string-reactive");
      const r = absRect(el);
      reactiveItems.push({
        el,
        cy: r.cy,
        top: r.top,
        bottom: r.bottom,
        radius: opts.radius || 170,
        dx: opts.dx || 0,
        dy: opts.dy || 0,
        rot: opts.rot || 0,
        scale: opts.scale || 1,
        lit: false,
        lastShift: "",
      });
    };

    const pts = [];
    const pushPt = (x, y) => {
      const clampedX = clamp(x, sidePad, vpW - sidePad);
      const clampedY = clamp(y, 12, docHeight - 16);
      // Enforce strictly increasing Y so scroll progress never tangles or snaps back
      if (pts.length && clampedY <= pts[pts.length - 1].y + 24) return;
      pts.push({ x: clampedX, y: clampedY });
    };

    // Start cleanly below the prologue title screen so the opening stays pure
    const prologueEl = document.getElementById("prologue");
    const startY = prologueEl ? absRect(prologueEl).bottom + 6 : vpH + 6;
    pushPt(vpW * 0.5, startY);
    pushPt(vpW * (mobile ? 0.84 : 0.76), startY + 110);

    // Act I: folklore woods plate — brush along its right corner
    const folkPlate = document.querySelector(".folk-spread .plate");
    if (folkPlate) {
      const r = absRect(folkPlate);
      pushPt(r.right + (mobile ? -12 : 22), r.top + 36);
      register(folkPlate, { radius: 220, dx: -5, dy: -4, rot: -0.75 });
      pushPt(Math.min(vpW - sidePad, r.right + 16), r.bottom - 30);
    }

    // folklore gallery plates — weave gently between tall doorway & stacked prints
    const galleryFigs = Array.from(document.querySelectorAll(".folk-gallery figure .plate"));
    galleryFigs.forEach((plate, idx) => {
      const r = absRect(plate);
      const dir = idx % 2 === 0 ? 1 : -1;
      pushPt(idx === 0 ? r.right + (mobile ? -18 : 24) : r.left + (mobile ? 18 : -20), r.cy);
      register(plate, {
        radius: 210,
        dx: dir * 6,
        dy: -3,
        rot: dir * 0.85,
      });
    });

    // Teenage love triangle cards — thread playfully across all three tops
    const triCards = Array.from(document.querySelectorAll(".triangle-card"));
    triCards.forEach((card, idx) => {
      const r = absRect(card);
      if (mobile) {
        pushPt(idx % 2 === 0 ? r.left + 12 : r.right - 12, r.top + 22);
      } else {
        pushPt(r.cx, r.top + (idx - 1) * 8 + 10);
      }
      register(card, {
        radius: 175,
        dy: -5,
        rot: idx === 0 ? -0.6 : idx === 2 ? 0.6 : 0.35,
      });
    });

    // Season gate dissolve — sweep gracefully across the middle as color returns
    if (seasonGate) {
      const r = absRect(seasonGate);
      pushPt(vpW * 0.28, r.top + r.h * 0.22);
      pushPt(vpW * 0.62, r.top + r.h * 0.52);
      pushPt(vpW * 0.42, r.top + r.h * 0.82);
    }

    // Act II: evermore opener pull-quote
    const everQuote = document.querySelector(".ever-intro__quote");
    if (everQuote) {
      const r = absRect(everQuote);
      pushPt(r.left + (mobile ? 8 : -16), r.cy);
      register(everQuote, { radius: 210, dx: 5, dy: -3 });
    }

    // Full-width mossy trunk photo
    const everWide = document.querySelector(".ever-wide .plate");
    if (everWide) {
      const r = absRect(everWide);
      pushPt(r.left + (mobile ? 22 : 60), r.top + 40);
      register(everWide, { radius: 240, dy: -4, rot: -0.4 });
      pushPt(r.right - (mobile ? 22 : 80), r.bottom - 34);
    }

    // Profile plate + Long Pond Studio margin note — keep thread inside the clean gutter
    const everProfile = document.querySelector(".ever-duet .plate");
    const everDuetProse = document.querySelector(".ever-duet .prose");
    const marginNote = document.querySelector(".margin-note");
    if (everProfile && everDuetProse) {
      const rp = absRect(everProfile);
      const rt = absRect(everDuetProse);
      const gutterX = mobile ? vpW - sidePad : (rp.right + rt.left) * 0.5;
      pushPt(gutterX, rp.top + 36);
      register(everProfile, { radius: 210, dx: -5, dy: -3, rot: -0.75 });
      if (marginNote) {
        const rm = absRect(marginNote);
        pushPt(gutterX, rm.cy);
        register(marginNote, { radius: 190, dx: 5, dy: -2 });
      }
    }

    // Winter woods gate — smooth diagonal glide through falling snow
    if (winterGate) {
      const r = absRect(winterGate);
      pushPt(vpW * 0.66, r.top + r.h * 0.25);
      pushPt(vpW * 0.38, r.top + r.h * 0.62);
      pushPt(vpW * 0.54, r.top + r.h * 0.9);
    }

    // Dual tracklist — glide gracefully down the center gap on desktop (or right edge on mobile)
    const dual = document.querySelector(".dual-tracklist");
    if (dual) {
      const r = absRect(dual);
      const trackX = mobile ? vpW - sidePad : r.cx;
      pushPt(trackX, r.top + 24);
      pushPt(trackX + (mobile ? -8 : 14), r.cy);
      pushPt(trackX + (mobile ? -4 : -10), r.bottom - 20);
    }

    // Epilogue frame & return link
    const epiFrame = document.querySelector(".epilogue__frame");
    if (epiFrame) {
      const r = absRect(epiFrame);
      pushPt(r.right + (mobile ? -16 : 28), r.cy);
      register(epiFrame, { radius: 210, dy: -4, rot: 0.7 });
    }
    const epiBtn = document.querySelector(".epilogue__return");
    if (epiBtn) {
      const r = absRect(epiBtn);
      pushPt(r.cx, r.top + r.h * 0.5);
      register(epiBtn, { radius: 165, dy: -2, scale: 1.04 });
    }

    waypoints = pts;
    splineSamples = [];

    if (pts.length < 2) return;

    // Sample true Catmull-Rom spline densely for silky-smooth rendering
    const subSteps = 16;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s < subSteps; s++) {
        const t = s / subSteps;
        splineSamples.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        });
      }
    }
    splineSamples.push(pts[pts.length - 1]);

    if (seasonGate) {
      const sr = absRect(seasonGate);
      warmStartY = sr.top + sr.h * 0.14;
      warmEndY = sr.top + sr.h * 0.84;
    } else {
      warmStartY = docHeight * 0.4;
      warmEndY = docHeight * 0.52;
    }
  }

  function samplePointAtY(targetY) {
    if (!splineSamples.length) return { x: vpW * 0.5, y: targetY };
    if (targetY <= splineSamples[0].y) return splineSamples[0];
    const last = splineSamples[splineSamples.length - 1];
    if (targetY >= last.y) return last;

    // Binary search for matching segment
    let lo = 0;
    let hi = splineSamples.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (splineSamples[mid].y <= targetY) lo = mid;
      else hi = mid;
    }
    const a = splineSamples[lo];
    const b = splineSamples[hi];
    const denom = b.y - a.y || 1;
    const t = clamp((targetY - a.y) / denom);
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  }

  function isLightAt(docY) {
    return lightRanges.some(([top, bottom]) => docY >= top && docY <= bottom);
  }

  function spawnSpark(x, docY, energy = 1) {
    if (sparks.length >= SPARK_MAX) sparks.shift();
    sparks.push({
      x: x + (Math.random() - 0.5) * 9,
      docY: docY + (Math.random() - 0.5) * 9,
      vx: (Math.random() - 0.5) * 0.72,
      vy: 0.24 + Math.random() * 0.95 * (0.6 + energy * 0.5),
      r: 0.8 + Math.random() * 2.0,
      life: 1,
      decay: 0.012 + Math.random() * 0.016,
    });
  }

  function updateReactiveElements(tipDocY) {
    for (const item of reactiveItems) {
      const dist = Math.abs(tipDocY - item.cy);
      const near = dist < item.radius;
      const reached = tipDocY >= item.top - 40 && tipDocY <= item.bottom + 140;

      if (near !== item.lit && !(item.el.classList.contains("epilogue__return") && tipDocY >= item.top - 80)) {
        item.lit = near;
        item.el.classList.toggle("is-string-lit", near);
      } else if (item.el.classList.contains("epilogue__return")) {
        const endLit = tipDocY >= item.top - 80;
        item.el.classList.toggle("is-string-lit", endLit);
      }

      if (prefersReduced) continue;

      // Smooth bell-curve nudge when the glowing tip brushes right past
      const intensity = near ? Math.sin(clamp(1 - dist / item.radius) * Math.PI * 0.5) : 0;
      const tx = (item.dx * intensity).toFixed(2);
      const ty = (item.dy * intensity).toFixed(2);
      const rot = (item.rot * intensity).toFixed(2);
      const sc = lerp(1, item.scale, intensity).toFixed(3);
      const nextTransform =
        intensity > 0.01
          ? `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`
          : reached
          ? ""
          : "";

      if (nextTransform !== item.lastShift) {
        item.lastShift = nextTransform;
        item.el.style.transform = nextTransform;
      }
    }
  }

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vpW = window.innerWidth || 1280;
    vpH = window.innerHeight || 720;

    if (snowCanvas) {
      snowCanvas.width = Math.floor(snowCanvas.clientWidth * dpr);
      snowCanvas.height = Math.floor(snowCanvas.clientHeight * dpr);
    }
    if (stringCanvas) {
      stringCanvas.width = Math.floor(vpW * dpr);
      stringCanvas.height = Math.floor(vpH * dpr);
      if (stringCtx) stringCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    buildPath();
  }

  function gateProgress(el) {
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const total = Math.max(1, el.offsetHeight - window.innerHeight);
    return clamp(-rect.top / total);
  }

  function updateScroll() {
    const vh = window.innerHeight || 1;

    if (prologue && mistImg && !prefersReduced) {
      const rect = prologue.getBoundingClientRect();
      const p = clamp(-rect.top / vh);
      mistImg.style.transform = `scale(${(1.08 + p * 0.06).toFixed(4)}) translateY(${(p * 32).toFixed(1)}px)`;
    }

    // Counter-parallax inside folklore gallery (outer figure vs stack — zero clash with string-reactive inner .plate)
    if (folkGallery && folkTall && folkStack && !prefersReduced && vpW > 920) {
      const r = folkGallery.getBoundingClientRect();
      if (r.bottom > -120 && r.top < vh + 120) {
        const gp = clamp((vh - r.top) / (vh + r.height));
        const offset = (gp - 0.5) * 44;
        folkTall.style.transform = `translate3d(0, ${(-offset).toFixed(1)}px, 0)`;
        folkStack.style.transform = `translate3d(0, ${(offset * 0.65).toFixed(1)}px, 0)`;
      }
    } else if (folkTall && folkStack) {
      folkTall.style.transform = "";
      folkStack.style.transform = "";
    }

    // Season gate: single iconic braid blooming from folklore B&W to evermore color
    if (seasonGate) {
      const p = gateProgress(seasonGate);
      const bloom = easeOutCubic(clamp((p - 0.08) / 0.64));

      if (seasonBraid) {
        const gray = (1 - bloom).toFixed(3);
        const sat = lerp(1, 1.12, bloom).toFixed(3);
        const bri = lerp(0.76, 0.84, bloom).toFixed(3);
        const con = lerp(1.06, 1.03, bloom).toFixed(3);
        seasonBraid.style.filter = `grayscale(${gray}) saturate(${sat}) contrast(${con}) brightness(${bri})`;
        if (!prefersReduced) {
          seasonBraid.style.transform = `scale(${lerp(1.05, 1.12, p).toFixed(4)})`;
        }
      }

      const textIn = clamp((p - 0.24) / 0.26);
      const textOut = 1 - clamp((p - 0.82) / 0.18);
      const vis = prefersReduced ? 1 : Math.min(textIn, textOut);
      if (seasonText) {
        seasonText.style.opacity = vis.toFixed(3);
        seasonText.style.transform = `translateY(${((1 - textIn) * 18).toFixed(1)}px)`;
      }
    }

    // Subtle cinema drift on wide mossy November trunk frame
    if (everTrunkImg && !prefersReduced) {
      const r = everTrunkImg.parentElement.getBoundingClientRect();
      if (r.bottom > -80 && r.top < vh + 80) {
        const tp = clamp((vh - r.top) / (vh + r.height));
        everTrunkImg.style.transform = `scale(${lerp(1.08, 1.01, tp).toFixed(4)}) translateY(${lerp(-14, 14, tp).toFixed(1)}px)`;
      }
    }

    if (winterGate) {
      const rect = winterGate.getBoundingClientRect();
      winterVisible = rect.bottom > -120 && rect.top < vh + 120;
      const p = gateProgress(winterGate);
      if (winterPhoto && !prefersReduced) {
        winterPhoto.style.transform = `scale(${(1.04 + p * 0.06).toFixed(4)}) translateY(${((p - 0.5) * -28).toFixed(1)}px)`;
      }
      const tIn = clamp((p - 0.14) / 0.28);
      const tOut = 1 - clamp((p - 0.8) / 0.2);
      const vis = prefersReduced ? 1 : Math.min(tIn, tOut);
      if (winterTitle) {
        winterTitle.style.opacity = vis.toFixed(3);
        winterTitle.style.transform = `translateY(${((1 - tIn) * 16).toFixed(1)}px)`;
      }
    }

    // Quiet top-right chapter whisper synced to scroll position
    if (storyChapter && chapterSections.length) {
      const probeY = vh * 0.36;
      let currentLabel = chapterSections[0].label;
      for (const ch of chapterSections) {
        if (ch.el.getBoundingClientRect().top <= probeY) {
          currentLabel = ch.label;
        }
      }
      if (storyChapter.textContent !== currentLabel) {
        storyChapter.textContent = currentLabel;
      }
    }
  }

  function drawGoldString(now) {
    if (!stringCtx || !stringCanvas || !splineSamples.length) return;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, docHeight - vpH);
    const progress = clamp(scrollY / maxScroll);

    const targetTipDocY =
      scrollY + lerp(vpH * 0.26, vpH * 0.84, Math.pow(progress, 0.88));

    if (smoothTipDocY === 0) smoothTipDocY = targetTipDocY;
    smoothTipDocY = prefersReduced
      ? targetTipDocY
      : lerp(smoothTipDocY, targetTipDocY, 0.14);

    const tipSpeed = Math.abs(smoothTipDocY - lastTipDocY);
    lastTipDocY = smoothTipDocY;

    updateReactiveElements(smoothTipDocY);

    stringCtx.clearRect(0, 0, vpW, vpH);

    const startDocY = splineSamples[0].y;
    if (smoothTipDocY <= startDocY + 2) {
      sparks.length = 0;
      return;
    }

    const visStart = Math.max(startDocY, scrollY - 140);
    const visEnd = Math.min(scrollY + vpH + 140, smoothTipDocY);

    // Smoothly track cursor for silky mouse-bowing physics (frame-rate safe)
    if (pointerActive) {
      smoothMouseX = lerp(smoothMouseX, mouseX, 0.14);
      smoothMouseY = lerp(smoothMouseY, mouseY, 0.14);
    }

    const warmthAt = (docY) =>
      clamp((docY - warmStartY) / Math.max(1, warmEndY - warmStartY));

    const blendColor = (c0, c1, t, a) => {
      const r = Math.round(lerp(c0[0], c1[0], t));
      const g = Math.round(lerp(c0[1], c1[1], t));
      const b = Math.round(lerp(c0[2], c1[2], t));
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
    };

    // Palettes: monochrome silver/graphite for folklore -> luminous gold for evermore
    const haloDarkSilver = [214, 214, 210];
    const haloDarkGold = [235, 168, 52];
    const haloLightSilver = [62, 62, 58];
    const haloLightGold = [196, 128, 28];

    const bodyDarkSilver = [238, 238, 234];
    const bodyDarkGold = [250, 206, 98];
    const bodyLightSilver = [38, 38, 36];
    const bodyLightGold = [182, 118, 24];

    const coreDarkSilver = [255, 255, 255];
    const coreDarkGold = [255, 248, 214];
    const coreLightSilver = [242, 242, 238];
    const coreLightGold = [255, 240, 186];

    // Single smooth Gaussian bow field around the smoothed cursor (zero jitter/pinching)
    const sigma = 115;
    const invTwoSigma2 = 1 / (2 * sigma * sigma);
    const maxPush = 22;
    const bowAt = (baseX, sy) => {
      if (prefersReduced || !pointerActive) return 0;
      const dx = baseX - smoothMouseX;
      const dy = sy - smoothMouseY;
      const d2 = dx * dx + dy * dy;
      if (d2 > 95000) return 0;
      const w = Math.exp(-d2 * invTwoSigma2);
      return Math.tanh(dx / 38) * maxPush * w;
    };

    // Build visible path points
    const pts = [];
    for (let i = 0; i < splineSamples.length; i++) {
      const s = splineSamples[i];
      if (s.y < visStart) continue;
      if (s.y > visEnd) break;
      const sy = s.y - scrollY;
      pts.push({ x: s.x + bowAt(s.x, sy), y: sy, docY: s.y });
    }

    const tipPt = samplePointAtY(smoothTipDocY);
    const tipScreenY = tipPt.y - scrollY;
    const tipDrawX = tipPt.x + bowAt(tipPt.x, tipScreenY);
    if (tipPt.y >= visStart) {
      pts.push({ x: tipDrawX, y: tipScreenY, docY: tipPt.y });
    }

    if (pts.length >= 2) {
      const onLight = isLightAt(smoothTipDocY);
      const wStart = warmthAt(pts[0].docY);
      const wEnd = warmthAt(pts[pts.length - 1].docY);
      const tipWarmth = warmthAt(smoothTipDocY);

      // Quadratic midpoint curve smoothing — guaranteed silky, zero polygon corners
      const traceSmooth = () => {
        stringCtx.beginPath();
        stringCtx.moveTo(pts[0].x, pts[0].y);
        if (pts.length === 2) {
          stringCtx.lineTo(pts[1].x, pts[1].y);
          return;
        }
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          stringCtx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        stringCtx.lineTo(last.x, last.y);
      };

      const makeGrad = (cSilver, cGold, alpha) => {
        const g = stringCtx.createLinearGradient(0, pts[0].y, 0, pts[pts.length - 1].y || 1);
        g.addColorStop(0, blendColor(cSilver, cGold, wStart, alpha));
        g.addColorStop(1, blendColor(cSilver, cGold, wEnd, alpha));
        return g;
      };

      stringCtx.save();
      stringCtx.lineCap = "round";
      stringCtx.lineJoin = "round";
      stringCtx.shadowBlur = 0;

      // Pure layered alpha strokes (ZERO shadowBlur -> locked 60fps on Retina!)
      const hSilver = onLight ? haloLightSilver : haloDarkSilver;
      const hGold = onLight ? haloLightGold : haloDarkGold;

      // Wide ambient bloom
      stringCtx.strokeStyle = makeGrad(hSilver, hGold, onLight ? 0.06 : 0.11);
      stringCtx.lineWidth = onLight ? 14 : 20;
      traceSmooth();
      stringCtx.stroke();

      // Mid bloom
      stringCtx.strokeStyle = makeGrad(hSilver, hGold, onLight ? 0.13 : 0.22);
      stringCtx.lineWidth = onLight ? 7 : 10;
      traceSmooth();
      stringCtx.stroke();

      // Tight glow
      stringCtx.strokeStyle = makeGrad(hSilver, hGold, onLight ? 0.26 : 0.42);
      stringCtx.lineWidth = onLight ? 3.8 : 4.6;
      traceSmooth();
      stringCtx.stroke();

      // Main body filament
      stringCtx.strokeStyle = makeGrad(
        onLight ? bodyLightSilver : bodyDarkSilver,
        onLight ? bodyLightGold : bodyDarkGold,
        onLight ? 0.8 : 0.94
      );
      stringCtx.lineWidth = 2.05;
      traceSmooth();
      stringCtx.stroke();

      // Fine bright core
      stringCtx.strokeStyle = makeGrad(
        onLight ? coreLightSilver : coreDarkSilver,
        onLight ? coreLightGold : coreDarkGold,
        onLight ? 0.65 : 0.96
      );
      stringCtx.lineWidth = 0.8;
      traceSmooth();
      stringCtx.stroke();
      stringCtx.restore();

      // Glowing leading tip (silver in folklore -> warm gold in evermore)
      const pulse = 1 + Math.sin(now * 0.0055) * 0.18;
      const tipGrad = stringCtx.createRadialGradient(
        tipDrawX,
        tipScreenY,
        0,
        tipDrawX,
        tipScreenY,
        18 * pulse
      );
      tipGrad.addColorStop(0, blendColor([255, 255, 255], [255, 252, 226], tipWarmth, 1));
      tipGrad.addColorStop(0.28, blendColor([195, 195, 190], [248, 200, 88], tipWarmth, 0.72));
      tipGrad.addColorStop(1, blendColor([120, 120, 116], [218, 146, 42], tipWarmth, 0));

      stringCtx.fillStyle = tipGrad;
      stringCtx.beginPath();
      stringCtx.arc(tipDrawX, tipScreenY, 18 * pulse, 0, Math.PI * 2);
      stringCtx.fill();

      // Emit drifting dust sparks (silver in folklore, gold in evermore)
      if (!prefersReduced) {
        if (tipSpeed > 0.5 || Math.random() < 0.2) {
          const count = tipSpeed > 6 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            spawnSpark(tipDrawX, tipPt.y, clamp(tipSpeed / 12));
          }
        }
        if (Math.random() < 0.1 && pts.length > 4) {
          const pick = pts[Math.floor(Math.random() * pts.length)];
          spawnSpark(pick.x, pick.docY, 0.35);
        }
      }
    }

    // Update & render drifting dust sparks
    if (!prefersReduced) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.docY += s.vy;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        const sy = s.docY - scrollY;
        if (sy < -20 || sy > vpH + 20) continue;

        const onLight = isLightAt(s.docY);
        const sw = warmthAt(s.docY);
        const alpha = s.life * (onLight ? 0.55 : 0.9);
        const rad = s.r * (0.65 + s.life * 0.5);

        const sg = stringCtx.createRadialGradient(s.x, sy, 0, s.x, sy, rad * 2.4);
        sg.addColorStop(
          0,
          blendColor(onLight ? [90, 90, 86] : [250, 250, 246], [255, 240, 180], sw, alpha)
        );
        sg.addColorStop(
          0.5,
          blendColor(onLight ? [60, 60, 56] : [188, 188, 184], [218, 152, 46], sw, alpha * 0.45)
        );
        sg.addColorStop(1, blendColor([120, 120, 116], [218, 152, 46], sw, 0));
        stringCtx.fillStyle = sg;
        stringCtx.beginPath();
        stringCtx.arc(s.x, sy, rad * 2.4, 0, Math.PI * 2);
        stringCtx.fill();
      }
    }
  }

  let rafId = null;
  function animate(now) {
    const t = now * 0.001;

    drawGoldString(now);

    if (snowCtx && snowCanvas && winterVisible && !prefersReduced) {
      const w = snowCanvas.width;
      const h = snowCanvas.height;
      snowCtx.clearRect(0, 0, w, h);

      for (const f of flakes) {
        const x = ((f.x + Math.sin(t * 0.55 + f.phase) * f.sway) % 1 + 1) % 1;
        const y = (f.y + t * f.speed) % 1;
        const alpha = 0.28 + 0.38 * (f.r / 3.5);
        snowCtx.fillStyle = `rgba(248, 246, 242, ${alpha.toFixed(3)})`;
        snowCtx.beginPath();
        snowCtx.arc(x * w, y * h, f.r * (w / 950 + 0.7), 0, Math.PI * 2);
        snowCtx.fill();
      }
    }
    rafId = requestAnimationFrame(animate);
  }

  resizeCanvases();
  updateScroll();
  window.addEventListener("load", () => {
    buildPath();
    updateScroll();
  }, { passive: true });
  window.addEventListener("resize", resizeCanvases, { passive: true });
  window.addEventListener("scroll", updateScroll, { passive: true });
  if (!prefersReduced) {
    rafId = requestAnimationFrame(animate);
  } else {
    drawGoldString(0);
    window.addEventListener("scroll", () => drawGoldString(0), { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) cancelAnimationFrame(rafId);
    });
  }

  /* ------------------------------------------------------------------------
     5. Photobook Scroll Reveals (progressive enhancement)
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window && !prefersReduced) {
    document.documentElement.classList.add("has-reveal");
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  }

  /* ------------------------------------------------------------------------
     6. Tracklist Thread Filter & Interactive Sister-Record Mirrors
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const trackRows = document.querySelectorAll(".track-row");
  const mirrorNote = document.getElementById("mirror-note");
  let lockedPair = null;

  function showPair(pairId, noteText) {
    trackRows.forEach((row) => {
      row.classList.toggle("is-pair-active", Boolean(pairId) && row.dataset.pair === pairId);
    });
    if (mirrorNote) {
      mirrorNote.textContent = noteText || "";
      mirrorNote.classList.toggle("is-visible", Boolean(noteText));
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter || "all";
      lockedPair = null;
      showPair(null, "");
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));

      trackRows.forEach((row) => {
        if (target === "all") {
          row.classList.remove("is-dimmed", "is-highlighted");
          return;
        }
        const tags = (row.dataset.tags || "").split(/\s+/).filter(Boolean);
        const match = tags.includes(target);
        row.classList.toggle("is-highlighted", match);
        row.classList.toggle("is-dimmed", !match);
      });

      if (target === "mirrors" && mirrorNote) {
        mirrorNote.textContent = "tap or hover any marked pair to see why they answer each other.";
        mirrorNote.classList.add("is-visible");
      }
    });
  });

  trackRows.forEach((row) => {
    const pairId = row.dataset.pair;
    if (!pairId) return;
    const noteText = row.dataset.mirror || "";

    row.addEventListener("mouseenter", () => {
      if (!lockedPair) showPair(pairId, noteText);
    });
    row.addEventListener("mouseleave", () => {
      if (!lockedPair) showPair(null, "");
    });
    row.addEventListener("click", () => {
      if (lockedPair === pairId) {
        lockedPair = null;
        showPair(null, "");
      } else {
        lockedPair = pairId;
        showPair(pairId, noteText);
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Ambient Room Tone (Pure Web Audio: soft felt chord pad + vinyl noise)
     ------------------------------------------------------------------------ */
  const audioBtn = document.getElementById("audio-btn");
  const audioLabel = document.getElementById("audio-label");
  const moodBtns = document.querySelectorAll(".mood-btn");
  const waveCanvas = document.getElementById("audio-wave");
  const waveCtx = waveCanvas ? waveCanvas.getContext("2d") : null;

  const CHORDS = {
    mist: [220.0, 261.63, 329.63, 493.88],    // A minor add9 (cool, quiet folklore)
    hearth: [146.83, 220.0, 293.66, 369.99],  // D major open fifths/third (warm evermore)
  };

  let audioCtx = null;
  let masterGain = null;
  let padOscs = [];
  let isPlaying = false;
  let currentMood = "mist";
  let wavePhase = 0;

  function buildAudio() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    audioCtx = new AudioContextCtor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 540;
    filter.Q.value = 0.6;
    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    padOscs = CHORDS[currentMood].map((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 4.5;
      g.gain.value = idx === 0 ? 0.12 : 0.075;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    const bufLen = audioCtx.sampleRate * 2;
    const noiseBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const crackle = Math.random() > 0.9985 ? (Math.random() - 0.5) * 0.45 : 0;
      data[i] = (Math.random() - 0.5) * 0.025 + crackle;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.value = 0.18;
    noise.connect(noiseGain);
    noiseGain.connect(masterGain);
    noise.start();
  }

  function applyMood(mood) {
    currentMood = mood;
    moodBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mood === mood));
    if (audioCtx && padOscs.length) {
      const freqs = CHORDS[mood];
      const now = audioCtx.currentTime;
      padOscs.forEach((osc, i) => {
        osc.frequency.exponentialRampToValueAtTime(freqs[i], now + 1.2);
      });
    }
    if (audioLabel && isPlaying) {
      audioLabel.textContent = mood === "mist" ? "playing · mist (folklore)" : "playing · hearth (evermore)";
    }
  }

  function drawWave() {
    if (!waveCtx || !waveCanvas) return;
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    waveCtx.clearRect(0, 0, w, h);
    waveCtx.strokeStyle = currentMood === "mist" ? "rgba(27,27,25,0.45)" : "rgba(176,86,38,0.68)";
    waveCtx.lineWidth = 1.25;
    waveCtx.beginPath();

    const amp = isPlaying ? 6.5 : 1.1;
    for (let x = 0; x <= w; x += 3) {
      const env = Math.sin((x / w) * Math.PI);
      const y = h / 2 + Math.sin(x * 0.045 + wavePhase) * amp * env + Math.sin(x * 0.018 - wavePhase * 0.6) * (amp * 0.4) * env;
      if (x === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    }
    waveCtx.stroke();

    if (isPlaying) {
      wavePhase += 0.045;
      requestAnimationFrame(drawWave);
    }
  }

  if (audioBtn) {
    drawWave();
    audioBtn.addEventListener("click", async () => {
      if (!audioCtx) buildAudio();
      if (!audioCtx || !masterGain) return;
      if (audioCtx.state === "suspended") await audioCtx.resume();

      isPlaying = !isPlaying;
      audioBtn.classList.toggle("is-playing", isPlaying);
      audioBtn.setAttribute("aria-pressed", String(isPlaying));
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.exponentialRampToValueAtTime(isPlaying ? 0.34 : 0.0001, now + 0.5);

      audioBtn.innerHTML = isPlaying
        ? '<svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="2.8" height="10"/><rect x="6.2" y="1" width="2.8" height="10"/></svg>'
        : '<svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><polygon points="1,1 10,6 1,11"/></svg>';

      if (audioLabel) {
        audioLabel.textContent = isPlaying
          ? currentMood === "mist" ? "playing · mist (folklore)" : "playing · hearth (evermore)"
          : "play quiet room tone";
      }
      if (isPlaying) requestAnimationFrame(drawWave);
      else drawWave();
    });
  }

  moodBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyMood(btn.dataset.mood || "mist"));
  });
})();

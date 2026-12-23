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
     2. Season Gate — Clean Photographic B&W -> Color Dissolve
     ------------------------------------------------------------------------ */
  const seasonGate = document.getElementById("season-gate");
  const seasonImgFolk = document.getElementById("season-img-folk");
  const seasonImgEver = document.getElementById("season-img-ever");
  const seasonText = document.getElementById("season-text");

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
  let springOffsets = [];
  let springVels = [];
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

    // Act II: evermore braid cover & color swatches
    const everCover = document.querySelector(".ever-spread__cover .plate");
    if (everCover) {
      const r = absRect(everCover);
      pushPt(r.left - (mobile ? -18 : 24), r.cy - 40);
      register(everCover, { radius: 220, dx: 6, dy: -4, rot: 0.7 });
    }

    const swatches = Array.from(document.querySelectorAll(".swatch-strip .swatch"));
    if (swatches.length) {
      const stripRect = absRect(document.querySelector(".swatch-strip"));
      pushPt(stripRect.left + 8, stripRect.cy);
      pushPt(stripRect.right + (mobile ? 0 : 12), stripRect.cy + 18);
      swatches.forEach((sw, i) => {
        register(sw, {
          radius: 150 + i * 16,
          dy: -6,
          rot: i % 2 === 0 ? -5 : 5,
          scale: 1.14,
        });
      });
    }

    // Full-width mossy trunk photo
    const everWide = document.querySelector(".ever-wide .plate");
    if (everWide) {
      const r = absRect(everWide);
      pushPt(r.left + (mobile ? 22 : 60), r.top + 40);
      register(everWide, { radius: 240, dy: -4, rot: -0.4 });
      pushPt(r.right - (mobile ? 22 : 80), r.bottom - 34);
    }

    // Profile plate + Long Pond Studio margin note
    const everProfile = document.querySelector(".ever-duet .plate");
    if (everProfile) {
      const r = absRect(everProfile);
      pushPt(r.right + (mobile ? -18 : 26), r.cy);
      register(everProfile, { radius: 210, dx: -5, dy: -3, rot: -0.75 });
    }
    const marginNote = document.querySelector(".margin-note");
    if (marginNote) {
      const r = absRect(marginNote);
      pushPt(r.left + (mobile ? 12 : -14), r.cy);
      register(marginNote, { radius: 190, dx: 6, dy: -3 });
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
    springOffsets = new Float32Array(splineSamples.length);
    springVels = new Float32Array(splineSamples.length);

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

    if (seasonGate) {
      const p = gateProgress(seasonGate);
      const cross = easeOutCubic(clamp((p - 0.12) / 0.6));

      if (seasonImgEver) seasonImgEver.style.opacity = cross.toFixed(3);
      if (seasonImgFolk) seasonImgFolk.style.opacity = (1 - cross * 0.88).toFixed(3);

      if (!prefersReduced) {
        if (seasonImgFolk) seasonImgFolk.style.transform = `scale(${(1.02 + p * 0.05).toFixed(4)})`;
        if (seasonImgEver) seasonImgEver.style.transform = `scale(${(1.06 - cross * 0.04).toFixed(4)})`;
      }

      const textIn = clamp((p - 0.22) / 0.28);
      const textOut = 1 - clamp((p - 0.78) / 0.22);
      const vis = prefersReduced ? 1 : Math.min(textIn, textOut);
      if (seasonText) {
        seasonText.style.opacity = vis.toFixed(3);
        seasonText.style.transform = `translateY(${((1 - textIn) * 18).toFixed(1)}px)`;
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

    // Smoothly track cursor for silky mouse-bowing physics
    if (pointerActive) {
      smoothMouseX = lerp(smoothMouseX, mouseX, 0.18);
      smoothMouseY = lerp(smoothMouseY, mouseY, 0.18);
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

    // Step smooth damped spring-damper physics on visible vertices
    const pts = [];
    let firstIdx = -1;
    let lastIdx = -1;
    const sigma = 92; // Gaussian falloff width (px) — infinitely smooth
    const invTwoSigma2 = 1 / (2 * sigma * sigma);
    const maxPush = 24;

    for (let i = 0; i < splineSamples.length; i++) {
      const s = splineSamples[i];
      if (s.y < visStart) continue;
      if (s.y > visEnd) break;
      if (firstIdx === -1) firstIdx = i;
      lastIdx = i;
    }

    if (firstIdx !== -1 && !prefersReduced && springOffsets.length === splineSamples.length) {
      // First pass: soft Gaussian cursor force + restoring spring + neighbor coupling
      for (let i = firstIdx; i <= lastIdx; i++) {
        const s = splineSamples[i];
        const sy = s.y - scrollY;
        const baseX = s.x;

        let targetOffset = 0;
        if (pointerActive) {
          const dx = baseX - smoothMouseX;
          const dy = sy - smoothMouseY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 36000) {
            const w = Math.exp(-d2 * invTwoSigma2);
            // Smooth signed push (uses tanh so crossing dx=0 never flips suddenly!)
            const sign = Math.tanh(dx / 28);
            targetOffset = sign * maxPush * w;
          }
        }

        // Neighbor coupling keeps adjacent points flowing like supple silk
        const left = i > 0 ? springOffsets[i - 1] : springOffsets[i];
        const right = i < splineSamples.length - 1 ? springOffsets[i + 1] : springOffsets[i];
        const avgNeighbor = (left + right) * 0.5;

        const cur = springOffsets[i];
        const force = (targetOffset - cur) * 0.1 + (avgNeighbor - cur) * 0.22;
        springVels[i] = (springVels[i] + force) * 0.78;
        springOffsets[i] = cur + springVels[i];
      }
    }

    // Build visible path points
    for (let i = Math.max(0, firstIdx); i <= lastIdx && firstIdx !== -1; i++) {
      const s = splineSamples[i];
      const off = springOffsets.length === splineSamples.length ? springOffsets[i] : 0;
      pts.push({ x: s.x + off, y: s.y - scrollY, docY: s.y });
    }

    const tipPt = samplePointAtY(smoothTipDocY);
    const tipScreenY = tipPt.y - scrollY;
    const tipOff =
      lastIdx >= 0 && springOffsets.length === splineSamples.length
        ? springOffsets[lastIdx] * 0.65
        : 0;
    const tipDrawX = tipPt.x + tipOff;
    if (tipPt.y >= visStart) {
      pts.push({ x: tipDrawX, y: tipScreenY, docY: tipPt.y });
    }

    if (pts.length >= 2) {
      const onLight = isLightAt(smoothTipDocY);
      const wStart = warmthAt(pts[0].docY);
      const wEnd = warmthAt(pts[pts.length - 1].docY);
      const tipWarmth = warmthAt(smoothTipDocY);

      const trace = () => {
        stringCtx.beginPath();
        stringCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          stringCtx.lineTo(pts[i].x, pts[i].y);
        }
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

      // Pass 1: Soft wide outer halo
      stringCtx.strokeStyle = makeGrad(
        onLight ? haloLightSilver : haloDarkSilver,
        onLight ? haloLightGold : haloDarkGold,
        onLight ? 0.18 : 0.34
      );
      stringCtx.lineWidth = onLight ? 7 : 11;
      stringCtx.shadowColor = blendColor(
        onLight ? haloLightSilver : haloDarkSilver,
        onLight ? haloLightGold : haloDarkGold,
        tipWarmth,
        onLight ? 0.32 : 0.85
      );
      stringCtx.shadowBlur = onLight ? 7 : 16;
      trace();
      stringCtx.stroke();

      // Pass 2: Main body filament
      stringCtx.shadowBlur = onLight ? 2 : 6;
      stringCtx.strokeStyle = makeGrad(
        onLight ? bodyLightSilver : bodyDarkSilver,
        onLight ? bodyLightGold : bodyDarkGold,
        onLight ? 0.78 : 0.94
      );
      stringCtx.lineWidth = 2.15;
      trace();
      stringCtx.stroke();

      // Pass 3: Fine bright core
      stringCtx.shadowBlur = 0;
      stringCtx.strokeStyle = makeGrad(
        onLight ? coreLightSilver : coreDarkSilver,
        onLight ? coreLightGold : coreDarkGold,
        onLight ? 0.65 : 0.96
      );
      stringCtx.lineWidth = 0.85;
      trace();
      stringCtx.stroke();
      stringCtx.restore();

      // Glowing leading tip (silver in folklore -> warm gold in evermore)
      const pulse = 1 + Math.sin(now * 0.0055) * 0.2;
      const tipGrad = stringCtx.createRadialGradient(
        tipDrawX,
        tipScreenY,
        0,
        tipDrawX,
        tipScreenY,
        18 * pulse
      );
      tipGrad.addColorStop(0, blendColor([255, 255, 255], [255, 252, 226], tipWarmth, 1));
      tipGrad.addColorStop(0.28, blendColor([195, 195, 190], [248, 200, 88], tipWarmth, 0.76));
      tipGrad.addColorStop(1, blendColor([120, 120, 116], [218, 146, 42], tipWarmth, 0));

      stringCtx.fillStyle = tipGrad;
      stringCtx.beginPath();
      stringCtx.arc(tipDrawX, tipScreenY, 18 * pulse, 0, Math.PI * 2);
      stringCtx.fill();

      // Emit drifting dust sparks (silver in folklore, gold in evermore)
      if (!prefersReduced) {
        if (tipSpeed > 0.5 || Math.random() < 0.24) {
          const count = tipSpeed > 6 ? 3 : 1;
          for (let k = 0; k < count; k++) {
            spawnSpark(tipDrawX, tipPt.y, clamp(tipSpeed / 12));
          }
        }
        if (Math.random() < 0.14 && pts.length > 4) {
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
     5. Tracklist Thread Filter
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const trackRows = document.querySelectorAll(".track-row");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter || "all";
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

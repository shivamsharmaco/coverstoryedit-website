/* ==========================================================================
   DUNE: PART THREE — Scroll Transitions & Interactive Craft
   - Act I -> II: Solar Eclipse totality fade
   - Act II -> III: Photographic worm-rider pan + volumetric dust storm (L -> R)
     (zero drawn cartoon worm shapes)
   - Interactive 2.39:1 <-> 1.43:1 IMAX 70mm gate matte toggle
   - Optional Web Audio desert drone (muted by default)
   ========================================================================== */

(function () {
  var prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function getProgress(el) {
    if (!el) return 0;
    var rect = el.getBoundingClientRect();
    var scrollable = el.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  var prologueImg = document.getElementById("prologue-eclipse");
  var prologueCue = document.getElementById("prologue-cue");

  var chapterItems = Array.prototype.slice.call(
    document.querySelectorAll(".chapter-rail__item")
  );
  var chapterSections = chapterItems.map(function (item) {
    return document.getElementById(item.getAttribute("data-target"));
  });

  function updateActiveChapter() {
    if (!chapterItems.length) return;
    var probe = window.innerHeight * 0.42;
    var activeIdx = 0;
    for (var i = 0; i < chapterSections.length; i++) {
      var sec = chapterSections[i];
      if (!sec) continue;
      if (sec.getBoundingClientRect().top <= probe) {
        activeIdx = i;
      }
    }
    for (var j = 0; j < chapterItems.length; j++) {
      var isAct = j === activeIdx;
      chapterItems[j].classList.toggle("is-active", isAct);
      if (isAct) chapterItems[j].setAttribute("aria-current", "true");
      else chapterItems[j].removeAttribute("aria-current");
    }
  }

  var eclipseGate = document.getElementById("eclipse-gate");
  var eclipseCanvas = document.getElementById("eclipse-canvas");
  var eCtx = eclipseCanvas ? eclipseCanvas.getContext("2d") : null;
  var eclipseTitle = document.getElementById("eclipse-gate-title");
  var ew = 0;
  var eh = 0;
  var edpr = 1;

  var wormGate = document.getElementById("worm-gate");
  var wormReveal = document.getElementById("worm-reveal");
  var wormPanImg = document.getElementById("worm-pan-img");
  var wormCanvas = document.getElementById("worm-canvas");

  var sbGate = document.getElementById("stoneburner-gate");
  var sbColumn = document.getElementById("sb-column");
  var sbBlind = document.getElementById("sb-blind");
  var sbWhiteout = document.getElementById("sb-whiteout");
  var sbWarmWash = document.getElementById("sb-warm-wash");
  var sbDaylight = document.getElementById("sb-daylight");
  var wCtx = wormCanvas ? wormCanvas.getContext("2d") : null;
  var cw = 0;
  var ch = 0;
  var dpr = 1;

  // Deterministic dust & sand grain particles for pure photographic atmosphere
  var grains = [];
  var plumes = [];
  var seed = 8821;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  for (var i = 0; i < 220; i++) {
    grains.push({
      xOff: (rand() - 0.5) * 0.85,
      y: rand(),
      len: 12 + rand() * 110,
      thick: 0.6 + rand() * 2.1,
      alpha: 0.08 + rand() * 0.36,
      drift: 0.65 + rand() * 0.75,
      warm: rand() > 0.28
    });
  }

  for (var j = 0; j < 44; j++) {
    plumes.push({
      xOff: (rand() - 0.5) * 0.58,
      y: rand(),
      rad: 0.18 + rand() * 0.34,
      tone: rand(),
      alpha: 0.22 + rand() * 0.44
    });
  }

  function resizeWormCanvas() {
    if (!wormCanvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = wormCanvas.clientWidth || window.innerWidth;
    ch = wormCanvas.clientHeight || window.innerHeight;
    wormCanvas.width = Math.round(cw * dpr);
    wormCanvas.height = Math.round(ch * dpr);
  }

  function drawDustWall(progress) {
    if (!wCtx || cw === 0 || ch === 0) return;
    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wCtx.clearRect(0, 0, cw, ch);

    var frontX = (-0.28 + progress * 1.56) * cw;
    var intensity =
      smoothstep(0.0, 0.16, progress) * (1 - smoothstep(0.84, 1.0, progress));
    if (intensity <= 0.004) return;

    // 1. Broad soft sandstorm veil sweeping left -> right
    var curtain = wCtx.createLinearGradient(frontX - cw * 0.55, 0, frontX + cw * 0.32, 0);
    curtain.addColorStop(0.0, "rgba(13, 10, 7, 0)");
    curtain.addColorStop(0.28, "rgba(92, 42, 16, " + (0.48 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.56, "rgba(176, 98, 38, " + (0.72 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.78, "rgba(222, 168, 92, " + (0.58 * intensity).toFixed(3) + ")");
    curtain.addColorStop(1.0, "rgba(239, 230, 210, 0)");
    wCtx.fillStyle = curtain;
    wCtx.fillRect(0, 0, cw, ch);

    // 2. Layered billowing clouds of backlit desert dust (no solid shapes)
    for (var p = 0; p < plumes.length; p++) {
      var pl = plumes[p];
      var px = frontX + pl.xOff * cw;
      var py = pl.y * ch + Math.sin(progress * Math.PI * 3 + p) * 14 * intensity;
      var r = pl.rad * Math.max(cw, ch) * 0.72;
      var g = wCtx.createRadialGradient(px, py, r * 0.04, px, py, r);

      if (pl.tone > 0.52) {
        g.addColorStop(0, "rgba(234, 184, 108, " + (pl.alpha * 0.48 * intensity).toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(168, 86, 30, " + (pl.alpha * 0.24 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(168, 86, 30, 0)");
      } else {
        g.addColorStop(0, "rgba(28, 15, 8, " + (pl.alpha * 0.52 * intensity).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(74, 34, 12, " + (pl.alpha * 0.26 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(13, 10, 7, 0)");
      }
      wCtx.fillStyle = g;
      wCtx.beginPath();
      wCtx.arc(px, py, r, 0, Math.PI * 2);
      wCtx.fill();
    }

    // 3. Fine high-velocity horizontal sand streaks
    for (var s = 0; s < grains.length; s++) {
      var gr = grains[s];
      var gx = frontX + gr.xOff * cw * gr.drift;
      var gy = gr.y * ch + Math.sin(progress * 5 + s) * 3;
      var ga = gr.alpha * intensity;
      wCtx.strokeStyle = gr.warm
        ? "rgba(244, 212, 156, " + ga.toFixed(3) + ")"
        : "rgba(38, 18, 9, " + (ga * 0.65).toFixed(3) + ")";
      wCtx.lineWidth = gr.thick;
      wCtx.beginPath();
      wCtx.moveTo(gx - gr.len * (0.5 + intensity * 0.8), gy);
      wCtx.lineTo(gx, gy);
      wCtx.stroke();
    }
  }

  // Photorealistic procedural total solar eclipse (baked once offscreen at startup for 60fps scroll)
  function eHash2(ix, iy) {
    var n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function eNoise(x, y) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx);
    var uy = fy * fy * (3 - 2 * fy);
    var a = eHash2(ix, iy);
    var b = eHash2(ix + 1, iy);
    var c = eHash2(ix, iy + 1);
    var d = eHash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function eFbm(x, y, octaves) {
    var val = 0;
    var amp = 0.5;
    var freq = 1;
    for (var i = 0; i < octaves; i++) {
      val += amp * eNoise(x * freq, y * freq);
      freq *= 2.09;
      amp *= 0.48;
    }
    return val;
  }
  function ePnoise(angle, freq, seedY, octaves) {
    return eFbm(
      Math.cos(angle) * freq + 12.3,
      Math.sin(angle) * freq + seedY,
      octaves
    );
  }
  function eFilmic(x) {
    var v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    return clamp(v, 0, 1);
  }

  var eclipseTexSize = 640;
  var eclipseBaseCanvas = null;
  var eclipseFlareCanvas = null;

  function bakeEclipseTextures() {
    if (eclipseBaseCanvas && eclipseFlareCanvas) return;
    eclipseBaseCanvas = document.createElement("canvas");
    eclipseBaseCanvas.width = eclipseTexSize;
    eclipseBaseCanvas.height = eclipseTexSize;
    var bCtx = eclipseBaseCanvas.getContext("2d");

    eclipseFlareCanvas = document.createElement("canvas");
    eclipseFlareCanvas.width = eclipseTexSize;
    eclipseFlareCanvas.height = eclipseTexSize;
    var fCtx = eclipseFlareCanvas.getContext("2d");

    var bImg = bCtx.createImageData(eclipseTexSize, eclipseTexSize);
    var fImg = fCtx.createImageData(eclipseTexSize, eclipseTexSize);
    var bd = bImg.data;
    var fd = fImg.data;

    var half = eclipseTexSize * 0.5;
    var R = eclipseTexSize * 0.19;
    var flareAngle = -0.14;
    var sunOff = R * 0.064;
    var sx = Math.cos(flareAngle) * sunOff;
    var sy = Math.sin(flareAngle) * sunOff;
    var fx = Math.cos(flareAngle) * R * 1.004;
    var fy = Math.sin(flareAngle) * R * 1.004;
    var tCos = Math.cos(flareAngle);
    var tSin = Math.sin(flareAngle);

    for (var py = 0; py < eclipseTexSize; py++) {
      var dy = py - half;
      for (var px = 0; px < eclipseTexSize; px++) {
        var dx = px - half;
        var r = Math.hypot(dx, dy) / R;
        var rSun = Math.hypot(dx - sx, dy - sy) / R;
        var ang = Math.atan2(dy, dx);

        var bdx = dx - fx;
        var bdy = dy - fy;
        var br = Math.hypot(bdx, bdy) / R;
        var bang = Math.atan2(bdy, bdx);
        var localRad = (bdx * tCos + bdy * tSin) / R;

        var moonMask = 1 - smoothstep(0.986, 1.012, r);
        var skyMask = smoothstep(0.990, 1.016, r);
        var borderFade = 1 - smoothstep(0.74, 0.98, Math.hypot(dx, dy) / half);

        // --- BASE LAYER: smoky peach-amber corona + warm dark umber earthshine ---
        var brR = 0;
        var brG = 0;
        var brB = 0;

        if (moonMask > 0.001) {
          var rightWarm = smoothstep(-0.75, 0.96, dx / R);
          var veil =
            Math.exp(-br * 1.55) * 0.072 +
            Math.exp(-br * br * 3.0) * 0.14 +
            rightWarm * 0.014;
          brR += moonMask * (0.004 + veil * 0.95);
          brG += moonMask * (0.002 + veil * 0.36);
          brB += moonMask * (0.001 + veil * 0.12);
        }

        if (skyMask > 0.001) {
          var dr = Math.max(0, r - 1.0);
          var tuft1 = ePnoise(ang, 3.2, 2.7, 4);
          var tuft2 = ePnoise(ang + 0.6, 8.2, 7.1, 3);
          var patch = 0.48 + 0.78 * ePnoise(ang + 0.25, 1.6, 4.3, 3);
          var wisp = (0.42 + tuft1 * 0.85 + tuft2 * 0.32) * patch;
          var radNoise = eFbm(
            Math.cos(ang) * (2.8 + dr * 4.5) + 5.1,
            Math.sin(ang) * (2.8 + dr * 4.5) + 2.3,
            3
          );
          var fineFil =
            Math.pow(ePnoise(ang, 16.0, 3.1, 2), 2.4) *
            Math.exp(-dr / 0.12) *
            0.26;
          var softRim = Math.exp(-dr / (0.022 + 0.026 * tuft1)) * 0.48;
          var smokeHalo =
            Math.exp(-dr / (0.095 + 0.13 * tuft2)) *
            (0.36 + 0.88 * radNoise) *
            0.5;
          var edgeDie = Math.exp(-dr * dr * 5.2);
          var corona = (softRim + smokeHalo + fineFil) * wisp * edgeDie * skyMask;

          brR += corona * 1.15;
          brG += corona * 0.52;
          brB += corona * 0.2;
        }

        var g = (eHash2(px * 0.83, py * 1.13) - 0.5) * 0.011;
        brR = brR * borderFade + 0.004 + g;
        brG = brG * borderFade + 0.002 + g * 0.78;
        brB = brB * borderFade + 0.001 + g * 0.55;

        // --- FLARE LAYER: curved crescent diamond-ring + optical halation + diffraction needles ---
        var sunExpose =
          (1 - smoothstep(0.935, 1.07, rSun)) * smoothstep(0.89, 1.015, r);
        var angDiff = Math.atan2(
          Math.sin(ang - flareAngle),
          Math.cos(ang - flareAngle)
        );
        var arcClamp = Math.exp(-Math.pow(angDiff / 0.31, 2));
        var hotCrescent = sunExpose * arcClamp * 2.55;
        var coreBall =
          Math.exp(-Math.pow(br / 0.22, 1.8)) *
          1.95 *
          (0.45 + 0.55 * smoothstep(-0.18, 0.05, localRad));

        var halo =
          Math.exp(-br * 3.0) * 0.72 +
          Math.exp(-br * 1.35) * 0.15 +
          Math.exp(-br * 0.65) * 0.024;

        var needles =
          Math.pow(Math.max(0, Math.cos(bang + 0.52)), 95.0) * 0.62 +
          Math.pow(Math.max(0, Math.cos(bang - 0.68)), 88.0) * 0.64 +
          Math.pow(Math.max(0, Math.cos(bang - 1.05)), 110.0) * 0.38 +
          Math.pow(Math.max(0, Math.cos(bang + 1.02)), 115.0) * 0.28 +
          Math.pow(Math.max(0, Math.cos(bang - 0.08)), 52.0) * 0.26 +
          Math.pow(Math.max(0, Math.cos(bang - 2.68)), 80.0) * 0.06;
        var microRays = Math.pow(ePnoise(bang, 14.0, 5.8, 3), 4.0) * 0.42;
        var rayVis = 0.06 + 0.94 * smoothstep(-0.06, 0.12, localRad);
        var rayFade = Math.exp(-br * 1.75) * (1 - smoothstep(1.65, 2.25, br));
        var spikes = (needles + microRays) * rayFade * rayVis * 0.86;

        var hot = hotCrescent + coreBall;
        var flR = (hot * 1.04 + (halo + spikes) * 1.15) * borderFade;
        var flG = (hot * 0.89 + (halo + spikes) * 0.47) * borderFade;
        var flB = (hot * 0.64 + (halo + spikes) * 0.16) * borderFade;

        // Tone-map base strictly; tone-map flare additively with clean alpha transparency
        var idx = (py * eclipseTexSize + px) * 4;
        bd[idx] = Math.round(Math.pow(eFilmic(brR), 0.88) * 255);
        bd[idx + 1] = Math.round(Math.pow(eFilmic(brG), 0.92) * 255);
        bd[idx + 2] = Math.round(Math.pow(eFilmic(brB), 0.95) * 255);
        bd[idx + 3] = 255;

        fd[idx] = Math.round(Math.pow(eFilmic(flR), 0.88) * 255);
        fd[idx + 1] = Math.round(Math.pow(eFilmic(flG), 0.92) * 255);
        fd[idx + 2] = Math.round(Math.pow(eFilmic(flB), 0.95) * 255);
        fd[idx + 3] = 255;
      }
    }

    bCtx.putImageData(bImg, 0, 0);
    fCtx.putImageData(fImg, 0, 0);
  }

  function resizeEclipseCanvas() {
    if (!eclipseCanvas) return;
    edpr = Math.min(window.devicePixelRatio || 1, 2);
    ew = eclipseCanvas.clientWidth || window.innerWidth;
    eh = eclipseCanvas.clientHeight || window.innerHeight;
    eclipseCanvas.width = Math.round(ew * edpr);
    eclipseCanvas.height = Math.round(eh * edpr);
    bakeEclipseTextures();
  }

  function drawTotalEclipse(progress) {
    if (!eCtx || ew === 0 || eh === 0) return;
    if (!eclipseBaseCanvas || !eclipseFlareCanvas) bakeEclipseTextures();

    eCtx.setTransform(edpr, 0, 0, edpr, 0, 0);
    eCtx.clearRect(0, 0, ew, eh);

    var gateAlpha =
      smoothstep(0.0, 0.16, progress) * (1 - smoothstep(0.84, 1.0, progress));
    if (gateAlpha <= 0.004) return;

    // Monumental photographic eclipse scale (fits cleanly inside both desktop & mobile viewports)
    var drawSize = Math.min(ew * (ew < 640 ? 1.52 : 1.24), eh * 1.56);
    var breathe = 0.985 + smoothstep(0.0, 1.0, progress) * 0.035;
    var size = drawSize * breathe;
    var dx = (ew - size) * 0.5;
    var dy = (eh - size) * 0.5;

    // Diamond-ring flare glows richly across the whole gate, dimming just softly at exact center for title calm
    var centerDip = Math.exp(-Math.pow((progress - 0.5) / 0.2, 2));
    var flareAlpha = clamp(1.04 - centerDip * 0.24, 0.72, 1.0);
    var flareRot = (progress - 0.5) * 0.06;

    eCtx.save();
    eCtx.globalAlpha = gateAlpha;
    eCtx.drawImage(eclipseBaseCanvas, dx, dy, size, size);

    // Subtle optical diamond-ring flare composited additively on top (60fps zero-lag!)
    eCtx.save();
    eCtx.globalCompositeOperation = "lighter";
    eCtx.globalAlpha = gateAlpha * flareAlpha;
    eCtx.translate(ew * 0.5, eh * 0.5);
    eCtx.rotate(flareRot);
    eCtx.drawImage(eclipseFlareCanvas, -size * 0.5, -size * 0.5, size, size);
    eCtx.restore();

    eCtx.restore();
  }

  function tick() {
    updateActiveChapter();

    var scrollY = window.scrollY || window.pageYOffset || 0;
    if (prologueCue) {
      var cueOp = clamp(1 - scrollY / 160, 0, 1);
      prologueCue.style.opacity = cueOp.toFixed(3);
      prologueCue.style.pointerEvents = cueOp > 0.08 ? "auto" : "none";
    }

    if (prefersReduced) {
      drawTotalEclipse(0.5);
      return;
    }

    if (prologueImg) {
      var pRatio = clamp(scrollY / window.innerHeight, 0, 1.2);
      prologueImg.style.transform =
        "scale(" + (1.03 + pRatio * 0.12).toFixed(3) + ")";
      prologueImg.style.opacity = clamp(0.9 - pRatio * 0.45, 0.25, 0.9).toFixed(3);
    }

    if (eclipseGate && eclipseCanvas && eclipseTitle) {
      var ep = getProgress(eclipseGate);
      drawTotalEclipse(ep);

      var tOp = smoothstep(0.32, 0.46, ep) * (1 - smoothstep(0.62, 0.78, ep));
      eclipseTitle.style.opacity = tOp.toFixed(3);
      eclipseTitle.style.transform =
        "translate3d(0," + ((1 - tOp) * 10).toFixed(1) + "px,0)";
    }

    if (wormGate && wormReveal) {
      var wp = getProgress(wormGate);
      var revealed = clamp((-0.05 + wp * 1.12) * 100, 0, 100);
      wormReveal.style.clipPath =
        "inset(0 " + (100 - revealed).toFixed(2) + "% 0 0)";

      if (wormPanImg) {
        // Real worm-rider photograph sweeps deliberately across the entire screen over 270vh scroll travel
        var panX = -82 + wp * 164;
        var panOp =
          smoothstep(0.05, 0.18, wp) * (1 - smoothstep(0.80, 0.95, wp)) * 0.94;
        wormPanImg.style.transform =
          "translate3d(" + panX.toFixed(2) + "%, 0, 0) scale(1.06)";
        wormPanImg.style.opacity = panOp.toFixed(3);
      }

      drawDustWall(wp);
    }

    /* Transition II: Movie-accurate Stoneburner -> luminous warm cream (zero muddy gray dip) */
    if (sbGate && sbColumn && sbBlind && sbWhiteout && sbWarmWash && sbDaylight) {
      var sp = getProgress(sbGate);

      // Phase 1 (0.04 - 0.36): Narrow vertical pillar of pure white light ignites in pitch black, then widens across viewport
      var colOp = smoothstep(0.04, 0.12, sp) * (1 - smoothstep(0.34, 0.44, sp));
      var colProgress = clamp((sp - 0.10) / 0.24, 0, 1);
      var colScaleX = 0.15 + Math.pow(colProgress, 2.7) * 98;
      sbColumn.style.opacity = colOp.toFixed(3);
      sbColumn.style.transform =
        "translateX(-50%) scaleX(" + colScaleX.toFixed(2) + ")";

      // Phase 2 (0.22 - 0.72): Pure white flash peaks at 1.0, sealing black completely before warming into Arrakeen cream
      var burnUp = smoothstep(0.22, 0.34, sp);
      var burnRelease = 1 - smoothstep(0.42, 0.74, sp);
      var whiteOp = burnUp * burnRelease;
      sbWhiteout.style.opacity = whiteOp.toFixed(3);

      // Phase 3 (0.30 - 0.42): Warm cream parchment rises to 1.0 UNDERNEATH the white flash so zero dark background bleeds through
      var warmOp = smoothstep(0.30, 0.40, sp);
      sbWarmWash.style.opacity = warmOp.toFixed(3);

      // Phase 4 (0.38 - 0.80): High-contrast warm monochrome silhouette echo gently burns into the sunlit cream paper
      var blindOp =
        smoothstep(0.38, 0.52, sp) * (1 - smoothstep(0.64, 0.82, sp)) * 0.78;
      var blindScale = 1.04 - clamp((sp - 0.38) / 0.44, 0, 1) * 0.04;
      sbBlind.style.opacity = blindOp.toFixed(3);
      sbBlind.style.transform = "scale(" + blindScale.toFixed(3) + ")";

      // Phase 5 (0.68 - 0.90): Arrakeen title settles effortlessly on the matched #efe6d2 surface
      var dayOp = smoothstep(0.68, 0.90, sp);
      var dayY = (1 - dayOp) * 14;
      sbDaylight.style.opacity = dayOp.toFixed(3);
      sbDaylight.style.transform = "translate3d(0," + dayY.toFixed(1) + "px,0)";
    }
  }

  var rafPending = false;
  function requestTick() {
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(function () {
        tick();
        rafPending = false;
      });
    }
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener(
    "resize",
    function () {
      resizeEclipseCanvas();
      resizeWormCanvas();
      requestTick();
    },
    { passive: true }
  );

  resizeEclipseCanvas();
  resizeWormCanvas();
  tick();

  /* Interactive 2.39:1 <-> 1.43:1 IMAX 70mm gate comparator */
  var matteTop = document.getElementById("imax-matte-top");
  var matteBottom = document.getElementById("imax-matte-bottom");
  var imaxSpec = document.getElementById("imax-spec");
  var btnScope = document.getElementById("btn-scope");
  var btnImax = document.getElementById("btn-imax");

  function setImaxMode(mode) {
    if (!matteTop || !matteBottom || !btnScope || !btnImax) return;
    if (mode === "scope") {
      matteTop.style.height = "20.1%";
      matteBottom.style.height = "20.1%";
      btnScope.classList.add("is-active");
      btnImax.classList.remove("is-active");
      if (imaxSpec) imaxSpec.textContent = "Standard Scope (2.39:1)";
    } else {
      matteTop.style.height = "0%";
      matteBottom.style.height = "0%";
      btnImax.classList.add("is-active");
      btnScope.classList.remove("is-active");
      if (imaxSpec) imaxSpec.textContent = "Full 70mm IMAX (1.43:1)";
    }
  }

  if (btnScope && btnImax) {
    btnScope.addEventListener("click", function () {
      setImaxMode("scope");
    });
    btnImax.addEventListener("click", function () {
      setImaxMode("imax");
    });
    setImaxMode("imax");
  }

  /* Optional Web Audio ambient drone (muted default) */
  var droneBtn = document.getElementById("drone-btn");
  var droneLabel = document.getElementById("drone-label");
  var droneWave = document.getElementById("drone-wave");
  var waveCtx = droneWave ? droneWave.getContext("2d") : null;
  var audioCtx = null;
  var masterGain = null;
  var isPlaying = false;
  var waveRaf = null;
  var wavePhase = 0;

  function drawWave() {
    if (!waveCtx || !droneWave) return;
    var w = droneWave.width;
    var h = droneWave.height;
    waveCtx.clearRect(0, 0, w, h);
    waveCtx.beginPath();
    var amp = isPlaying ? 6.5 : 0.6;
    for (var x = 0; x <= w; x += 2) {
      var env = Math.sin((x / w) * Math.PI);
      var y =
        h / 2 +
        Math.sin(x * 0.045 + wavePhase) * amp * env +
        Math.sin(x * 0.11 - wavePhase * 1.6) * (amp * 0.4) * env;
      if (x === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    }
    waveCtx.strokeStyle = isPlaying ? "#eae4d8" : "rgba(234, 228, 216, 0.28)";
    waveCtx.lineWidth = 1.2;
    waveCtx.stroke();

    if (isPlaying) {
      wavePhase += 0.065;
      waveRaf = window.requestAnimationFrame(drawWave);
    }
  }

  function startDrone() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0;

      var filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 185;
      filter.Q.value = 2.4;

      var freqs = [36.71, 55.0, 73.42, 37.05];
      var gains = [0.28, 0.18, 0.08, 0.16];
      for (var i = 0; i < freqs.length; i++) {
        var osc = audioCtx.createOscillator();
        osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
        osc.frequency.value = freqs[i];
        var g = audioCtx.createGain();
        g.gain.value = gains[i];
        osc.connect(g);
        g.connect(filter);
        osc.start();
      }

      var bufSize = audioCtx.sampleRate * 2;
      var buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      var data = buf.getChannelData(0);
      for (var n = 0; n < bufSize; n++) {
        data[n] = (Math.random() * 2 - 1) * 0.25;
      }
      var noise = audioCtx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      var nFilter = audioCtx.createBiquadFilter();
      nFilter.type = "bandpass";
      nFilter.frequency.value = 240;
      nFilter.Q.value = 3.2;
      var nGain = audioCtx.createGain();
      nGain.gain.value = 0.08;
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(masterGain);
      noise.start();

      filter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") audioCtx.resume();
    var now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0.32, now + 1.4);
  }

  function stopDrone() {
    if (!audioCtx || !masterGain) return;
    var now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0.0, now + 0.9);
  }

  if (droneBtn) {
    droneBtn.addEventListener("click", function () {
      isPlaying = !isPlaying;
      droneBtn.classList.toggle("is-playing", isPlaying);
      droneBtn.setAttribute("aria-pressed", String(isPlaying));
      droneBtn.innerHTML = isPlaying
        ? '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1" width="3" height="10"/><rect x="7" y="1" width="3" height="10"/></svg>'
        : '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><polygon points="2,1 11,6 2,11"/></svg>';
      if (droneLabel) {
        droneLabel.textContent = isPlaying
          ? "Ambient desert drone (playing)"
          : "Play ambient desert drone";
      }
      if (isPlaying) {
        startDrone();
        drawWave();
      } else {
        stopDrone();
        if (waveRaf) window.cancelAnimationFrame(waveRaf);
        drawWave();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && isPlaying) {
        stopDrone();
        if (waveRaf) window.cancelAnimationFrame(waveRaf);
      } else if (!document.hidden && isPlaying) {
        startDrone();
        drawWave();
      }
    });
    drawWave();
  }
})();

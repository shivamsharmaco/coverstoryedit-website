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

  // Deterministic soft organic gas corona plumes (wide asymmetric equatorial streamers)
  var rays = [];
  var eSeed = 3109;
  function erand() {
    eSeed = (eSeed * 16807) % 2147483647;
    return (eSeed - 1) / 2147483646;
  }
  for (var ri = 0; ri < 34; ri++) {
    var baseAng = (ri / 34) * Math.PI * 2 + (erand() - 0.5) * 0.34;
    var eq = Math.pow(Math.abs(Math.cos(baseAng)), 2.2);
    rays.push({
      angle: baseAng,
      dist: 0.97 + eq * 0.22 + erand() * 0.14,
      rx: 0.42 + eq * 0.98 + erand() * 0.55,
      ry: 0.20 + erand() * 0.26,
      alpha: 0.032 + eq * 0.025 + erand() * 0.055,
      warm: erand() > 0.28
    });
  }

  function resizeEclipseCanvas() {
    if (!eclipseCanvas) return;
    edpr = Math.min(window.devicePixelRatio || 1, 2);
    ew = eclipseCanvas.clientWidth || window.innerWidth;
    eh = eclipseCanvas.clientHeight || window.innerHeight;
    eclipseCanvas.width = Math.round(ew * edpr);
    eclipseCanvas.height = Math.round(eh * edpr);
  }

  function drawTotalEclipse(progress) {
    if (!eCtx || ew === 0 || eh === 0) return;
    eCtx.setTransform(edpr, 0, 0, edpr, 0, 0);
    eCtx.clearRect(0, 0, ew, eh);

    var cx = ew * 0.5;
    var cy = eh * 0.5;
    var sunR = Math.min(ew, eh) * 0.265;

    var gateAlpha =
      smoothstep(0.0, 0.16, progress) * (1 - smoothstep(0.84, 1.0, progress));
    if (gateAlpha <= 0.004) return;

    // Smooth lunar transit from upper-left across exact totality (0.50) to lower-right
    var transit = (progress - 0.5) * 1.48;
    var moonOffsetX = transit * sunR * 1.18;
    var moonOffsetY = transit * sunR * 0.40;
    var dist = Math.hypot(moonOffsetX, moonOffsetY) / sunR;

    var totality = Math.exp(-Math.pow(dist / 0.2, 2));
    var diamond =
      Math.exp(-Math.pow((dist - 0.15) / 0.13, 2)) * (1 - totality * 0.72);

    eCtx.save();
    eCtx.globalAlpha = gateAlpha;

    // 1. Deep atmospheric outer corona falloff
    var outerR = sunR * (2.65 + totality * 0.75);
    var coronaGrad = eCtx.createRadialGradient(cx, cy, sunR * 0.9, cx, cy, outerR);
    coronaGrad.addColorStop(0.0, "rgba(255, 236, 194, " + (0.62 + totality * 0.24).toFixed(3) + ")");
    coronaGrad.addColorStop(0.14, "rgba(226, 134, 48, " + (0.34 + totality * 0.18).toFixed(3) + ")");
    coronaGrad.addColorStop(0.38, "rgba(140, 48, 12, " + (0.16 + totality * 0.1).toFixed(3) + ")");
    coronaGrad.addColorStop(0.72, "rgba(48, 14, 4, 0.06)");
    coronaGrad.addColorStop(1.0, "rgba(6, 4, 3, 0)");
    eCtx.fillStyle = coronaGrad;
    eCtx.beginPath();
    eCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
    eCtx.fill();

    // 2. Soft asymmetric equatorial corona streamers (wide diffused plasma clouds)
    eCtx.save();
    eCtx.translate(cx, cy);
    eCtx.rotate(-0.18 + progress * 0.08);
    eCtx.globalCompositeOperation = "lighter";
    for (var i = 0; i < rays.length; i++) {
      var r = rays[i];
      var a = r.alpha * (0.58 + totality * 0.72);
      eCtx.save();
      eCtx.rotate(r.angle);
      eCtx.translate(sunR * r.dist, 0);
      eCtx.scale(r.rx * (1 + totality * 0.28), r.ry);
      var pg = eCtx.createRadialGradient(0, 0, 0, 0, 0, sunR);
      pg.addColorStop(
        0,
        r.warm
          ? "rgba(255, 224, 158, " + a.toFixed(3) + ")"
          : "rgba(218, 102, 34, " + (a * 0.85).toFixed(3) + ")"
      );
      pg.addColorStop(0.45, "rgba(164, 56, 14, " + (a * 0.34).toFixed(3) + ")");
      pg.addColorStop(1, "rgba(0, 0, 0, 0)");
      eCtx.fillStyle = pg;
      eCtx.beginPath();
      eCtx.arc(0, 0, sunR, 0, Math.PI * 2);
      eCtx.fill();
      eCtx.restore();
    }
    eCtx.restore();

    // 3. Solar photosphere + razor-thin chromosphere halo (drawn BEFORE the moon)
    var photGrad = eCtx.createRadialGradient(cx, cy, sunR * 0.82, cx, cy, sunR * 1.035);
    photGrad.addColorStop(0.0, "#fffdf6");
    photGrad.addColorStop(0.86, "#ffeed0");
    photGrad.addColorStop(0.95, "#ffae47");
    photGrad.addColorStop(1.0, "rgba(196, 67, 14, 0)");
    eCtx.fillStyle = photGrad;
    eCtx.beginPath();
    eCtx.arc(cx, cy, sunR * 1.035, 0, Math.PI * 2);
    eCtx.fill();

    // Fine incandescent chromosphere rim hugging the lunar silhouette
    eCtx.save();
    eCtx.strokeStyle = "rgba(255, 238, 188, " + (0.38 + totality * 0.56).toFixed(3) + ")";
    eCtx.lineWidth = 1.6;
    eCtx.beginPath();
    eCtx.arc(cx, cy, sunR * 1.001, 0, Math.PI * 2);
    eCtx.stroke();
    eCtx.restore();

    // 4. Knife-edge solid lunar silhouette transiting cleanly OVER the sun and chromosphere
    var moonX = cx + moonOffsetX;
    var moonY = cy + moonOffsetY;
    var moonR = sunR * 0.996;
    eCtx.fillStyle = "#060403";
    eCtx.beginPath();
    eCtx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    eCtx.fill();

    // 5. Diamond-ring grazing limb flare on approach and departure
    if (diamond > 0.03) {
      var side = transit <= 0 ? 1 : -1;
      var fAng = side > 0 ? 0.33 : -2.81;
      var fx = cx + Math.cos(fAng) * sunR * 1.002;
      var fy = cy + Math.sin(fAng) * sunR * 1.002;

      eCtx.save();
      eCtx.globalCompositeOperation = "lighter";
      var dR = sunR * (0.44 + diamond * 0.52);
      var dGrad = eCtx.createRadialGradient(fx, fy, 1, fx, fy, dR);
      dGrad.addColorStop(0.0, "rgba(255, 253, 242, " + clamp(diamond * 1.1, 0, 1).toFixed(3) + ")");
      dGrad.addColorStop(0.14, "rgba(255, 214, 130, " + (diamond * 0.7).toFixed(3) + ")");
      dGrad.addColorStop(0.45, "rgba(196, 78, 18, " + (diamond * 0.2).toFixed(3) + ")");
      dGrad.addColorStop(1.0, "rgba(0, 0, 0, 0)");
      eCtx.fillStyle = dGrad;
      eCtx.beginPath();
      eCtx.arc(fx, fy, dR, 0, Math.PI * 2);
      eCtx.fill();

      var streakW = sunR * 2.1 * diamond;
      var sGrad = eCtx.createLinearGradient(fx - streakW, fy, fx + streakW, fy);
      sGrad.addColorStop(0.0, "rgba(255, 214, 132, 0)");
      sGrad.addColorStop(0.5, "rgba(255, 246, 218, " + (diamond * 0.85).toFixed(3) + ")");
      sGrad.addColorStop(1.0, "rgba(255, 214, 132, 0)");
      eCtx.fillStyle = sGrad;
      eCtx.fillRect(fx - streakW, fy - 1.0, streakW * 2, 2.0);
      eCtx.restore();
    }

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

      var tOp = smoothstep(0.34, 0.46, ep) * (1 - smoothstep(0.62, 0.78, ep));
      eclipseTitle.style.opacity = tOp.toFixed(3);
      eclipseTitle.style.transform =
        "translate3d(0," + ((1 - tOp) * 10).toFixed(1) + "px,0)";
    }

    if (wormGate && wormReveal) {
      var wp = getProgress(wormGate);
      var revealed = clamp((-0.12 + wp * 1.28) * 100, 0, 100);
      wormReveal.style.clipPath =
        "inset(0 " + (100 - revealed).toFixed(2) + "% 0 0)";

      if (wormPanImg) {
        // Real worm-rider photograph glides across the entire screen inside the dust wall
        var panX = -92 + wp * 184;
        var panOp =
          smoothstep(0.08, 0.26, wp) * (1 - smoothstep(0.74, 0.94, wp)) * 0.9;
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

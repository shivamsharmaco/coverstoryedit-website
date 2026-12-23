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

  // Photorealistic procedural transiting total solar eclipse
  // (3 textures baked once at startup -> real moving lunar transit at 60fps, zero external image)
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
  var moonTexSize = 320;
  var eclipseSunRFrac = 0.19; // moon/sun radius as fraction of texture size
  var eclipseSunCanvas = null;
  var eclipseMoonCanvas = null;
  var eclipseFlareCanvas = null;

  function bakeEclipseTextures() {
    if (eclipseSunCanvas && eclipseMoonCanvas && eclipseFlareCanvas) return;

    // 1. Sun photosphere + tight smoky copper-amber fBm corona
    eclipseSunCanvas = document.createElement("canvas");
    eclipseSunCanvas.width = eclipseTexSize;
    eclipseSunCanvas.height = eclipseTexSize;
    var sCtx = eclipseSunCanvas.getContext("2d");
    var sImg = sCtx.createImageData(eclipseTexSize, eclipseTexSize);
    var sd = sImg.data;

    // 2. Optical diamond-ring flare centered at texture origin, oriented along +X
    eclipseFlareCanvas = document.createElement("canvas");
    eclipseFlareCanvas.width = eclipseTexSize;
    eclipseFlareCanvas.height = eclipseTexSize;
    var fCtx = eclipseFlareCanvas.getContext("2d");
    var fImg = fCtx.createImageData(eclipseTexSize, eclipseTexSize);
    var fd = fImg.data;

    var half = eclipseTexSize * 0.5;
    var R = eclipseTexSize * eclipseSunRFrac;

    for (var py = 0; py < eclipseTexSize; py++) {
      var dy = py - half;
      for (var px = 0; px < eclipseTexSize; px++) {
        var dx = px - half;
        var r = Math.hypot(dx, dy) / R;
        var ang = Math.atan2(dy, dx);
        var borderFade = 1 - smoothstep(0.72, 0.98, Math.hypot(dx, dy) / half);
        var grain = (eHash2(px * 0.83, py * 1.13) - 0.5) * 0.01;

        // --- SUN + SMOKY CORONA ---
        var sr = 0;
        var sg = 0;
        var sb = 0;

        if (r < 1.0) {
          // Physical limb-darkened solar photosphere (luminous cream center -> rich amber-gold edge)
          var mu = Math.sqrt(Math.max(0, 1 - r * r));
          var limb = 0.36 + 0.64 * Math.pow(mu, 0.55);
          var phot = limb * 2.05;
          sr = phot * 1.08;
          sg = phot * (0.68 + 0.24 * mu);
          sb = phot * (0.34 + 0.44 * mu);
        }

        // Seamless organic chromospheric wisps hugging the limb
        var dr = Math.max(0, r - 1.0);
        var tuft1 = ePnoise(ang, 3.2, 2.7, 4);
        var tuft2 = ePnoise(ang + 0.6, 8.2, 7.1, 3);
        var patch = 0.5 + 0.76 * ePnoise(ang + 0.25, 1.6, 4.3, 3);
        var wisp = (0.44 + tuft1 * 0.82 + tuft2 * 0.3) * patch;
        var radNoise = eFbm(
          Math.cos(ang) * (2.8 + dr * 4.5) + 5.1,
          Math.sin(ang) * (2.8 + dr * 4.5) + 2.3,
          3
        );
        var fineFil =
          Math.pow(ePnoise(ang, 16.0, 3.1, 2), 2.4) *
          Math.exp(-dr / 0.12) *
          0.26;
        var softRim = Math.exp(-dr / (0.022 + 0.026 * tuft1)) * 0.52;
        var smokeHalo =
          Math.exp(-dr / (0.095 + 0.13 * tuft2)) *
          (0.36 + 0.88 * radNoise) *
          0.52;
        var edgeDie = Math.exp(-dr * dr * 5.2);
        var skyMask = smoothstep(0.985, 1.012, r);
        var corona = (softRim + smokeHalo + fineFil) * wisp * edgeDie * skyMask;

        sr = (sr + corona * 1.15) * borderFade + grain;
        sg = (sg + corona * 0.52) * borderFade + grain * 0.78;
        sb = (sb + corona * 0.2) * borderFade + grain * 0.55;

        var idx = (py * eclipseTexSize + px) * 4;
        sd[idx] = Math.round(Math.pow(eFilmic(sr), 0.88) * 255);
        sd[idx + 1] = Math.round(Math.pow(eFilmic(sg), 0.92) * 255);
        sd[idx + 2] = Math.round(Math.pow(eFilmic(sb), 0.95) * 255);
        sd[idx + 3] = 255;

        // --- OPTICAL DIAMOND-RING FLARE (centered at origin, radiating along +X) ---
        var br = r;
        var bang = ang;
        var localRad = dx / R;
        // Soft curved optical ball bleeding slightly inward (-X) over the dark moon limb
        var coreBall =
          Math.exp(-Math.pow(br / 0.25, 1.75)) *
          2.1 *
          (0.42 + 0.58 * smoothstep(-0.22, 0.06, localRad));
        var tangentGlow =
          Math.exp(-Math.pow(localRad / 0.14, 2) - Math.pow((dy / R) / 0.34, 2)) *
          1.35;
        var halo =
          Math.exp(-br * 2.8) * 0.78 +
          Math.exp(-br * 1.32) * 0.16 +
          Math.exp(-br * 0.66) * 0.028;

        // Delicate asymmetric copper-amber diffraction needles
        var needles =
          Math.pow(Math.max(0, Math.cos(bang + 0.52)), 95.0) * 0.66 +
          Math.pow(Math.max(0, Math.cos(bang - 0.68)), 88.0) * 0.68 +
          Math.pow(Math.max(0, Math.cos(bang - 1.05)), 110.0) * 0.4 +
          Math.pow(Math.max(0, Math.cos(bang + 1.02)), 115.0) * 0.3 +
          Math.pow(Math.max(0, Math.cos(bang - 0.08)), 52.0) * 0.28 +
          Math.pow(Math.max(0, Math.cos(bang - 2.68)), 80.0) * 0.08;
        var microRays = Math.pow(ePnoise(bang, 14.0, 5.8, 3), 4.0) * 0.42;
        var rayVis = 0.08 + 0.92 * smoothstep(-0.08, 0.12, localRad);
        var rayFade = Math.exp(-br * 1.72) * (1 - smoothstep(1.65, 2.25, br));
        var spikes = (needles + microRays) * rayFade * rayVis * 0.88;

        var hot = coreBall + tangentGlow;
        var flR = (hot * 1.04 + (halo + spikes) * 1.15) * borderFade;
        var flG = (hot * 0.89 + (halo + spikes) * 0.47) * borderFade;
        var flB = (hot * 0.64 + (halo + spikes) * 0.16) * borderFade;

        fd[idx] = Math.round(Math.pow(eFilmic(flR), 0.88) * 255);
        fd[idx + 1] = Math.round(Math.pow(eFilmic(flG), 0.92) * 255);
        fd[idx + 2] = Math.round(Math.pow(eFilmic(flB), 0.95) * 255);
        fd[idx + 3] = 255;
      }
    }

    sCtx.putImageData(sImg, 0, 0);
    fCtx.putImageData(fImg, 0, 0);

    // 3. Solid dark lunar disc with subtle warm dark-umber earthshine on +X (rotated toward sunlit limb at draw)
    eclipseMoonCanvas = document.createElement("canvas");
    eclipseMoonCanvas.width = moonTexSize;
    eclipseMoonCanvas.height = moonTexSize;
    var mCtx = eclipseMoonCanvas.getContext("2d");
    var mImg = mCtx.createImageData(moonTexSize, moonTexSize);
    var md = mImg.data;
    var mHalf = moonTexSize * 0.5;
    var mR = moonTexSize * 0.46;

    for (var my = 0; my < moonTexSize; my++) {
      var mdy = my - mHalf;
      for (var mx = 0; mx < moonTexSize; mx++) {
        var mdx = mx - mHalf;
        var mr = Math.hypot(mdx, mdy) / mR;
        var alpha = 1 - smoothstep(0.986, 1.012, mr);
        var midx = (my * moonTexSize + mx) * 4;
        if (alpha <= 0.002) {
          md[midx + 3] = 0;
          continue;
        }
        var nx = mdx / mR;
        var warmSide = smoothstep(-0.7, 1.0, nx);
        var limbKiss =
          Math.exp(-Math.pow((1.0 - Math.min(1, mr)) / 0.14, 2)) *
          Math.pow(Math.max(0, nx), 2.2);
        var mGrain = (eHash2(mx * 0.91, my * 0.77) - 0.5) * 0.008;
        var mrCol = 0.004 + warmSide * 0.018 + limbKiss * 0.085 + mGrain;
        var mgCol = 0.002 + warmSide * 0.008 + limbKiss * 0.032 + mGrain * 0.7;
        var mbCol = 0.001 + warmSide * 0.003 + limbKiss * 0.01 + mGrain * 0.5;

        md[midx] = Math.round(Math.pow(eFilmic(mrCol), 0.9) * 255);
        md[midx + 1] = Math.round(Math.pow(eFilmic(mgCol), 0.94) * 255);
        md[midx + 2] = Math.round(Math.pow(eFilmic(mbCol), 0.96) * 255);
        md[midx + 3] = Math.round(alpha * 255);
      }
    }
    mCtx.putImageData(mImg, 0, 0);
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
    if (!eclipseSunCanvas || !eclipseMoonCanvas || !eclipseFlareCanvas) {
      bakeEclipseTextures();
    }

    eCtx.setTransform(edpr, 0, 0, edpr, 0, 0);
    eCtx.clearRect(0, 0, ew, eh);

    var gateAlpha =
      smoothstep(0.0, 0.14, progress) * (1 - smoothstep(0.86, 1.0, progress));
    if (gateAlpha <= 0.004) return;

    var cx = ew * 0.5;
    var cy = eh * 0.5;
    var drawSize = Math.min(ew * (ew < 640 ? 1.52 : 1.24), eh * 1.56);
    var sunR = drawSize * eclipseSunRFrac;

    // Real diagonal lunar transit: moon enters from lower-left -> totality (0.50) -> exits upper-right
    // so the entering diamond-ring flare bursts at the iconic ~2:30 o'clock right limb!
    var transit = (progress - 0.5) * 1.52;
    var moonOffsetX = transit * sunR * 1.16;
    var moonOffsetY = -transit * sunR * 0.16;
    var dist = Math.hypot(moonOffsetX, moonOffsetY) / sunR;

    // Contact angle points from moon center through sun center toward the exposed sunlit crescent
    var contactAngle =
      dist > 0.002 ? Math.atan2(-moonOffsetY, -moonOffsetX) : -0.14;

    // Diamond-ring flare peaks right as the moon kisses the solar limb (entering AND exiting!)
    var diamond =
      Math.exp(-Math.pow((dist - 0.11) / 0.16, 2)) *
      (1 - 0.78 * Math.exp(-Math.pow(dist / 0.05, 2)));

    eCtx.save();
    eCtx.globalAlpha = gateAlpha;

    // 1. Blazing limb-darkened solar photosphere + smoky copper-amber fBm corona
    eCtx.save();
    eCtx.translate(cx, cy);
    eCtx.rotate(progress * 0.08 - 0.04);
    eCtx.drawImage(
      eclipseSunCanvas,
      -drawSize * 0.5,
      -drawSize * 0.5,
      drawSize,
      drawSize
    );
    eCtx.restore();

    // 2. Solid lunar disc transiting smoothly across the sun (earthshine rotated toward sunlit limb)
    var moonDrawSize = (sunR * 0.996) / 0.46;
    eCtx.save();
    eCtx.translate(cx + moonOffsetX, cy + moonOffsetY);
    eCtx.rotate(contactAngle);
    eCtx.drawImage(
      eclipseMoonCanvas,
      -moonDrawSize * 0.5,
      -moonDrawSize * 0.5,
      moonDrawSize,
      moonDrawSize
    );
    // Keep exact totality velvety dark inside the lunar disc before directional flare kicks in
    var totCalm = Math.exp(-Math.pow(dist / 0.055, 2));
    if (totCalm > 0.02) {
      eCtx.globalAlpha = gateAlpha * totCalm * 0.85;
      eCtx.fillStyle = "#040202";
      eCtx.beginPath();
      eCtx.arc(0, 0, sunR * 0.99, 0, Math.PI * 2);
      eCtx.fill();
    }
    eCtx.restore();

    // 3. Dynamic optical diamond-ring blowout + subtle crescent halation bleeding over the limb
    var flarePower = Math.max(diamond, 0.24 * smoothstep(0.06, 0.30, dist));
    if (flarePower > 0.03) {
      var fx = cx + Math.cos(contactAngle) * sunR * 0.995;
      var fy = cy + Math.sin(contactAngle) * sunR * 0.995;
      var flareSize = drawSize * (0.8 + flarePower * 0.28);

      eCtx.save();
      eCtx.globalCompositeOperation = "lighter";
      eCtx.globalAlpha = gateAlpha * clamp(flarePower * 1.06, 0, 1);
      eCtx.translate(fx, fy);
      eCtx.rotate(contactAngle);
      eCtx.drawImage(
        eclipseFlareCanvas,
        -flareSize * 0.5,
        -flareSize * 0.5,
        flareSize,
        flareSize
      );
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

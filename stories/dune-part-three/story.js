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

  var hlGate = document.getElementById("heighliner-gate");
  var hlCanvas = document.getElementById("heighliner-canvas");
  var hCtx = hlCanvas ? hlCanvas.getContext("2d") : null;
  var hlTitle = document.getElementById("heighliner-title");
  var hw = 0;
  var hh = 0;
  var hdpr = 1;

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

  for (var i = 0; i < 120; i++) {
    grains.push({
      xOff: (rand() - 0.5) * 0.96,
      y: rand(),
      len: 44 + rand() * 165,
      thick: 1.0 + rand() * 3.4,
      alpha: 0.025 + rand() * 0.075,
      drift: 0.6 + rand() * 0.8,
      warm: rand() > 0.25
    });
  }

  for (var j = 0; j < 64; j++) {
    plumes.push({
      xOff: (rand() - 0.5) * 0.72,
      y: rand(),
      rad: 0.22 + rand() * 0.42,
      tone: rand(),
      alpha: 0.16 + rand() * 0.34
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

    var frontX = (-0.36 + progress * 1.72) * cw;
    var intensity =
      smoothstep(0.0, 0.2, progress) * (1 - smoothstep(0.8, 1.0, progress));
    if (intensity <= 0.004) return;

    // 1. Ultra-broad soft bell-curve sandstorm veil (zero sharp leading or trailing edge)
    var curtain = wCtx.createLinearGradient(
      frontX - cw * 0.82,
      0,
      frontX + cw * 0.62,
      0
    );
    curtain.addColorStop(0.0, "rgba(7, 5, 4, 0)");
    curtain.addColorStop(0.18, "rgba(62, 28, 12, " + (0.28 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.38, "rgba(116, 56, 22, " + (0.58 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.56, "rgba(176, 102, 42, " + (0.76 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.74, "rgba(218, 168, 98, " + (0.52 * intensity).toFixed(3) + ")");
    curtain.addColorStop(0.89, "rgba(232, 206, 158, " + (0.2 * intensity).toFixed(3) + ")");
    curtain.addColorStop(1.0, "rgba(239, 230, 210, 0)");
    wCtx.fillStyle = curtain;
    wCtx.fillRect(0, 0, cw, ch);

    // 2. Dense layered billowing dust clouds (soft overlapping radial gradients)
    for (var p = 0; p < plumes.length; p++) {
      var pl = plumes[p];
      var px = frontX + pl.xOff * cw;
      var py = pl.y * ch + Math.sin(progress * Math.PI * 2.5 + p) * 18 * intensity;
      var r = pl.rad * Math.max(cw, ch) * 0.78;
      var g = wCtx.createRadialGradient(px, py, r * 0.02, px, py, r);

      if (pl.tone > 0.5) {
        g.addColorStop(0, "rgba(236, 188, 114, " + (pl.alpha * 0.42 * intensity).toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(164, 86, 32, " + (pl.alpha * 0.2 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(164, 86, 32, 0)");
      } else {
        g.addColorStop(0, "rgba(28, 15, 8, " + (pl.alpha * 0.46 * intensity).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(74, 34, 12, " + (pl.alpha * 0.22 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(13, 10, 7, 0)");
      }
      wCtx.fillStyle = g;
      wCtx.beginPath();
      wCtx.arc(px, py, r, 0, Math.PI * 2);
      wCtx.fill();
    }

    // 3. Soft feathered windblown sand wisps (gradient alpha on both ends — ZERO hard line dashes!)
    for (var s = 0; s < grains.length; s++) {
      var gr = grains[s];
      var len = gr.len * (0.65 + intensity * 0.75);
      var gx = frontX + gr.xOff * cw * gr.drift;
      var gy = gr.y * ch + Math.sin(progress * 4.5 + s) * 6;
      var ga = gr.alpha * intensity;
      var sg = wCtx.createLinearGradient(gx - len, gy, gx, gy);
      if (gr.warm) {
        sg.addColorStop(0, "rgba(244, 212, 156, 0)");
        sg.addColorStop(0.5, "rgba(244, 212, 156, " + ga.toFixed(3) + ")");
        sg.addColorStop(1, "rgba(244, 212, 156, 0)");
      } else {
        sg.addColorStop(0, "rgba(42, 20, 9, 0)");
        sg.addColorStop(0.5, "rgba(42, 20, 9, " + (ga * 0.8).toFixed(3) + ")");
        sg.addColorStop(1, "rgba(42, 20, 9, 0)");
      }
      wCtx.fillStyle = sg;
      wCtx.fillRect(gx - len, gy - gr.thick * 0.5, len, gr.thick);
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

  // Soft smoky copper-amber fBm corona + optical flare baked once;
  // ACTUAL sun & moon discs are drawn natively with hardware anti-aliased vector arcs (ZERO jaggies at 4K/Retina!)
  var eclipseTexSize = 640;
  var eclipseSunRFrac = 0.19;
  var eclipseCoronaCanvas = null;
  var eclipseFlareCanvas = null;
  var eclipseCompCanvas = null;
  var eclipseCompCtx = null;

  function setLuminanceRGBA(data, idx, rLin, gLin, bLin) {
    var r = Math.pow(eFilmic(rLin), 0.86);
    var g = Math.pow(eFilmic(gLin), 0.9);
    var b = Math.pow(eFilmic(bLin), 0.94);
    var a = Math.max(r, g, b);
    if (a <= 0.002) {
      data[idx] = 0;
      data[idx + 1] = 0;
      data[idx + 2] = 0;
      data[idx + 3] = 0;
      return;
    }
    var inv = 1 / a;
    data[idx] = Math.round(clamp(r * inv, 0, 1) * 255);
    data[idx + 1] = Math.round(clamp(g * inv, 0, 1) * 255);
    data[idx + 2] = Math.round(clamp(b * inv, 0, 1) * 255);
    data[idx + 3] = Math.round(clamp(a, 0, 1) * 255);
  }

  function bakeEclipseTextures() {
    if (eclipseCoronaCanvas && eclipseFlareCanvas) return;

    // 1. ONLY the soft smoky copper-amber corona (pure feathered clouds, transparent inside & outside!)
    eclipseCoronaCanvas = document.createElement("canvas");
    eclipseCoronaCanvas.width = eclipseTexSize;
    eclipseCoronaCanvas.height = eclipseTexSize;
    var sCtx = eclipseCoronaCanvas.getContext("2d");
    var sImg = sCtx.createImageData(eclipseTexSize, eclipseTexSize);
    var sd = sImg.data;

    // 2. Optical diamond-ring flare centered at origin, radiating along +X (transparent alpha!)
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
        var borderFade = 1 - smoothstep(0.68, 0.96, Math.hypot(dx, dy) / half);

        // --- SMOKY CORONA ONLY (sun photosphere drawn as crisp vector arc on top!) ---
        var dr = Math.max(0, r - 0.975);
        var tuft1 = ePnoise(ang, 3.2, 2.7, 4);
        var tuft2 = ePnoise(ang + 0.6, 8.2, 7.1, 3);
        var patch = 0.52 + 0.74 * ePnoise(ang + 0.25, 1.6, 4.3, 3);
        var wisp = (0.46 + tuft1 * 0.8 + tuft2 * 0.3) * patch;
        var radNoise = eFbm(
          Math.cos(ang) * (2.8 + dr * 4.5) + 5.1,
          Math.sin(ang) * (2.8 + dr * 4.5) + 2.3,
          3
        );
        var fineFil =
          Math.pow(ePnoise(ang, 16.0, 3.1, 2), 2.4) *
          Math.exp(-dr / 0.12) *
          0.26;
        var softRim = Math.exp(-dr / (0.026 + 0.028 * tuft1)) * 0.68;
        var smokeHalo =
          Math.exp(-dr / (0.095 + 0.13 * tuft2)) *
          (0.38 + 0.88 * radNoise) *
          0.56;
        var edgeDie = Math.exp(-dr * dr * 5.0);
        // Smooth inner feather under the crisp vector sun rim
        var innerMask = smoothstep(0.9, 0.995, r);
        var corona = (softRim + smokeHalo + fineFil) * wisp * edgeDie * innerMask;

        var idx = (py * eclipseTexSize + px) * 4;
        setLuminanceRGBA(
          sd,
          idx,
          corona * 1.18 * borderFade,
          corona * 0.52 * borderFade,
          corona * 0.2 * borderFade
        );

        // --- OPTICAL DIAMOND-RING FLARE ---
        var br = r;
        var bang = ang;
        var localRad = dx / R;
        var coreBall =
          Math.exp(-Math.pow(br / 0.25, 1.75)) *
          2.2 *
          (0.42 + 0.58 * smoothstep(-0.22, 0.06, localRad));
        var tangentGlow =
          Math.exp(-Math.pow(localRad / 0.14, 2) - Math.pow((dy / R) / 0.34, 2)) *
          1.4;
        var halo =
          Math.exp(-br * 2.8) * 0.8 +
          Math.exp(-br * 1.32) * 0.16 +
          Math.exp(-br * 0.66) * 0.028;

        var needles =
          Math.pow(Math.max(0, Math.cos(bang + 0.52)), 95.0) * 0.68 +
          Math.pow(Math.max(0, Math.cos(bang - 0.68)), 88.0) * 0.7 +
          Math.pow(Math.max(0, Math.cos(bang - 1.05)), 110.0) * 0.42 +
          Math.pow(Math.max(0, Math.cos(bang + 1.02)), 115.0) * 0.32 +
          Math.pow(Math.max(0, Math.cos(bang - 0.08)), 52.0) * 0.28 +
          Math.pow(Math.max(0, Math.cos(bang - 2.68)), 80.0) * 0.08;
        var microRays = Math.pow(ePnoise(bang, 14.0, 5.8, 3), 4.0) * 0.42;
        var rayVis = 0.08 + 0.92 * smoothstep(-0.08, 0.12, localRad);
        var rayFade = Math.exp(-br * 1.72) * (1 - smoothstep(1.65, 2.25, br));
        var spikes = (needles + microRays) * rayFade * rayVis * 0.9;

        var hot = coreBall + tangentGlow;
        var flR = (hot * 1.04 + (halo + spikes) * 1.15) * borderFade;
        var flG = (hot * 0.89 + (halo + spikes) * 0.47) * borderFade;
        var flB = (hot * 0.64 + (halo + spikes) * 0.16) * borderFade;

        setLuminanceRGBA(fd, idx, flR, flG, flB);
      }
    }

    sCtx.putImageData(sImg, 0, 0);
    fCtx.putImageData(fImg, 0, 0);
  }

  function resizeEclipseCanvas() {
    if (!eclipseCanvas) return;
    edpr = Math.min(window.devicePixelRatio || 1, 2);
    ew = eclipseCanvas.clientWidth || window.innerWidth;
    eh = eclipseCanvas.clientHeight || window.innerHeight;
    eclipseCanvas.width = Math.round(ew * edpr);
    eclipseCanvas.height = Math.round(eh * edpr);
    if (!eclipseCompCanvas) {
      eclipseCompCanvas = document.createElement("canvas");
      eclipseCompCtx = eclipseCompCanvas.getContext("2d");
    }
    eclipseCompCanvas.width = eclipseCanvas.width;
    eclipseCompCanvas.height = eclipseCanvas.height;
    bakeEclipseTextures();
  }

  function drawTotalEclipse(progress, alphaOverride) {
    if (!eCtx || ew === 0 || eh === 0) return;
    if (!eclipseCoronaCanvas || !eclipseFlareCanvas) bakeEclipseTextures();
    if (!eclipseCompCanvas || !eclipseCompCtx) {
      eclipseCompCanvas = document.createElement("canvas");
      eclipseCompCtx = eclipseCompCanvas.getContext("2d");
      eclipseCompCanvas.width = Math.round(ew * edpr);
      eclipseCompCanvas.height = Math.round(eh * edpr);
    }

    eCtx.setTransform(edpr, 0, 0, edpr, 0, 0);
    eCtx.clearRect(0, 0, ew, eh);
    eCtx.imageSmoothingEnabled = true;
    eCtx.imageSmoothingQuality = "high";

    var gateAlpha =
      typeof alphaOverride === "number"
        ? alphaOverride
        : smoothstep(0.0, 0.14, progress) * (1 - smoothstep(0.84, 1.0, progress));
    if (gateAlpha <= 0.004) return;

    var cx = ew * 0.5;
    var cy = eh * 0.5;
    var drawSize = Math.min(ew * (ew < 640 ? 1.52 : 1.24), eh * 1.56);
    var sunR = drawSize * eclipseSunRFrac;

    // Diagonal lunar transit: enters lower-left -> totality (0.50) -> exits upper-right
    var transit = (progress - 0.5) * 1.52;
    var moonOffsetX = transit * sunR * 1.16;
    var moonOffsetY = -transit * sunR * 0.16;
    var dist = Math.hypot(moonOffsetX, moonOffsetY) / sunR;

    var contactAngle =
      dist > 0.002 ? Math.atan2(-moonOffsetY, -moonOffsetX) : -0.14;

    var diamond =
      Math.exp(-Math.pow((dist - 0.11) / 0.16, 2)) *
      (1 - 0.78 * Math.exp(-Math.pow(dist / 0.05, 2)));

    // Composite all layers at full alpha onto eclipseCompCanvas so moon stays 100% solid
    var cCtx = eclipseCompCtx;
    cCtx.setTransform(edpr, 0, 0, edpr, 0, 0);
    cCtx.clearRect(0, 0, ew, eh);
    cCtx.imageSmoothingEnabled = true;
    cCtx.imageSmoothingQuality = "high";

    // 1. Soft smoky copper-amber fBm corona behind the vector sun disc
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.rotate(progress * 0.08 - 0.04);
    cCtx.drawImage(
      eclipseCoronaCanvas,
      -drawSize * 0.5,
      -drawSize * 0.5,
      drawSize,
      drawSize
    );
    cCtx.restore();

    // 2. Crisp hardware anti-aliased vector solar photosphere (ZERO jaggies at any zoom/DPR!)
    cCtx.save();
    var photGrad = cCtx.createRadialGradient(cx, cy, sunR * 0.1, cx, cy, sunR);
    photGrad.addColorStop(0.0, "#fffdf6");
    photGrad.addColorStop(0.72, "#fff0cf");
    photGrad.addColorStop(0.92, "#f3ba6b");
    photGrad.addColorStop(1.0, "#ce7128");
    cCtx.fillStyle = photGrad;
    cCtx.beginPath();
    cCtx.arc(cx, cy, sunR, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    // 3. Crisp hardware anti-aliased vector lunar disc with directional warm umber earthshine
    var moonX = cx + moonOffsetX;
    var moonY = cy + moonOffsetY;
    var moonR = sunR * 0.996;
    var totCalm = Math.exp(-Math.pow(dist / 0.055, 2));
    var shine = 1 - totCalm * 0.88;

    cCtx.save();
    cCtx.beginPath();
    cCtx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    cCtx.clip();

    cCtx.fillStyle = "#040202";
    cCtx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);

    // Directional dark-chocolate earthshine glow hugging the sunlit side of the moon
    var eGradX = moonX + Math.cos(contactAngle) * moonR * 0.86;
    var eGradY = moonY + Math.sin(contactAngle) * moonR * 0.86;
    var earthGrad = cCtx.createRadialGradient(
      eGradX,
      eGradY,
      moonR * 0.04,
      eGradX,
      eGradY,
      moonR * 1.18
    );
    earthGrad.addColorStop(0.0, "rgba(84, 34, 14, " + (0.68 * shine).toFixed(3) + ")");
    earthGrad.addColorStop(0.32, "rgba(42, 16, 7, " + (0.42 * shine).toFixed(3) + ")");
    earthGrad.addColorStop(0.7, "rgba(14, 6, 3, " + (0.14 * shine).toFixed(3) + ")");
    earthGrad.addColorStop(1.0, "rgba(4, 2, 2, 0)");
    cCtx.fillStyle = earthGrad;
    cCtx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
    cCtx.restore();

    // 4. Dynamic optical diamond-ring flare bleeding additively across the limb
    var flarePower = Math.max(diamond, 0.24 * smoothstep(0.06, 0.3, dist));
    if (flarePower > 0.03) {
      var fx = cx + Math.cos(contactAngle) * sunR * 0.995;
      var fy = cy + Math.sin(contactAngle) * sunR * 0.995;
      var flareSize = drawSize * (0.8 + flarePower * 0.28);

      cCtx.save();
      cCtx.globalCompositeOperation = "lighter";
      cCtx.globalAlpha = clamp(flarePower * 1.04, 0, 1);
      cCtx.translate(fx, fy);
      cCtx.rotate(contactAngle);
      cCtx.drawImage(
        eclipseFlareCanvas,
        -flareSize * 0.5,
        -flareSize * 0.5,
        flareSize,
        flareSize
      );
      cCtx.restore();
    }

    eCtx.save();
    eCtx.globalAlpha = gateAlpha;
    eCtx.drawImage(eclipseCompCanvas, 0, 0, ew, eh);
    eCtx.restore();
  }

  /* ==========================================================================
     TRANSITION 0 — GUILD HEIGHLINER (Prologue -> Act I)
     Colossal matte cylinder hanging in silent orbit framing sunlit Arrakis
     inside its bore; tiny monolithic dropships silently emerge downward
     while the camera pushes steadily straight through into Act I ember.
     ========================================================================== */
  var hlStars = [];
  var hlSeed = 4099;
  function hlRand() {
    hlSeed = (hlSeed * 16807) % 2147483647;
    return (hlSeed - 1) / 2147483646;
  }
  for (var si = 0; si < 96; si++) {
    hlStars.push({
      x: hlRand(),
      y: hlRand(),
      r: 0.35 + hlRand() * 0.72,
      a: 0.04 + hlRand() * 0.14
    });
  }

  // 12 deterministic monolithic dropships (negative delays ensure fleet is visibly dropping right from frame 0!)
  var hlShips = [
    { xOff: -0.05, delay: -0.26, speed: 1.0, size: 1.02, driftX: -0.02, glow: 0.45 },
    { xOff: 0.14, delay: -0.20, speed: 0.88, size: 0.82, driftX: 0.03, glow: 0.0 },
    { xOff: -0.21, delay: -0.15, speed: 0.78, size: 0.68, driftX: -0.04, glow: 0.0 },
    { xOff: 0.05, delay: -0.10, speed: 1.12, size: 1.1, driftX: 0.01, glow: 0.55 },
    { xOff: -0.12, delay: -0.04, speed: 0.84, size: 0.74, driftX: -0.02, glow: 0.2 },
    { xOff: 0.24, delay: 0.02, speed: 0.72, size: 0.58, driftX: 0.04, glow: 0.0 },
    { xOff: -0.01, delay: 0.08, speed: 0.98, size: 0.9, driftX: 0.0, glow: 0.35 },
    { xOff: -0.28, delay: 0.12, speed: 0.66, size: 0.52, driftX: -0.05, glow: 0.0 },
    { xOff: 0.17, delay: 0.17, speed: 0.94, size: 0.86, driftX: 0.02, glow: 0.0 },
    { xOff: -0.08, delay: 0.22, speed: 1.06, size: 0.94, driftX: -0.01, glow: 0.4 },
    { xOff: 0.08, delay: 0.28, speed: 0.76, size: 0.62, driftX: 0.02, glow: 0.0 },
    { xOff: -0.16, delay: 0.34, speed: 0.68, size: 0.48, driftX: -0.02, glow: 0.0 }
  ];

  function resizeHeighlinerCanvas() {
    if (!hlCanvas) return;
    hdpr = Math.min(window.devicePixelRatio || 1, 2);
    hw = hlCanvas.clientWidth || window.innerWidth;
    hh = hlCanvas.clientHeight || window.innerHeight;
    hlCanvas.width = Math.round(hw * hdpr);
    hlCanvas.height = Math.round(hh * hdpr);
  }

  function drawMonolithShip(ctx, x, y, w, h, alpha, glint) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Sleek monolithic Atreides-scale drop vessel silhouette
    var hwS = w * 0.5;
    var hhS = h * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -hhS);
    ctx.bezierCurveTo(hwS * 0.82, -hhS * 0.84, hwS * 1.05, hhS * 0.25, hwS * 0.52, hhS);
    ctx.lineTo(-hwS * 0.52, hhS);
    ctx.bezierCurveTo(-hwS * 1.05, hhS * 0.25, -hwS * 0.82, -hhS * 0.84, 0, -hhS);
    ctx.closePath();

    var hull = ctx.createLinearGradient(-hwS, 0, hwS, 0);
    hull.addColorStop(0.0, "#2f241c");
    hull.addColorStop(0.32, "#130e0b");
    hull.addColorStop(1.0, "#040303");
    ctx.fillStyle = hull;
    ctx.fill();

    // Subtle sunlit grazing edge on upper-left side (matching the Heighliner key light!)
    ctx.strokeStyle = "rgba(232, 188, 136, 0.36)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-hwS * 0.14, -hhS * 0.92);
    ctx.bezierCurveTo(-hwS * 0.86, -hhS * 0.72, -hwS * 1.0, hhS * 0.22, -hwS * 0.52, hhS * 0.92);
    ctx.stroke();

    // Restrained vertical amber slipstream glint centered cleanly on departure
    if (glint > 0.05) {
      var gh = h * 0.5;
      var gg = ctx.createLinearGradient(0, -hhS, 0, -hhS - gh);
      gg.addColorStop(0, "rgba(248, 204, 136, " + (0.38 * glint).toFixed(3) + ")");
      gg.addColorStop(0.42, "rgba(196, 92, 26, " + (0.14 * glint).toFixed(3) + ")");
      gg.addColorStop(1, "rgba(196, 92, 26, 0)");
      ctx.fillStyle = gg;
      ctx.fillRect(-w * 0.14, -hhS - gh, w * 0.28, gh);
    }

    ctx.restore();
  }

  function drawHeighliner(progress) {
    if (!hCtx || hw === 0 || hh === 0) return;
    hCtx.setTransform(hdpr, 0, 0, hdpr, 0, 0);
    hCtx.clearRect(0, 0, hw, hh);

    // Gentle approach into the mouth, then exponential push straight through into Act I ember
    var approach = 0.94 + smoothstep(0.0, 0.62, progress) * 0.28;
    var dive = Math.pow(smoothstep(0.56, 1.0, progress), 2.35) * 5.2;
    var scale = approach + dive;

    // Three-quarter monumental horizontal cigar-cylinder geometry (NOT a flat vertical donut!)
    var baseH = Math.min(hw * 0.22, hh * 0.24);
    var mouthCX = hw * 0.5 + (1 - smoothstep(0.55, 0.96, progress)) * (baseH * 0.14);
    var mouthCY = hh * 0.44;
    var outerRY = baseH * scale;
    var outerRX = outerRY * 0.68; // foreshortened ovoid mouth facing slightly right-front
    var innerRY = outerRY * 0.72;
    var innerRX = outerRX * 0.72;

    // Far cylindrical body extending massively back to the left (miles-long Guild megastructure!)
    var barrelLen = baseH * 4.4 * Math.min(scale, 1.85);
    var rearCX = mouthCX - barrelLen;
    var rearCY = mouthCY - baseH * 0.18 * scale;
    var rearRY = outerRY * 0.88;
    var rearRX = outerRX * 0.78;

    // 1. Deep austere orbital silence + whisper-faint star dust
    hCtx.fillStyle = "#030202";
    hCtx.fillRect(0, 0, hw, hh);

    var starOp = 1 - smoothstep(0.62, 0.92, progress);
    if (starOp > 0.01) {
      hCtx.fillStyle = "rgba(242, 229, 207, 1)";
      for (var i = 0; i < hlStars.length; i++) {
        var st = hlStars[i];
        hCtx.globalAlpha = st.a * starOp;
        hCtx.beginPath();
        hCtx.arc(st.x * hw, st.y * hh, st.r, 0, Math.PI * 2);
        hCtx.fill();
      }
      hCtx.globalAlpha = 1;
    }

    var hullFade = 1 - smoothstep(0.76, 0.96, progress);
    if (hullFade > 0.01) {
      hCtx.save();
      hCtx.globalAlpha = hullFade;

      // 2. Massive cylindrical fuselage receding left with stark Dune directional starlight (top lit, bottom shadow)
      hCtx.beginPath();
      hCtx.moveTo(rearCX, rearCY - rearRY);
      hCtx.lineTo(mouthCX, mouthCY - outerRY);
      hCtx.ellipse(mouthCX, mouthCY, outerRX, outerRY, 0, -Math.PI * 0.5, Math.PI * 0.5, false);
      hCtx.lineTo(rearCX, rearCY + rearRY);
      hCtx.ellipse(rearCX, rearCY, rearRX, rearRY, 0, Math.PI * 0.5, -Math.PI * 0.5, false);
      hCtx.closePath();

      var cylGrad = hCtx.createLinearGradient(
        mouthCX,
        mouthCY - outerRY,
        mouthCX,
        mouthCY + outerRY
      );
      cylGrad.addColorStop(0.0, "#463a31"); // stark sunlit upper stone-steel armor
      cylGrad.addColorStop(0.18, "#2b231d");
      cylGrad.addColorStop(0.42, "#15110e"); // brutalist shadow terminator
      cylGrad.addColorStop(0.72, "#070606");
      cylGrad.addColorStop(1.0, "#040303");
      hCtx.fillStyle = cylGrad;
      hCtx.fill();

      // Clip ribs & structural armor plating cleanly onto the cylinder body
      hCtx.save();
      hCtx.clip();

      // Longitudinal fluted plating grooves receding toward the rear end
      for (var ri = -5; ri <= 5; ri++) {
        var frac = ri / 5.5;
        var yRear = rearCY + frac * rearRY;
        var yMouth = mouthCY + frac * outerRY;
        var isLit = frac < -0.1;
        hCtx.strokeStyle = isLit
          ? "rgba(220, 190, 152, " + (0.14 - Math.abs(frac) * 0.08).toFixed(3) + ")"
          : "rgba(0, 0, 0, 0.45)";
        hCtx.lineWidth = Math.max(0.8, baseH * 0.015 * Math.min(scale, 1.5));
        hCtx.beginPath();
        hCtx.moveTo(rearCX - rearRX, yRear);
        hCtx.lineTo(mouthCX + outerRX, yMouth);
        hCtx.stroke();
      }

      // Vertical circumferential armor bulkhead bands (iconic Dune industrial banding!)
      for (var bi = 1; bi <= 7; bi++) {
        var bt = bi / 8;
        var bx = rearCX + (mouthCX - rearCX) * bt;
        var by = rearCY + (mouthCY - rearCY) * bt;
        var brx = rearRX + (outerRX - rearRX) * bt;
        var bry = rearRY + (outerRY - rearRY) * bt;

        hCtx.strokeStyle = "rgba(5, 4, 4, 0.58)";
        hCtx.lineWidth = Math.max(1.2, baseH * 0.022 * Math.min(scale, 1.6));
        hCtx.beginPath();
        hCtx.ellipse(bx, by, brx, bry, 0, -Math.PI * 0.5, Math.PI * 0.5, false);
        hCtx.stroke();

        hCtx.strokeStyle = "rgba(222, 188, 146, 0.09)";
        hCtx.lineWidth = Math.max(0.7, baseH * 0.008);
        hCtx.beginPath();
        hCtx.ellipse(bx + 2, by, brx, bry, 0, -Math.PI * 0.48, Math.PI * 0.04, false);
        hCtx.stroke();
      }

      // Deep distance fade pulling the far rear of the cylinder into orbital black
      var rearFade = hCtx.createLinearGradient(rearCX - rearRX, 0, mouthCX - outerRX * 0.5, 0);
      rearFade.addColorStop(0.0, "rgba(3, 2, 2, 0.96)");
      rearFade.addColorStop(0.45, "rgba(3, 2, 2, 0.45)");
      rearFade.addColorStop(1.0, "rgba(3, 2, 2, 0)");
      hCtx.fillStyle = rearFade;
      hCtx.fillRect(0, 0, hw, hh);
      hCtx.restore();

      // Razor-sharp sunlit grazing rim along the top ridge of the cylinder
      hCtx.strokeStyle = "rgba(236, 204, 166, 0.34)";
      hCtx.lineWidth = Math.max(0.9, 1.3 * Math.min(scale, 1.4));
      hCtx.beginPath();
      hCtx.moveTo(rearCX + barrelLen * 0.22, rearCY - rearRY + (mouthCY - outerRY - (rearCY - rearRY)) * 0.22);
      hCtx.lineTo(mouthCX, mouthCY - outerRY);
      hCtx.stroke();

      // 3. Heavy beveled front bulkhead ring framing the recessed portal mouth
      var faceGrad = hCtx.createLinearGradient(
        mouthCX,
        mouthCY - outerRY,
        mouthCX,
        mouthCY + outerRY
      );
      faceGrad.addColorStop(0.0, "#332820");
      faceGrad.addColorStop(0.26, "#181310");
      faceGrad.addColorStop(0.65, "#090707");
      faceGrad.addColorStop(1.0, "#050404");
      hCtx.fillStyle = faceGrad;
      hCtx.beginPath();
      hCtx.ellipse(mouthCX, mouthCY, outerRX, outerRY, 0, 0, Math.PI * 2);
      hCtx.fill();

      // Subtle bevel highlight separating front rim from barrel
      hCtx.strokeStyle = "rgba(232, 198, 156, 0.26)";
      hCtx.lineWidth = Math.max(0.8, 1.1 * Math.min(scale, 1.4));
      hCtx.beginPath();
      hCtx.ellipse(mouthCX, mouthCY, outerRX, outerRY, 0, Math.PI * 0.92, Math.PI * 1.65);
      hCtx.stroke();

      // Recessed dark throat lip inside the bulkhead
      hCtx.fillStyle = "#040303";
      hCtx.beginPath();
      hCtx.ellipse(mouthCX - outerRX * 0.04, mouthCY, innerRX * 1.07, innerRY * 1.06, 0, 0, Math.PI * 2);
      hCtx.fill();

      hCtx.restore();
    }

    // 4. Fold-Space Window (clipped inside the mouth -> calm hazy Arrakis world visible through the tunnel!)
    hCtx.save();
    hCtx.beginPath();
    hCtx.ellipse(mouthCX + innerRX * 0.02, mouthCY, innerRX, innerRY, 0, 0, Math.PI * 2);
    hCtx.clip();

    // Pale atmospheric Arrakis daylight-to-amber sky inside the bore (feels like another planet!)
    var skyGrad = hCtx.createLinearGradient(
      mouthCX,
      mouthCY - innerRY,
      mouthCX,
      mouthCY + innerRY
    );
    skyGrad.addColorStop(0.0, "#1c0b05");
    skyGrad.addColorStop(0.32, "#74260a");
    skyGrad.addColorStop(0.58, "#c86220");
    skyGrad.addColorStop(0.76, "#eab26d");
    skyGrad.addColorStop(1.0, "#5c1b06");
    hCtx.fillStyle = skyGrad;
    hCtx.fillRect(mouthCX - innerRX * 1.1, mouthCY - innerRY * 1.1, innerRX * 2.2, innerRY * 2.2);

    // Distant curved Arrakis desert surface sitting calmly in the lower third of the fold-space window
    var pR = innerRY * 2.4;
    var pY = mouthCY + pR + innerRY * 0.34;
    hCtx.fillStyle = "#481404";
    hCtx.beginPath();
    hCtx.arc(mouthCX, pY, pR, 0, Math.PI * 2);
    hCtx.fill();

    // Subtle atmospheric haze strip hugging the curved desert horizon
    hCtx.strokeStyle = "rgba(255, 226, 174, 0.36)";
    hCtx.lineWidth = Math.max(1.5, innerRY * 0.045);
    hCtx.beginPath();
    hCtx.arc(mouthCX, pY, pR, -Math.PI * 0.72, -Math.PI * 0.28);
    hCtx.stroke();

    // Recessed inner cylindrical shadow ring along mouth edge
    var throat = hCtx.createRadialGradient(
      mouthCX + innerRX * 0.05,
      mouthCY,
      Math.min(innerRX, innerRY) * 0.48,
      mouthCX,
      mouthCY,
      Math.max(innerRX, innerRY) * 1.06
    );
    throat.addColorStop(0.0, "rgba(0,0,0,0)");
    throat.addColorStop(0.72, "rgba(12, 6, 3, 0.28)");
    throat.addColorStop(1.0, "rgba(4, 2, 2, 0.86)");
    hCtx.fillStyle = throat;
    hCtx.fillRect(mouthCX - innerRX * 1.1, mouthCY - innerRY * 1.1, innerRX * 2.2, innerRY * 2.2);
    hCtx.restore();

    // Subtle sunlit inner rim edge reflecting warm Arrakis desert upward onto the lower tunnel lip
    if (hullFade > 0.01) {
      hCtx.save();
      hCtx.globalAlpha = hullFade * 0.45;
      hCtx.strokeStyle = "rgba(238, 162, 90, 0.44)";
      hCtx.lineWidth = Math.max(0.8, 1.1 * Math.min(scale, 1.4));
      hCtx.beginPath();
      hCtx.ellipse(mouthCX + innerRX * 0.02, mouthCY, innerRX, innerRY, 0, Math.PI * 0.12, Math.PI * 0.82);
      hCtx.stroke();
      hCtx.restore();
    }

    // 5. Tiny monolithic dropships dropping silently downward out of the Heighliner's mouth!
    var maxShipW = Math.min(hw * 0.016, 21);
    var shipFadeOut = 1 - smoothstep(0.72, 0.9, progress);
    if (shipFadeOut > 0.01) {
      for (var k = 0; k < hlShips.length; k++) {
        var sh = hlShips[k];
        var t = clamp((progress - sh.delay) / 0.72, 0, 1);
        if (t <= 0 || t >= 1) continue;
        var eased = Math.pow(t, 1.25);
        var sx = mouthCX + sh.xOff * innerRX * 1.45 + sh.driftX * innerRX * eased;
        var sy = mouthCY + innerRY * 0.22 + eased * (hh * 0.62 * sh.speed);
        var persp = 0.5 + eased * 0.68;
        var w = maxShipW * sh.size * persp * Math.min(scale, 1.38);
        var h = w * 2.9;
        var sOp = smoothstep(0.0, 0.1, t) * (1 - smoothstep(0.76, 1.0, t)) * shipFadeOut;
        var glint = sh.glow * smoothstep(0.02, 0.18, t) * (1 - smoothstep(0.36, 0.7, t));
        drawMonolithShip(hCtx, sx, sy, w, h, sOp, glint);
      }
    }

    // 6. Final seamless dissolve into exact Act I ember-deep (#461303) as camera flies through the mouth
    var emberFill = smoothstep(0.72, 0.96, progress);
    if (emberFill > 0.005) {
      hCtx.fillStyle = "rgba(70, 19, 3, " + emberFill.toFixed(3) + ")";
      hCtx.fillRect(0, 0, hw, hh);
    }
  }

  function tick() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    if (prologueCue) {
      var cueOp = clamp(1 - scrollY / 160, 0, 1);
      prologueCue.style.opacity = cueOp.toFixed(3);
      prologueCue.style.pointerEvents = cueOp > 0.08 ? "auto" : "none";
    }

    if (prefersReduced) {
      drawHeighliner(0.42);
      drawTotalEclipse(0.5, 1);
      return;
    }

    if (prologueImg) {
      var pRatio = clamp(scrollY / window.innerHeight, 0, 1.2);
      prologueImg.style.transform =
        "scale(" + (1.03 + pRatio * 0.12).toFixed(3) + ")";
      prologueImg.style.opacity = clamp(0.9 - pRatio * 0.45, 0.25, 0.9).toFixed(3);
    }

    if (hlGate && hlCanvas && hlTitle) {
      var hp = getProgress(hlGate);
      drawHeighliner(hp);

      var hlOp = smoothstep(0.24, 0.38, hp) * (1 - smoothstep(0.62, 0.78, hp));
      hlTitle.style.opacity = hlOp.toFixed(3);
      hlTitle.style.transform =
        "translate3d(0," + ((1 - hlOp) * 12).toFixed(1) + "px,0)";
    }

    if (eclipseGate && eclipseCanvas && eclipseTitle) {
      var ep = getProgress(eclipseGate);
      // Smooth viewport pre-entry fade so the eclipse blooms in organically BEFORE pinning sticky
      var eRect = eclipseGate.getBoundingClientRect();
      var enterFade = smoothstep(window.innerHeight * 0.76, window.innerHeight * 0.04, eRect.top);
      var exitFade = 1 - smoothstep(0.76, 1.0, ep);
      drawTotalEclipse(ep, enterFade * exitFade);

      var tOp = smoothstep(0.32, 0.46, ep) * (1 - smoothstep(0.62, 0.78, ep));
      eclipseTitle.style.opacity = tOp.toFixed(3);
      eclipseTitle.style.transform =
        "translate3d(0," + ((1 - tOp) * 10).toFixed(1) + "px,0)";
    }

    if (wormGate && wormReveal) {
      var wp = getProgress(wormGate);
      // Soft 34% feathered horizontal mask wipe (ZERO hard vertical seam behind the sandstorm!)
      var lead = -26 + wp * 162;
      var wMask =
        "linear-gradient(90deg, #000 " +
        (lead - 34).toFixed(1) +
        "%, rgba(0,0,0,0.62) " +
        (lead - 14).toFixed(1) +
        "%, transparent " +
        lead.toFixed(1) +
        "%)";
      wormReveal.style.webkitMaskImage = wMask;
      wormReveal.style.maskImage = wMask;

      if (wormPanImg) {
        // Real worm-rider photograph sweeps smoothly across the storm over 270vh scroll travel
        var panX = -82 + wp * 164;
        var panOp =
          smoothstep(0.04, 0.18, wp) * (1 - smoothstep(0.8, 0.96, wp)) * 0.92;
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
      resizeHeighlinerCanvas();
      resizeEclipseCanvas();
      resizeWormCanvas();
      requestTick();
    },
    { passive: true }
  );

  resizeHeighlinerCanvas();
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

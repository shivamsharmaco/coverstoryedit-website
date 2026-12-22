/* ==========================================================================
   DUNE: PART THREE — Cinema Scroll Choreography & Interactive Craft
   1. Reading progress hairline + prologue parallax
   2. Act I -> II: Total Solar Eclipse occlusion sweep
   3. Act II -> III: Procedural Canvas 2D Shai-Hulud dust-wall & worm ridge
      ripping Left -> Right to unveil Act III sun-bleached Arrakeen daylight
   4. Interactive 2.39:1 <-> 1.43:1 IMAX 70mm gate matte comparator
   5. Optional Web Audio Zimmer-inspired Arrakis ambient drone (muted default)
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

  /* ------------------------------------------------------------------------
     1. Reading progress hairline
     ------------------------------------------------------------------------ */
  var progressFill = document.getElementById("read-progress-fill");

  /* ------------------------------------------------------------------------
     2. Prologue Eclipse Parallax
     ------------------------------------------------------------------------ */
  var prologueImg = document.getElementById("prologue-eclipse");

  /* ------------------------------------------------------------------------
     3. Transition I: Total Solar Eclipse Sweep (Act I -> Act II)
     ------------------------------------------------------------------------ */
  var eclipseGate = document.getElementById("eclipse-gate");
  var eclipsePhoto = document.getElementById("eclipse-gate-photo");
  var eclipseMoon = document.getElementById("eclipse-gate-moon");
  var eclipseFlare = document.getElementById("eclipse-gate-flare");
  var eclipseTitle = document.getElementById("eclipse-gate-title");

  /* ------------------------------------------------------------------------
     4. Transition II: Canvas 2D Shai-Hulud Sandstorm & Leviathan Ridge (L->R)
     ------------------------------------------------------------------------ */
  var wormGate = document.getElementById("worm-gate");
  var wormReveal = document.getElementById("worm-reveal");
  var wormRider = document.getElementById("worm-rider");
  var wormHint = document.getElementById("worm-hint");
  var wormCanvas = document.getElementById("worm-canvas");
  var wCtx = wormCanvas ? wormCanvas.getContext("2d") : null;
  var cw = 0;
  var ch = 0;
  var dpr = 1;

  // Deterministic pseudo-random dust particles for smooth scrubbable motion
  var particles = [];
  var seed = 4219;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  for (var p = 0; p < 160; p++) {
    particles.push({
      xOff: (rand() - 0.5) * 0.72, // spread around storm front
      y: rand(),
      size: 0.7 + rand() * 2.8,
      alpha: 0.14 + rand() * 0.52,
      streak: 14 + rand() * 90,
      speed: 0.7 + rand() * 0.65,
      warm: rand() > 0.35
    });
  }

  // Soft billowing volumetric cloud puffs riding the storm wall
  var plumes = [];
  for (var c = 0; c < 36; c++) {
    plumes.push({
      xOff: (rand() - 0.45) * 0.48,
      y: rand(),
      r: 0.16 + rand() * 0.28,
      shade: rand(),
      alpha: 0.28 + rand() * 0.46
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

  function drawSandstormAndLeviathan(progress) {
    if (!wCtx || cw === 0 || ch === 0) return;

    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wCtx.clearRect(0, 0, cw, ch);

    // Storm sweeps from -28% off-left to +132% off-right
    var frontX = (-0.28 + progress * 1.6) * cw;

    // Fade in quickly at start, dissipate smoothly at end
    var intensity =
      smoothstep(0.0, 0.14, progress) * (1 - smoothstep(0.88, 1.0, progress));
    if (intensity <= 0.005) return;

    // Subtle seismic vertical rumble wave
    var rumble = Math.sin(progress * Math.PI * 10) * 6 * intensity;

    // 1. Wide atmospheric burnt-amber dust wake behind front
    var wakeGrad = wCtx.createLinearGradient(frontX - cw * 0.58, 0, frontX + cw * 0.28, 0);
    wakeGrad.addColorStop(0.0, "rgba(13, 10, 7, 0)");
    wakeGrad.addColorStop(0.32, "rgba(128, 48, 12, " + (0.62 * intensity).toFixed(3) + ")");
    wakeGrad.addColorStop(0.62, "rgba(196, 98, 28, " + (0.86 * intensity).toFixed(3) + ")");
    wakeGrad.addColorStop(0.82, "rgba(224, 162, 76, " + (0.55 * intensity).toFixed(3) + ")");
    wakeGrad.addColorStop(1.0, "rgba(239, 230, 210, 0)");
    wCtx.fillStyle = wakeGrad;
    wCtx.fillRect(0, 0, cw, ch);

    // 2. Volumetric layered sand-wall plumes
    for (var i = 0; i < plumes.length; i++) {
      var pl = plumes[i];
      var px = frontX + pl.xOff * cw;
      var py = pl.y * ch + rumble * (pl.shade - 0.5);
      var rad = pl.r * Math.min(cw, ch) * 1.25;
      var g = wCtx.createRadialGradient(px, py, rad * 0.05, px, py, rad);
      if (pl.shade > 0.55) {
        g.addColorStop(0, "rgba(218, 134, 54, " + (pl.alpha * 0.55 * intensity).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(142, 52, 14, " + (pl.alpha * 0.34 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(142, 52, 14, 0)");
      } else {
        g.addColorStop(0, "rgba(38, 18, 8, " + (pl.alpha * 0.72 * intensity).toFixed(3) + ")");
        g.addColorStop(0.55, "rgba(86, 30, 9, " + (pl.alpha * 0.38 * intensity).toFixed(3) + ")");
        g.addColorStop(1, "rgba(13, 10, 7, 0)");
      }
      wCtx.fillStyle = g;
      wCtx.beginPath();
      wCtx.arc(px, py, rad, 0, Math.PI * 2);
      wCtx.fill();
    }

    // 3. Colossal shadowed Leviathan dorsal ridge surging through the dust wall
    // Organic curved massive body — soft backlit rim, textured concentric rings
    var wormLen = Math.min(cw * 1.05, 1180);
    var wormHeadX = frontX + cw * 0.04;
    var wormTailX = wormHeadX - wormLen;
    var baseY = ch * 0.56 + rumble;

    wCtx.save();
    wCtx.beginPath();
    var steps = 48;
    // Upper dorsal crest arch
    for (var s = 0; s <= steps; s++) {
      var t = s / steps; // 0 = tail, 1 = head
      var x = wormTailX + t * wormLen;
      var thickness = Math.sin(Math.pow(t, 0.78) * Math.PI) * Math.min(ch * 0.28, 220);
      var undulate = Math.sin(t * Math.PI * 2.4 - progress * 5.2) * ch * 0.055;
      var y = baseY - thickness * 0.92 + undulate;
      if (s === 0) wCtx.moveTo(x, y);
      else wCtx.lineTo(x, y);
    }
    // Lower submerged belly returning to tail
    for (var s2 = steps; s2 >= 0; s2--) {
      var t2 = s2 / steps;
      var x2 = wormTailX + t2 * wormLen;
      var thick2 = Math.sin(Math.pow(t2, 0.78) * Math.PI) * Math.min(ch * 0.28, 220);
      var und2 = Math.sin(t2 * Math.PI * 2.4 - progress * 5.2) * ch * 0.055;
      var y2 = baseY + thick2 * 0.65 + und2;
      wCtx.lineTo(x2, y2);
    }
    wCtx.closePath();

    var bodyGrad = wCtx.createLinearGradient(0, baseY - 220, 0, baseY + 180);
    bodyGrad.addColorStop(0.0, "rgba(18, 9, 5, " + (0.86 * intensity).toFixed(3) + ")");
    bodyGrad.addColorStop(0.38, "rgba(38, 17, 7, " + (0.94 * intensity).toFixed(3) + ")");
    bodyGrad.addColorStop(1.0, "rgba(13, 10, 7, " + (0.72 * intensity).toFixed(3) + ")");
    wCtx.fillStyle = bodyGrad;
    wCtx.fill();

    // Clip concentric sand-armored ring ridges inside the Leviathan silhouette
    wCtx.clip();
    var ringCount = 28;
    for (var r = 1; r < ringCount; r++) {
      var rt = r / ringCount;
      var rx = wormTailX + rt * wormLen;
      var rUnd = Math.sin(rt * Math.PI * 2.4 - progress * 5.2) * ch * 0.055;
      var rThick = Math.sin(Math.pow(rt, 0.78) * Math.PI) * Math.min(ch * 0.28, 220);
      var rAlpha = (0.12 + 0.22 * rt) * intensity;

      wCtx.beginPath();
      wCtx.moveTo(rx - 18, baseY - rThick * 1.1 + rUnd);
      wCtx.quadraticCurveTo(rx + 26, baseY + rUnd, rx - 22, baseY + rThick * 0.9 + rUnd);
      wCtx.strokeStyle = "rgba(214, 134, 62, " + rAlpha.toFixed(3) + ")";
      wCtx.lineWidth = 2.2 + rt * 2.5;
      wCtx.stroke();

      // Deep shadow groove beside each armored plate
      wCtx.beginPath();
      wCtx.moveTo(rx - 22, baseY - rThick * 1.1 + rUnd);
      wCtx.quadraticCurveTo(rx + 21, baseY + rUnd, rx - 27, baseY + rThick * 0.9 + rUnd);
      wCtx.strokeStyle = "rgba(5, 3, 2, " + (0.55 * intensity).toFixed(3) + ")";
      wCtx.lineWidth = 4;
      wCtx.stroke();
    }
    wCtx.restore();

    // 4. Sweeping backlit crest mist partially concealing the Leviathan
    var mistGrad = wCtx.createLinearGradient(frontX - cw * 0.24, 0, frontX + cw * 0.16, 0);
    mistGrad.addColorStop(0, "rgba(208, 128, 48, 0)");
    mistGrad.addColorStop(0.55, "rgba(232, 178, 102, " + (0.34 * intensity).toFixed(3) + ")");
    mistGrad.addColorStop(1, "rgba(239, 230, 210, 0)");
    wCtx.fillStyle = mistGrad;
    wCtx.fillRect(0, 0, cw, ch);

    // 5. High-velocity spice dust & horizontal sand streaks
    for (var k = 0; k < particles.length; k++) {
      var pt = particles[k];
      var kx = frontX + pt.xOff * cw * pt.speed;
      var ky = pt.y * ch + Math.sin(progress * 6 + k) * 4;
      var ka = pt.alpha * intensity;
      wCtx.strokeStyle = pt.warm
        ? "rgba(242, 198, 130, " + ka.toFixed(3) + ")"
        : "rgba(32, 14, 6, " + (ka * 0.7).toFixed(3) + ")";
      wCtx.lineWidth = pt.size;
      wCtx.beginPath();
      wCtx.moveTo(kx - pt.streak * (0.6 + intensity * 0.8), ky);
      wCtx.lineTo(kx, ky);
      wCtx.stroke();
    }
  }

  /* ------------------------------------------------------------------------
     Scroll Frame Tick
     ------------------------------------------------------------------------ */
  function tick() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progressFill && docH > 0) {
      progressFill.style.transform =
        "scaleX(" + clamp(scrollY / docH, 0, 1).toFixed(4) + ")";
    }

    if (prefersReduced) return;

    // Prologue subtle zoom-out drift
    if (prologueImg) {
      var pRatio = clamp(scrollY / window.innerHeight, 0, 1.2);
      prologueImg.style.transform =
        "scale(" + (1.04 + pRatio * 0.14).toFixed(3) + ")";
      prologueImg.style.opacity = clamp(0.88 - pRatio * 0.45, 0.25, 0.88).toFixed(3);
    }

    // Transition I: Total Solar Eclipse
    if (eclipseGate && eclipseMoon && eclipseFlare && eclipseTitle && eclipsePhoto) {
      var ep = getProgress(eclipseGate);
      // Soft atmospheric totality swells smoothly over the fiery corona at midpoint
      var eclipseDark = smoothstep(0.18, 0.50, ep) * (1 - smoothstep(0.72, 1.0, ep));
      eclipseMoon.style.opacity = (eclipseDark * 0.96).toFixed(3);
      eclipseMoon.style.transform =
        "scale(" + (0.68 + ep * 0.65).toFixed(3) + ")";

      // Photo subtly scales and intensifies right before/after totality
      var photoScale = 1.0 + Math.sin(ep * Math.PI) * 0.1;
      eclipsePhoto.style.transform = "scale(" + photoScale.toFixed(3) + ")";
      eclipsePhoto.style.opacity = (0.35 + Math.sin(ep * Math.PI) * 0.62).toFixed(3);

      // Horizontal anamorphic flare spikes at totality (ep ~ 0.35 - 0.80)
      var totality = smoothstep(0.28, 0.52, ep) * (1 - smoothstep(0.62, 0.88, ep));
      eclipseFlare.style.opacity = totality.toFixed(3);
      eclipseFlare.style.transform = "scaleX(" + (0.15 + totality * 0.85).toFixed(3) + ")";

      // Title emerges cleanly through totality
      var tOp = smoothstep(0.26, 0.48, ep) * (1 - smoothstep(0.76, 0.98, ep));
      eclipseTitle.style.opacity = tOp.toFixed(3);
      eclipseTitle.style.transform = "translate3d(0," + ((1 - tOp) * 18).toFixed(1) + "px,0)";
    }

    // Transition II: Shai-Hulud Dust-Wall Sweep (L -> R)
    if (wormGate && wormReveal) {
      var wp = getProgress(wormGate);
      // Uncover Act III daylight slightly behind the leading storm wall
      var revealed = clamp((-0.14 + wp * 1.32) * 100, 0, 100);
      wormReveal.style.clipPath =
        "inset(0 " + (100 - revealed).toFixed(2) + "% 0 0)";

      if (wormRider) {
        var rX = -75 + wp * 210;
        var rOp = smoothstep(0.14, 0.34, wp) * (1 - smoothstep(0.66, 0.86, wp)) * 0.42;
        wormRider.style.transform = "translate3d(" + rX.toFixed(2) + "%, 0, 0)";
        wormRider.style.opacity = rOp.toFixed(3);
      }

      if (wormHint) {
        wormHint.style.opacity = (0.72 * (1 - smoothstep(0.05, 0.25, wp))).toFixed(3);
      }

      drawSandstormAndLeviathan(wp);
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
      resizeWormCanvas();
      requestTick();
    },
    { passive: true }
  );

  resizeWormCanvas();
  tick();

  /* ------------------------------------------------------------------------
     5. Interactive 2.39:1 <-> 1.43:1 IMAX 70mm Gate Comparator
     ------------------------------------------------------------------------ */
  var matteTop = document.getElementById("imax-matte-top");
  var matteBottom = document.getElementById("imax-matte-bottom");
  var imaxSpec = document.getElementById("imax-spec");
  var btnScope = document.getElementById("btn-scope");
  var btnImax = document.getElementById("btn-imax");

  function setImaxMode(mode) {
    if (!matteTop || !matteBottom || !btnScope || !btnImax) return;
    if (mode === "scope") {
      // Letterbox from 1.43:1 container down to 2.39:1 (each bar ~20.1%)
      matteTop.style.height = "20.1%";
      matteBottom.style.height = "20.1%";
      btnScope.classList.add("is-active");
      btnImax.classList.remove("is-active");
      if (imaxSpec) imaxSpec.textContent = "Standard Scope · 2.39:1 (Cropped)";
    } else {
      matteTop.style.height = "0%";
      matteBottom.style.height = "0%";
      btnImax.classList.add("is-active");
      btnScope.classList.remove("is-active");
      if (imaxSpec) imaxSpec.textContent = "Full 70mm IMAX · 1.43:1 (+67% Height)";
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

  /* ------------------------------------------------------------------------
     6. Optional Web Audio Arrakis Ambient Drone (user-initiated, zero autoplay)
     ------------------------------------------------------------------------ */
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
    waveCtx.strokeStyle = isPlaying ? "#eae4d8" : "rgba(234, 228, 216, 0.35)";
    waveCtx.lineWidth = 1.25;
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

      // Low-pass filter for subterranean warmth
      var filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 185;
      filter.Q.value = 2.4;

      // Sub-bass fundamental (D1 ~36.7 Hz) + fifth (A1 ~55 Hz) + detuned growl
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

      // Soft filtered desert wind noise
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

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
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
          ? "Ambient Desert Drone · Playing"
          : "Ambient Desert Drone · Play Synth";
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
    drawWave();
  }
})();

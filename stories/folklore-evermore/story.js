/* ==========================================================================
   folklore & evermore — Continuous Golden String, Dissolve, Filter & Audio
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
     4. Continuous Scroll-Illuminated Golden "invisible string"
     ------------------------------------------------------------------------ */
  const stringCanvas = document.getElementById("gold-string-canvas");
  const stringCtx = stringCanvas ? stringCanvas.getContext("2d") : null;

  const SPARK_MAX = 90;
  const sparks = [];
  let smoothTipDocY = 0;
  let lastTipDocY = 0;
  let docHeight = 1;
  let vpW = window.innerWidth || 1280;
  let vpH = window.innerHeight || 720;

  // Light section bounds (recomputed on resize) for subtle contrast adaptation
  let lightRanges = [];

  function measureLayout() {
    docHeight = Math.max(document.documentElement.scrollHeight, vpH + 1);
    lightRanges = ["folklore", "tracklist"]
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return [r.top + window.scrollY, r.bottom + window.scrollY];
      });
  }

  function isLightAt(docY) {
    return lightRanges.some(([top, bottom]) => docY >= top && docY <= bottom);
  }

  // Organic thread path in document coordinates:
  // weaves softly along left/right margins so it never cuts across faces/prose,
  // dipping gently toward center across atmospheric transition bands.
  function stringXAt(docY) {
    const mobile = vpW < 760;
    const t = clamp(docY / docHeight);

    // Base graceful swing across left <-> right margins
    const edgeOffset = mobile ? vpW * 0.045 : Math.min(vpW * 0.085, 118);
    const wave1 = Math.sin(t * Math.PI * 5.2 - 0.6);
    const wave2 = Math.sin(t * Math.PI * 13.7 + 1.1) * 0.14;
    const micro = Math.sin(docY * 0.0085) * (mobile ? 6 : 14);

    // Keep thread hugging outer edges in reading zones, sweeping loosely through transitions
    const raw = (wave1 + wave2) * 0.5;
    const marginX =
      raw < 0
        ? edgeOffset + (vpW * 0.5 - edgeOffset) * clamp((raw + 1) * 0.18)
        : vpW - edgeOffset - (vpW * 0.5 - edgeOffset) * clamp((1 - raw) * 0.18);

    // At the very start (prologue) and end (epilogue), pull softly closer to center
    const introPull = Math.exp(-Math.pow(t / 0.06, 2));
    const outroPull = Math.exp(-Math.pow((1 - t) / 0.065, 2));
    const centerPull = Math.max(introPull * 0.68, outroPull * 0.72);

    return lerp(marginX, vpW * 0.5, centerPull) + micro;
  }

  function spawnSpark(x, docY, energy = 1) {
    if (sparks.length >= SPARK_MAX) sparks.shift();
    sparks.push({
      x: x + (Math.random() - 0.5) * 8,
      docY: docY + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 0.65,
      vy: 0.25 + Math.random() * 0.9 * (0.6 + energy * 0.5),
      r: 0.8 + Math.random() * 1.9,
      life: 1,
      decay: 0.012 + Math.random() * 0.016,
    });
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
    measureLayout();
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
    if (!stringCtx || !stringCanvas) return;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, docHeight - vpH);
    const progress = clamp(scrollY / maxScroll);

    // Leading illuminated tip travels cleanly from ~24% of first viewport to bottom of document
    const targetTipDocY =
      scrollY + lerp(vpH * 0.24, vpH * 0.82, Math.pow(progress, 0.85));

    if (smoothTipDocY === 0) smoothTipDocY = targetTipDocY;
    smoothTipDocY = prefersReduced
      ? targetTipDocY
      : lerp(smoothTipDocY, targetTipDocY, 0.16);

    const tipSpeed = Math.abs(smoothTipDocY - lastTipDocY);
    lastTipDocY = smoothTipDocY;

    stringCtx.clearRect(0, 0, vpW, vpH);

    // Visible segment range in document Y
    const visStart = Math.max(0, scrollY - 80);
    const visEnd = Math.min(docHeight, scrollY + vpH + 80);
    const litEnd = Math.min(visEnd, smoothTipDocY);

    if (litEnd > visStart) {
      const step = 10;
      const onLight = isLightAt(smoothTipDocY);

      // Build smooth path points for the visible illuminated segment
      const pts = [];
      for (let y = visStart; y <= litEnd; y += step) {
        pts.push({ x: stringXAt(y), y: y - scrollY, docY: y });
      }
      pts.push({ x: stringXAt(litEnd), y: litEnd - scrollY, docY: litEnd });

      if (pts.length >= 2) {
        const trace = () => {
          stringCtx.beginPath();
          stringCtx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            stringCtx.lineTo(pts[i].x, pts[i].y);
          }
        };

        stringCtx.save();
        stringCtx.lineCap = "round";
        stringCtx.lineJoin = "round";

        // Pass 1: Soft wide amber outer halo (matching willow video still)
        stringCtx.strokeStyle = onLight
          ? "rgba(196, 128, 28, 0.24)"
          : "rgba(235, 168, 52, 0.34)";
        stringCtx.lineWidth = onLight ? 7 : 10;
        stringCtx.shadowColor = onLight
          ? "rgba(196, 128, 28, 0.45)"
          : "rgba(255, 198, 82, 0.85)";
        stringCtx.shadowBlur = onLight ? 8 : 16;
        trace();
        stringCtx.stroke();

        // Pass 2: Warm luminous gold body
        stringCtx.shadowBlur = onLight ? 2 : 6;
        stringCtx.strokeStyle = onLight
          ? "rgba(182, 118, 24, 0.78)"
          : "rgba(250, 206, 98, 0.92)";
        stringCtx.lineWidth = 2.1;
        trace();
        stringCtx.stroke();

        // Pass 3: Delicate bright incandescent core filament
        stringCtx.shadowBlur = 0;
        stringCtx.strokeStyle = onLight
          ? "rgba(255, 240, 186, 0.72)"
          : "rgba(255, 247, 210, 0.95)";
        stringCtx.lineWidth = 0.85;
        trace();
        stringCtx.stroke();

        stringCtx.restore();

        // Leading glowing tip node right at current scroll progress
        const tipX = stringXAt(smoothTipDocY);
        const tipY = smoothTipDocY - scrollY;
        const pulse = 1 + Math.sin(now * 0.005) * 0.18;

        const tipGrad = stringCtx.createRadialGradient(
          tipX,
          tipY,
          0,
          tipX,
          tipY,
          16 * pulse
        );
        tipGrad.addColorStop(0, "rgba(255, 252, 224, 0.98)");
        tipGrad.addColorStop(0.28, "rgba(248, 200, 88, 0.72)");
        tipGrad.addColorStop(1, "rgba(218, 146, 42, 0)");

        stringCtx.fillStyle = tipGrad;
        stringCtx.beginPath();
        stringCtx.arc(tipX, tipY, 16 * pulse, 0, Math.PI * 2);
        stringCtx.fill();

        // Emit soft golden stardust sparks along the glowing filament while scrolling
        if (!prefersReduced) {
          if (tipSpeed > 0.6 || Math.random() < 0.22) {
            const count = tipSpeed > 6 ? 3 : 1;
            for (let k = 0; k < count; k++) {
              spawnSpark(tipX, smoothTipDocY, clamp(tipSpeed / 12));
            }
          }
          if (Math.random() < 0.12 && pts.length > 4) {
            const pick = pts[Math.floor(Math.random() * pts.length)];
            spawnSpark(pick.x, pick.docY, 0.35);
          }
        }
      }
    }

    // Update & render drifting gold dust particles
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
        const alpha = s.life * (onLight ? 0.62 : 0.9);
        const rad = s.r * (0.65 + s.life * 0.5);

        const sg = stringCtx.createRadialGradient(s.x, sy, 0, s.x, sy, rad * 2.4);
        sg.addColorStop(0, `rgba(255, 240, 180, ${alpha.toFixed(3)})`);
        sg.addColorStop(0.5, `rgba(218, 152, 46, ${(alpha * 0.45).toFixed(3)})`);
        sg.addColorStop(1, "rgba(218, 152, 46, 0)");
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
  window.addEventListener("load", measureLayout, { passive: true });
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

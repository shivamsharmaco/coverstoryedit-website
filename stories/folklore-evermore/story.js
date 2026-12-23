/* ==========================================================================
   folklore & evermore — Scroll Transitions, Tracklist Filter & Room Tone
   ========================================================================== */
(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------------
     1. Prologue Mist Parallax
     ------------------------------------------------------------------------ */
  const mistImg = document.getElementById("prologue-mist");
  const prologue = document.getElementById("prologue");

  /* ------------------------------------------------------------------------
     2. Season Gate (folklore silver fog -> evermore autumn pine/rust)
     ------------------------------------------------------------------------ */
  const seasonGate = document.getElementById("season-gate");
  const seasonFog = document.getElementById("season-bg-fog");
  const seasonAutumn = document.getElementById("season-bg-autumn");
  const seasonText = document.getElementById("season-text");
  const seasonCanvas = document.getElementById("season-canvas");
  const seasonCtx = seasonCanvas ? seasonCanvas.getContext("2d") : null;

  let seasonProgress = 0;
  const seasonMotes = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 0.2371 + 0.07) % 1,
    y: (i * 0.618 + 0.13) % 1,
    r: 1.2 + (i % 4) * 0.9,
    speed: 0.012 + (i % 5) * 0.004,
    drift: ((i % 7) - 3) * 0.003,
    phase: i * 1.1,
  }));

  /* ------------------------------------------------------------------------
     3. Winter Gate (snowfall over emerald cloak in white pines)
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
    speed: 0.025 + (i % 6) * 0.009,
    sway: 0.006 + (i % 3) * 0.004,
    phase: i * 0.85,
  }));

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (seasonCanvas) {
      seasonCanvas.width = Math.floor(seasonCanvas.clientWidth * dpr);
      seasonCanvas.height = Math.floor(seasonCanvas.clientHeight * dpr);
    }
    if (snowCanvas) {
      snowCanvas.width = Math.floor(snowCanvas.clientWidth * dpr);
      snowCanvas.height = Math.floor(snowCanvas.clientHeight * dpr);
    }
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
      seasonProgress = p;
      const cross = clamp((p - 0.12) / 0.62);
      if (seasonAutumn) seasonAutumn.style.opacity = cross.toFixed(3);
      if (seasonFog) seasonFog.style.opacity = (1 - cross * 0.85).toFixed(3);

      const textIn = clamp((p - 0.22) / 0.28);
      const textOut = 1 - clamp((p - 0.78) / 0.22);
      const vis = prefersReduced ? 1 : Math.min(textIn, textOut);
      if (seasonText) {
        seasonText.style.opacity = vis.toFixed(3);
        seasonText.style.transform = `translateY(${((1 - textIn) * 20).toFixed(1)}px)`;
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
        winterTitle.style.transform = `translateY(${((1 - tIn) * 18).toFixed(1)}px)`;
      }
    }
  }

  let rafId = null;
  function animateParticles(now) {
    const t = now * 0.001;

    if (seasonCtx && seasonCanvas && !prefersReduced) {
      const w = seasonCanvas.width;
      const h = seasonCanvas.height;
      seasonCtx.clearRect(0, 0, w, h);

      const warm = clamp((seasonProgress - 0.18) / 0.58);
      const rCol = Math.round(lerp(235, 218, warm));
      const gCol = Math.round(lerp(233, 142, warm));
      const bCol = Math.round(lerp(228, 72, warm));

      for (const m of seasonMotes) {
        const x = ((m.x + Math.sin(t * 0.35 + m.phase) * 0.02 + t * m.drift) % 1 + 1) % 1;
        const y = ((m.y - t * m.speed * (0.6 + warm * 0.6)) % 1 + 1) % 1;
        const alpha = (0.14 + 0.24 * Math.sin(t * 0.9 + m.phase) ** 2) * (0.55 + warm * 0.45);
        seasonCtx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
        seasonCtx.beginPath();
        seasonCtx.arc(x * w, y * h, m.r * (w / 900 + 0.8), 0, Math.PI * 2);
        seasonCtx.fill();
      }
    }

    if (snowCtx && snowCanvas && winterVisible && !prefersReduced) {
      const w = snowCanvas.width;
      const h = snowCanvas.height;
      snowCtx.clearRect(0, 0, w, h);

      for (const f of flakes) {
        const x = ((f.x + Math.sin(t * 0.55 + f.phase) * f.sway) % 1 + 1) % 1;
        const y = (f.y + t * f.speed) % 1;
        const alpha = 0.28 + 0.36 * (f.r / 3.5);
        snowCtx.fillStyle = `rgba(248, 246, 242, ${alpha.toFixed(3)})`;
        snowCtx.beginPath();
        snowCtx.arc(x * w, y * h, f.r * (w / 950 + 0.7), 0, Math.PI * 2);
        snowCtx.fill();
      }
    }

    rafId = requestAnimationFrame(animateParticles);
  }

  resizeCanvases();
  updateScroll();
  window.addEventListener("resize", resizeCanvases, { passive: true });
  window.addEventListener("scroll", updateScroll, { passive: true });
  if (!prefersReduced) {
    rafId = requestAnimationFrame(animateParticles);
  } else {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) cancelAnimationFrame(rafId);
    });
  }

  /* ------------------------------------------------------------------------
     4. Tracklist Thread Filter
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
     5. Ambient Room Tone (Pure Web Audio: soft felt chord pad + vinyl noise)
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

    // Warm chord oscillators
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

    // Subtle soft vinyl dust hiss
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

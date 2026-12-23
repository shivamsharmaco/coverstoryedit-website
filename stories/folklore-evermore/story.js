/* ==========================================================================
   folklore & evermore — Lore-Friendly Scroll Transitions, Thread SVG & Audio
   ========================================================================== */
(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  /* ------------------------------------------------------------------------
     1. Prologue Mist Parallax + Parting Fog Curtains + Darkroom Develop
     ------------------------------------------------------------------------ */
  const mistImg = document.getElementById("prologue-mist");
  const prologue = document.getElementById("prologue");
  const fogLeft = document.getElementById("fog-left");
  const fogRight = document.getElementById("fog-right");
  const developPlate = document.getElementById("develop-plate");
  const developImg = developPlate ? developPlate.querySelector("img") : null;

  /* ------------------------------------------------------------------------
     2. Season Gate: Invisible String + Piano Portal + Plaid Bloom + Orbs
     ------------------------------------------------------------------------ */
  const seasonGate = document.getElementById("season-gate");
  const seasonFog = document.getElementById("season-bg-fog");
  const seasonPlaid = document.getElementById("season-bg-plaid");
  const seasonAutumn = document.getElementById("season-bg-autumn");
  const pianoPortal = document.getElementById("piano-portal");
  const stringPath = document.getElementById("invisible-string-path");
  const seasonText = document.getElementById("season-text");
  const seasonCanvas = document.getElementById("season-canvas");
  const seasonCtx = seasonCanvas ? seasonCanvas.getContext("2d") : null;

  let stringLength = 0;
  if (stringPath && typeof stringPath.getTotalLength === "function") {
    stringLength = stringPath.getTotalLength();
    stringPath.style.strokeDasharray = `${stringLength}`;
    stringPath.style.strokeDashoffset = prefersReduced ? "0" : `${stringLength}`;
  }

  let seasonProgress = 0;
  let seasonVisible = false;
  const seasonMotes = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 0.2371 + 0.07) % 1,
    y: (i * 0.618 + 0.13) % 1,
    r: 1.4 + (i % 4) * 1.15,
    speed: 0.014 + (i % 5) * 0.005,
    drift: ((i % 7) - 3) * 0.0032,
    phase: i * 1.1,
  }));

  /* ------------------------------------------------------------------------
     3. Winter Gate: Willow Orbs Cooling into Snow + Frosted Window Thaw
     ------------------------------------------------------------------------ */
  const winterGate = document.getElementById("winter-gate");
  const winterPhoto = document.getElementById("winter-photo");
  const winterFrost = document.getElementById("winter-frost");
  const winterTitle = document.getElementById("winter-title");
  const snowCanvas = document.getElementById("snow-canvas");
  const snowCtx = snowCanvas ? snowCanvas.getContext("2d") : null;

  let winterProgress = 0;
  let winterVisible = false;
  const flakes = Array.from({ length: 72 }, (_, i) => ({
    x: (i * 0.193 + 0.04) % 1,
    y: (i * 0.371 + 0.09) % 1,
    r: 1.1 + (i % 4) * 0.9,
    speed: 0.022 + (i % 6) * 0.009,
    sway: 0.006 + (i % 3) * 0.004,
    phase: i * 0.85,
    goldHint: i % 3 === 0,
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
    drawTracklistThread(currentFilter);
  }

  function gateProgress(el) {
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const total = Math.max(1, el.offsetHeight - window.innerHeight);
    return clamp(-rect.top / total);
  }

  function updateScroll() {
    const vh = window.innerHeight || 1;

    // 1a. Prologue parallax & parting fog curtains
    if (prologue) {
      const rect = prologue.getBoundingClientRect();
      const p = clamp(-rect.top / vh);
      if (mistImg && !prefersReduced) {
        mistImg.style.transform = `scale(${(1.08 + p * 0.06).toFixed(4)}) translateY(${(p * 32).toFixed(1)}px)`;
      }
      if (!prefersReduced) {
        const split = easeOutCubic(clamp(p / 0.85));
        if (fogLeft) {
          fogLeft.style.transform = `translateX(${(-split * 58).toFixed(2)}%)`;
          fogLeft.style.opacity = (1 - split * 0.92).toFixed(3);
        }
        if (fogRight) {
          fogRight.style.transform = `translateX(${(split * 58).toFixed(2)}%)`;
          fogRight.style.opacity = (1 - split * 0.92).toFixed(3);
        }
      }
    }

    // 1b. Darkroom silver-gelatin print develop on first folklore image
    if (developPlate && developImg) {
      if (prefersReduced) {
        developImg.style.opacity = "1";
        developImg.style.filter = "grayscale(1) contrast(1) brightness(1)";
      } else {
        const rect = developPlate.getBoundingClientRect();
        const dp = clamp((vh * 0.96 - rect.top) / (vh * 0.62));
        const e = easeOutCubic(dp);
        developImg.style.opacity = lerp(0.38, 1, e).toFixed(3);
        developImg.style.filter = `grayscale(1) contrast(${lerp(0.7, 1.02, e).toFixed(3)}) brightness(${lerp(1.22, 1, e).toFixed(3)})`;
      }
    }

    // 2. Season Gate: invisible string -> piano portal -> plaid bloom
    if (seasonGate) {
      const rect = seasonGate.getBoundingClientRect();
      seasonVisible = rect.bottom > -120 && rect.top < vh + 120;
      const p = gateProgress(seasonGate);
      seasonProgress = p;

      // Golden invisible string unspools downward (0 -> 0.58)
      if (stringPath && stringLength && !prefersReduced) {
        const draw = easeOutCubic(clamp(p / 0.58));
        stringPath.style.strokeDashoffset = (stringLength * (1 - draw)).toFixed(2);
        const fadeOut = 1 - clamp((p - 0.72) / 0.25);
        stringPath.style.opacity = fadeOut.toFixed(3);
      }

      // cardigan -> willow piano bench portal opens outward (0.14 -> 0.72)
      if (pianoPortal && !prefersReduced) {
        const open = easeOutCubic(clamp((p - 0.14) / 0.54));
        const sx = lerp(0.012, 1.15, open);
        const op = clamp((p - 0.08) / 0.18) * (1 - clamp((p - 0.78) / 0.22));
        pianoPortal.style.transform = `translateX(-50%) scaleX(${sx.toFixed(4)})`;
        pianoPortal.style.opacity = op.toFixed(3);
      }

      // Plaid warmth bloom underneath (0.28 -> 0.8)
      const plaidFade = clamp((p - 0.28) / 0.45);
      if (seasonPlaid) seasonPlaid.style.opacity = plaidFade.toFixed(3);

      const cross = clamp((p - 0.34) / 0.52);
      if (seasonAutumn) seasonAutumn.style.opacity = cross.toFixed(3);
      if (seasonFog) seasonFog.style.opacity = (1 - cross * 0.92).toFixed(3);

      // Copy beat
      const textIn = clamp((p - 0.36) / 0.24);
      const textOut = 1 - clamp((p - 0.82) / 0.18);
      const vis = prefersReduced ? 1 : Math.min(textIn, textOut);
      if (seasonText) {
        seasonText.style.opacity = vis.toFixed(3);
        seasonText.style.transform = `translateY(${((1 - textIn) * 20).toFixed(1)}px)`;
      }
    }

    // 3. Winter Gate: frosted window thaw + willow orbs cooling into snow
    if (winterGate) {
      const rect = winterGate.getBoundingClientRect();
      winterVisible = rect.bottom > -120 && rect.top < vh + 120;
      const p = gateProgress(winterGate);
      winterProgress = p;

      if (winterPhoto && !prefersReduced) {
        winterPhoto.style.transform = `scale(${(1.04 + p * 0.06).toFixed(4)}) translateY(${((p - 0.5) * -28).toFixed(1)}px)`;
      }

      // Frosted glass thaws clear as you scroll in (0.04 -> 0.52)
      if (winterFrost && !prefersReduced) {
        const thaw = easeOutCubic(clamp((p - 0.04) / 0.48));
        winterFrost.style.opacity = (1 - thaw).toFixed(3);
      } else if (winterFrost) {
        winterFrost.style.opacity = "0";
      }

      const tIn = clamp((p - 0.24) / 0.26);
      const tOut = 1 - clamp((p - 0.82) / 0.18);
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

    // Season Gate: misty motes warming into glowing golden willow fireflies
    if (seasonCtx && seasonCanvas && seasonVisible && !prefersReduced) {
      const w = seasonCanvas.width;
      const h = seasonCanvas.height;
      seasonCtx.clearRect(0, 0, w, h);

      const warm = clamp((seasonProgress - 0.14) / 0.5);
      for (const m of seasonMotes) {
        const x = ((m.x + Math.sin(t * 0.35 + m.phase) * 0.025 + t * m.drift) % 1 + 1) % 1;
        const y = ((m.y - t * m.speed * (0.6 + warm * 0.85)) % 1 + 1) % 1;
        const pulse = 0.22 + 0.48 * Math.pow(Math.sin(t * 1.15 + m.phase), 2);
        const radius = m.r * (w / 900 + 0.85) * (1 + warm * 0.65);

        if (warm > 0.2) {
          // Soft glowing lantern halo for willow fireflies
          const grad = seasonCtx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * 3.4);
          grad.addColorStop(0, `rgba(255, 224, 150, ${(pulse * warm * 0.85).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(218, 142, 68, ${(pulse * warm * 0.32).toFixed(3)})`);
          grad.addColorStop(1, "rgba(218, 142, 68, 0)");
          seasonCtx.fillStyle = grad;
          seasonCtx.beginPath();
          seasonCtx.arc(x * w, y * h, radius * 3.4, 0, Math.PI * 2);
          seasonCtx.fill();
        } else {
          seasonCtx.fillStyle = `rgba(235, 233, 228, ${(pulse * 0.45).toFixed(3)})`;
          seasonCtx.beginPath();
          seasonCtx.arc(x * w, y * h, radius, 0, Math.PI * 2);
          seasonCtx.fill();
        }
      }
    }

    // Winter Gate: golden willow orbs gently cool into crisp white snowfall
    if (snowCtx && snowCanvas && winterVisible && !prefersReduced) {
      const w = snowCanvas.width;
      const h = snowCanvas.height;
      snowCtx.clearRect(0, 0, w, h);

      const cool = clamp((winterProgress - 0.08) / 0.45);
      for (const f of flakes) {
        const x = ((f.x + Math.sin(t * 0.52 + f.phase) * f.sway) % 1 + 1) % 1;
        const y = (f.y + t * f.speed) % 1;
        const isGold = f.goldHint && cool < 0.92;
        const rad = f.r * (w / 950 + 0.72);

        if (isGold) {
          const goldAmt = 1 - cool;
          const grad = snowCtx.createRadialGradient(x * w, y * h, 0, x * w, y * h, rad * 3.2);
          grad.addColorStop(0, `rgba(255, 222, 138, ${(0.82 * goldAmt).toFixed(3)})`);
          grad.addColorStop(1, "rgba(255, 222, 138, 0)");
          snowCtx.fillStyle = grad;
          snowCtx.beginPath();
          snowCtx.arc(x * w, y * h, rad * 3.2, 0, Math.PI * 2);
          snowCtx.fill();
        } else {
          const alpha = 0.28 + 0.44 * (f.r / 3.8);
          snowCtx.fillStyle = `rgba(248, 246, 242, ${alpha.toFixed(3)})`;
          snowCtx.beginPath();
          snowCtx.arc(x * w, y * h, rad, 0, Math.PI * 2);
          snowCtx.fill();
        }
      }
    }

    rafId = requestAnimationFrame(animateParticles);
  }

  /* ------------------------------------------------------------------------
     4. Tracklist Thread Filter + Dynamic Golden SVG Connector
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const trackRows = document.querySelectorAll(".track-row");
  const folkWrap = document.querySelector(".track-list-wrap");
  const folkThreadSvg = document.getElementById("folk-thread-svg");
  let currentFilter = "all";

  function drawTracklistThread(filter) {
    if (!folkThreadSvg || !folkWrap) return;
    while (folkThreadSvg.firstChild) folkThreadSvg.removeChild(folkThreadSvg.firstChild);

    if (filter !== "triangle") return;

    const wrapRect = folkWrap.getBoundingClientRect();
    const matched = Array.from(folkWrap.querySelectorAll(".track-row.is-highlighted"));
    if (matched.length < 2) return;

    const points = matched.map((row) => {
      const r = row.getBoundingClientRect();
      return {
        x: -10,
        y: r.top - wrapRect.top + r.height / 2,
      };
    });

    const ns = "http://www.w3.org/2000/svg";
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cx = i % 2 === 1 ? -28 : -2;
      const cy = (prev.y + curr.y) / 2;
      d += ` Q ${cx} ${cy} ${curr.x} ${curr.y}`;
    }

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#b05626");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-dasharray", "3 3");
    path.setAttribute("opacity", "0.78");
    folkThreadSvg.appendChild(path);

    points.forEach((pt) => {
      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("cx", String(pt.x));
      dot.setAttribute("cy", String(pt.y));
      dot.setAttribute("r", "3.2");
      dot.setAttribute("fill", "#b05626");
      folkThreadSvg.appendChild(dot);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter || "all";
      currentFilter = target;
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

      drawTracklistThread(target);
    });
  });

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

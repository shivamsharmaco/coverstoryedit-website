/* ==========================================================================
   folklore & evermore — Quiet Matte Thread, Natural Color Turn & Reveals
   Zero glow · Zero sparks · Zero cursor magnet · Zero bouncing UI
   ========================================================================== */
(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  const mistImg = document.getElementById("prologue-mist");
  const titleLeaf = document.getElementById("prologue");
  const turnSection = document.getElementById("season-turn");
  const turnBraid = document.getElementById("turn-braid");
  const trunkImg = document.getElementById("trunk-img");
  const canvas = document.getElementById("twine-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  /* ------------------------------------------------------------------------
     1. Calm Photobook Reveals
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window && !prefersReduced) {
    document.documentElement.classList.add("has-reveal");
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -5% 0px" }
    );
    revealEls.forEach((el) => obs.observe(el));
  }

  /* ------------------------------------------------------------------------
     2. Quiet Matte Linen/Graphite -> Antique Gold Thread (Option A)
     ------------------------------------------------------------------------ */
  let vpW = window.innerWidth || 1280;
  let vpH = window.innerHeight || 720;
  let docH = 1;
  let spline = [];
  let warmStartY = 0;
  let warmEndY = 1;
  let smoothTipY = 0;
  let darkRanges = [];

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

  function buildSpline() {
    docH = Math.max(document.documentElement.scrollHeight, vpH + 1);
    const mobile = vpW < 760;
    const sheetEl = document.querySelector("#folklore .sheet");
    const sheetLeft = sheetEl ? absRect(sheetEl).left : Math.max(24, (vpW - 1180) * 0.5);
    // Rest calmly inside the outer left paper margin like a stitched bookbinding thread
    const gutterPad = mobile ? 9 : Math.max(18, Math.min(46, sheetLeft * 0.52));
    const sway = mobile ? 3 : 11;

    darkRanges = ["evermore", "close"]
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map((el) => {
        const r = absRect(el);
        return [r.top, r.bottom];
      });

    const pts = [];
    const add = (x, y) => {
      const cx = clamp(x, 6, vpW - 6);
      const cy = clamp(y, 8, docH - 20);
      if (pts.length && cy <= pts[pts.length - 1].y + 28) return;
      pts.push({ x: cx, y: cy });
    };

    // Measure color warm-in across The Turn
    if (turnSection) {
      const tr = absRect(turnSection);
      warmStartY = tr.top + tr.h * 0.15;
      warmEndY = tr.top + tr.h * 0.85;
    } else {
      warmStartY = docH * 0.45;
      warmEndY = docH * 0.55;
    }

    // Begin cleanly below the title leaf so the opening stays untouched
    const startY = titleLeaf ? absRect(titleLeaf).bottom + 18 : vpH + 18;
    const endY = docH - 56;
    const span = Math.max(1, endY - startY);
    const count = Math.max(10, Math.round(span / 420));

    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const y = lerp(startY, endY, t);
      const wave = Math.sin(t * Math.PI * 5.5) * sway + Math.sin(t * Math.PI * 11.3 + 0.8) * (sway * 0.28);
      add(gutterPad + wave, y);
    }

    spline = [];
    if (pts.length < 2) return;

    const steps = 18;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        spline.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        });
      }
    }
    spline.push(pts[pts.length - 1]);
  }

  function isDark(docY) {
    return darkRanges.some(([t, b]) => docY >= t && docY <= b);
  }

  function warmthAt(docY) {
    return clamp((docY - warmStartY) / Math.max(1, warmEndY - warmStartY));
  }

  function mix(a, b, t, alpha) {
    return `rgba(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))}, ${alpha})`;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vpW = window.innerWidth || 1280;
    vpH = window.innerHeight || 720;
    if (canvas) {
      canvas.width = Math.floor(vpW * dpr);
      canvas.height = Math.floor(vpH * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    buildSpline();
  }

  function drawTwine() {
    if (!ctx || !canvas || !spline.length) return;
    const sy = window.scrollY;
    const maxScroll = Math.max(1, docH - vpH);
    const p = clamp(sy / maxScroll);
    const targetTip = sy + lerp(vpH * 0.25, vpH * 0.85, p);

    smoothTipY = smoothTipY === 0 || prefersReduced
      ? targetTip
      : lerp(smoothTipY, targetTip, 0.14);

    ctx.clearRect(0, 0, vpW, vpH);

    const startY = spline[0].y;
    if (smoothTipY <= startY + 2) return;

    const visTop = Math.max(startY, sy - 80);
    const visBot = Math.min(sy + vpH + 80, smoothTipY);

    const vis = [];
    for (let i = 0; i < spline.length; i++) {
      const pt = spline[i];
      if (pt.y < visTop) continue;
      if (pt.y > visBot) break;
      vis.push({ x: pt.x, y: pt.y - sy, docY: pt.y });
    }
    if (vis.length < 2) return;

    const w0 = warmthAt(vis[0].docY);
    const w1 = warmthAt(vis[vis.length - 1].docY);
    const dark = isDark(smoothTipY);

    // Matte graphite/linen in folklore -> muted antique gold in evermore (zero glow)
    const coolCol = dark ? [214, 208, 196] : [64, 62, 57];
    const warmCol = dark ? [208, 162, 92] : [142, 94, 40];
    const alpha = dark ? 0.64 : 0.62;

    const grad = ctx.createLinearGradient(0, vis[0].y, 0, vis[vis.length - 1].y || 1);
    grad.addColorStop(0, mix(coolCol, warmCol, w0, alpha));
    grad.addColorStop(1, mix(coolCol, warmCol, w1, alpha));

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.45;
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.moveTo(vis[0].x, vis[0].y);
    for (let i = 1; i < vis.length - 1; i++) {
      const mx = (vis[i].x + vis[i + 1].x) * 0.5;
      const my = (vis[i].y + vis[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(vis[i].x, vis[i].y, mx, my);
    }
    const last = vis[vis.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();

    // Subtle stitched binding tick marks at chapter starts
    const chapterIds = ["folklore", "season-turn", "evermore", "liner-notes"];
    ctx.lineWidth = 1.1;
    chapterIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const yDoc = absRect(el).top + 38;
      if (yDoc < visTop || yDoc > visBot) return;
      let nearest = vis[0];
      let best = Infinity;
      for (const pt of vis) {
        const d = Math.abs(pt.docY - yDoc);
        if (d < best) {
          best = d;
          nearest = pt;
        }
      }
      const w = warmthAt(yDoc);
      ctx.strokeStyle = mix(coolCol, warmCol, w, 0.72);
      ctx.beginPath();
      ctx.moveTo(nearest.x - 6, yDoc - sy);
      ctx.lineTo(nearest.x + 6, yDoc - sy);
      ctx.stroke();
    });

    // Small un-glowing inked knot at the tip
    ctx.fillStyle = mix(coolCol, warmCol, w1, 0.85);
    ctx.beginPath();
    ctx.arc(last.x, last.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     3. Calm Scroll Effects (title drift, braid color warm-in, trunk drift)
     ------------------------------------------------------------------------ */
  function onScroll() {
    const vh = window.innerHeight || 1;

    if (titleLeaf && mistImg && !prefersReduced) {
      const r = titleLeaf.getBoundingClientRect();
      const p = clamp(-r.top / vh);
      mistImg.style.transform = `scale(${(1.05 + p * 0.04).toFixed(4)}) translateY(${(p * 24).toFixed(1)}px)`;
    }

    if (turnSection && turnBraid) {
      const r = turnSection.getBoundingClientRect();
      const p = clamp((vh * 0.88 - r.top) / (vh * 0.72 + r.height * 0.35));
      const warm = prefersReduced ? 1 : easeOutCubic(p);
      const gray = (1 - warm).toFixed(3);
      const sat = lerp(1, 1.06, warm).toFixed(3);
      const bri = lerp(0.96, 1, warm).toFixed(3);
      turnBraid.style.filter = `grayscale(${gray}) saturate(${sat}) contrast(1.03) brightness(${bri})`;
    }

    if (trunkImg && !prefersReduced) {
      const r = trunkImg.parentElement.getBoundingClientRect();
      if (r.bottom > -80 && r.top < vh + 80) {
        const p = clamp((vh - r.top) / (vh + r.height));
        trunkImg.style.transform = `scale(${lerp(1.05, 1, p).toFixed(4)}) translateY(${lerp(-10, 10, p).toFixed(1)}px)`;
      }
    }
  }

  function tick() {
    drawTwine();
    if (!prefersReduced) requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     4. Vintage Drop Caps (activates automatically once [placeholders] are replaced)
     ------------------------------------------------------------------------ */
  [
    "#folklore .spread--opener .manuscript p",
    "#evermore .ever-opening .manuscript p",
  ].forEach((sel) => {
    const p = document.querySelector(sel);
    if (p && !p.textContent.trim().startsWith("[")) {
      p.classList.add("has-dropcap");
    }
  });

  /* ------------------------------------------------------------------------
     5. Hidden Tactile Echo Warmth (hover/tap any track 1-8 or its footnote)
     ------------------------------------------------------------------------ */
  const echoItems = document.querySelectorAll("[data-echo]");
  let lockedEcho = null;

  function setEchoWarm(id) {
    echoItems.forEach((el) => {
      el.classList.toggle("is-echo-warm", Boolean(id) && el.dataset.echo === id);
    });
  }

  echoItems.forEach((el) => {
    const id = el.dataset.echo;
    el.addEventListener("mouseenter", () => {
      if (!lockedEcho) setEchoWarm(id);
    });
    el.addEventListener("mouseleave", () => {
      if (!lockedEcho) setEchoWarm(null);
    });
    el.addEventListener("click", () => {
      lockedEcho = lockedEcho === id ? null : id;
      setEchoWarm(lockedEcho);
    });
  });

  resize();
  onScroll();
  window.addEventListener("load", () => {
    buildSpline();
    onScroll();
    drawTwine();
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  if (!prefersReduced) {
    requestAnimationFrame(tick);
  } else {
    drawTwine();
    window.addEventListener("scroll", drawTwine, { passive: true });
  }
})();

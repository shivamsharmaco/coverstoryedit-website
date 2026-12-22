/* ==========================================================================
   DUNE: PART THREE — Scroll-Driven Transitions
   1) Spread 01 -> 02: Solar Eclipse Sweep
   2) Spread 02 -> 03: Sandworm Sweep (Left -> Right, Vermilion -> Saffron)
   ========================================================================== */

(function () {
  var prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced) return;

  var eclipseSection = document.getElementById("eclipse-transition");
  var eclipseDisc = document.getElementById("eclipse-disc");
  var eclipseCaption = document.getElementById("eclipse-caption");

  var wormSection = document.getElementById("worm-transition");
  var wormRunner = document.getElementById("worm-runner");
  var wormReveal = document.getElementById("worm-reveal");

  var parallaxEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-parallax]")
  );

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function getProgress(el) {
    if (!el) return 0;
    var rect = el.getBoundingClientRect();
    var scrollable = el.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function tick() {
    /* 1. Solar Eclipse Sweep (Spread 01 -> 02) */
    if (eclipseSection && eclipseDisc && eclipseCaption) {
      var ep = getProgress(eclipseSection);
      // Scale expands from 0.35 -> 8.5 to swallow the viewport at midpoint
      var discScale = 0.35 + Math.pow(ep, 1.35) * 8.2;
      eclipseDisc.style.transform = "scale(" + discScale.toFixed(3) + ")";

      // Caption rises cleanly around ep 0.32 -> 0.72
      var capOpacity = 0;
      if (ep > 0.28 && ep < 0.92) {
        capOpacity = ep < 0.55 ? (ep - 0.28) / 0.27 : (0.92 - ep) / 0.37;
      }
      var capY = (1 - capOpacity) * 20;
      eclipseCaption.style.opacity = clamp(capOpacity, 0, 1).toFixed(3);
      eclipseCaption.style.transform = "translate3d(0," + capY.toFixed(1) + "px,0)";
    }

    /* 2. Sandworm Sweep (Spread 02 -> 03, Left -> Right) */
    if (wormSection && wormRunner && wormReveal) {
      var wp = getProgress(wormSection);
      // Worm rips from -110% off-left to +110% off-right
      var wormX = -110 + wp * 220;
      // Subtle heavy undulation rumble as it crosses
      var wormY = -50 + Math.sin(wp * Math.PI * 6) * 2.2;
      wormRunner.style.transform =
        "translate3d(" + wormX.toFixed(2) + "%, " + wormY.toFixed(2) + "%, 0)";

      // Saffron gold band uncovers right behind the worm's leading edge
      var revealRight = clamp((1 - wp) * 100, 0, 100);
      wormReveal.style.clipPath =
        "inset(0 " + revealRight.toFixed(2) + "% 0 0)";
    }

    /* 3. Subtle physical tilt/drift on collage cutouts */
    var vh = window.innerHeight || 800;
    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      var baseRot = el.getAttribute("data-rotate") || "0";
      var r = el.getBoundingClientRect();
      var offset = ((r.top + r.height * 0.5) - vh * 0.5) / vh;
      var ty = clamp(offset * speed * 60, -28, 28);
      el.style.transform =
        "translate3d(0," + ty.toFixed(1) + "px,0) rotate(" + baseRot + "deg)";
    }
  }

  var ticking = false;
  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        tick();
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  tick();
})();

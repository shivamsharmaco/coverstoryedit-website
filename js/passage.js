/* ==========================================================================
   COVER STORY EDIT - Passages into story pages
   The picture that was clicked fills the screen, its light is eclipsed, and the
   last frame is the story page's own first frame. The page change happens on that
   matching frame, so it can't be seen. Coming back plays the same thing in reverse.
   Everything is drawn from one number (0 = homepage, 1 = story page).
   ========================================================================== */
(function () {
  "use strict";

  // Where the light sits in each picture, as fractions of its width and height
  // (r is always a fraction of the width)
  var STORIES = {
    "dune-part-three": {
      frame: "stories/dune-part-three/images/frames/solar-eclipse-pure.jpg",
      size: [1945, 809],
      ring: { x: 0.5083, y: 0.4849, r: 0.1711 },
      hero: { x: 0.5004, y: 0.9947, r: 0.3002, horizon: 0.963 },
      cover: { x: 0.5217, y: 0.574, r: 0.05 }
    }
  };

  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var warmed = {};
  var now = null; // the passage on screen

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mixLog(a, b, t) { return a * Math.pow(b / a, t); }
  // Soft start and stop
  function ease(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function has(slug) { return !REDUCED && !!STORIES[slug]; }

  function warm(slug, url) {
    if (!has(slug) || warmed[slug]) return;
    warmed[slug] = new Image();
    warmed[slug].src = STORIES[slug].frame;
    if (warmed[slug].decode) warmed[slug].decode().catch(function () {});
    var link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url;
    document.head.appendChild(link);
  }

  function add(parent, cls, tag) {
    var el = document.createElement(tag || "div");
    el.className = cls;
    parent.appendChild(el);
    return el;
  }

  function picture(parent, cls, src, box) {
    var img = add(parent, cls, "img");
    img.alt = "";
    img.src = src;
    img.style.cssText = "left:" + box.x + "px;top:" + box.y + "px;width:" + box.w + "px;height:" + box.h + "px";
    return img;
  }

  // The whole picture's box on screen, including what object-fit crops away
  function fullBox(img) {
    var r = img.getBoundingClientRect();
    var cs = getComputedStyle(img);
    var pos = cs.objectPosition.split(" ").map(parseFloat);
    var nw = img.naturalWidth || r.width;
    var nh = img.naturalHeight || r.height;
    var k = (cs.objectFit === "contain" ? Math.min : Math.max)(r.width / nw, r.height / nh);
    return {
      x: r.left + (r.width - nw * k) * (pos[0] / 100), y: r.top + (r.height - nh * k) * (pos[1] / 100),
      w: nw * k, h: nh * k, crop: r
    };
  }

  // Same box as .prologue__eclipse on the story page
  function frameBox(story) {
    var vw = window.innerWidth;
    var w = Math.min(vw * 1.15, 1360) * 1.03;
    var probe = add(document.body, "passage__probe");
    var h = probe.offsetHeight;
    document.body.removeChild(probe);
    var W = document.documentElement.clientWidth;
    var fh = h * 1.03;
    var k = Math.max(w / story.size[0], fh / story.size[1]);
    return {
      x: (W - w) / 2, y: (h - fh) / 2, w: w, h: fh, stageH: h,
      ring: {
        x: W / 2 + (story.ring.x - 0.5) * story.size[0] * k,
        y: h / 2 + (story.ring.y - 0.5) * story.size[1] * k,
        r: story.ring.r * story.size[0] * k
      }
    };
  }

  /* source: { kind: "cover" | "shot" | "none", el } */
  function build(slug, source) {
    var story = STORIES[slug];
    var root = add(document.body, "passage");
    var W = root.clientWidth;
    var H = root.clientHeight;
    var end = frameBox(story);
    var P = { root: root, slug: slug, source: source, p: 0 };
    var scrim = add(root, "passage__scrim");
    var draw;

    function eclipse(parent) {
      var disc = add(parent, "passage__disc");
      var frame = add(parent, "passage__frame");
      frame.style.cssText = "left:" + end.x + "px;top:" + end.y + "px;width:" + end.w + "px;height:" + end.h + "px";
      picture(frame, "passage__eclipse", story.frame, { x: 0, y: 0, w: end.w, h: end.h });
      frame.style.transformOrigin = (end.ring.x - end.x) + "px " + (end.ring.y - end.y) + "px";
      return function (c, alpha, discAlpha, p) {
        var k = c.r / end.ring.r;
        // The picture's own top and bottom edges are only off screen at full size
        frame.style.setProperty("--edge", (7 * (1 - ease(0.8, 1, p))).toFixed(2) + "%");
        frame.style.opacity = (alpha * 0.9).toFixed(4);
        frame.style.transform = "translate(" + (c.x - end.ring.x).toFixed(2) + "px," + (c.y - end.ring.y).toFixed(2) + "px) scale(" + k.toFixed(5) + ")";
        disc.style.opacity = discAlpha.toFixed(4);
        disc.style.transform = "translate(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px) scale(" + (c.r / 100).toFixed(5) + ")";
      };
    }
    // Scales around the ring itself, so ring and disc always share a centre
    function origin(el, box, x, y) { el.style.transformOrigin = (x - box.x) + "px " + (y - box.y) + "px"; }

    if (source.kind === "cover") {
      var issue = source.el;
      var imgs = issue.querySelectorAll(".issue__move img");
      var box = fullBox(imgs[0]);
      var sun = { x: box.x + box.w * story.hero.x, y: box.y + box.h * story.hero.y, r: box.w * story.hero.r };
      // Grows just enough to fill the space the caption bar leaves
      var grow = Math.max(1.14, ((H - Math.min(box.y, 0)) / box.h) * 1.01);
      var drop = Math.max(0, H - sun.y - (box.y + box.h - sun.y) * grow);
      var next = issue.nextElementSibling;
      var covered = 0;
      if (next && next.classList.contains("issue__plate")) {
        var m = /inset\(([\d.]+)%/.exec(next.style.clipPath);
        if (m) covered = 100 - parseFloat(m[1]);
      }
      var group = add(root, "passage__group");
      var sky = picture(group, "passage__pic", imgs[0].currentSrc || imgs[0].src, box);
      var plate = issue.cloneNode(false);
      plate.classList.add("passage__plate");
      plate.style.clipPath = "";
      plate.style.setProperty("--band", getComputedStyle(issue).getPropertyValue("--band"));
      group.appendChild(plate);
      var art = add(plate, "issue__art");
      var mast = issue.querySelector(".issue__mast").cloneNode(true);
      art.appendChild(mast);
      var hole = add(group, "passage__sun");
      var moon = add(hole, "passage__moon");
      var amber = add(group, "passage__dusk passage__dusk--amber");
      var dusk = add(group, "passage__dusk");
      var night = add(group, "passage__night");
      var ringDraw = eclipse(group);
      var figures = null;
      var shadow = null;
      var lit = null;
      if (imgs[1]) {
        figures = add(group, "passage__figures");
        lit = picture(figures, "passage__pic", imgs[1].currentSrc || imgs[1].src, box);
        shadow = picture(figures, "passage__pic passage__pic--dark", imgs[1].currentSrc || imgs[1].src, box);
        figures.style.transformOrigin = sun.x + "px " + sun.y + "px";
      }
      var bandPlate = plate.cloneNode(false);
      group.appendChild(bandPlate);
      var band = issue.querySelector(".issue__band").cloneNode(true);
      band.style.transition = "none";
      bandPlate.appendChild(band);
      origin(sky, box, sun.x, sun.y);
      hole.style.cssText = "left:" + (sun.x - sun.r) + "px;top:" + (sun.y - sun.r) + "px;width:" + sun.r * 2 + "px;height:" + sun.r * 2 + "px";
      // The ground stays in front of the sun
      var ground = (box.y + box.h * story.hero.horizon - (sun.y - sun.r)) / (sun.r * 2);
      hole.style.clipPath = "inset(0 0 " + (clamp(1 - ground, 0, 1) * 100).toFixed(2) + "% 0)";

      draw = function (p) {
        var push = ease(0, 0.66, p);
        var s = mix(1, grow, push);
        var y = drop * push;
        var move = "translate3d(0," + y.toFixed(2) + "px,0) scale(" + s.toFixed(5) + ")";
        var bite = ease(0.05, 0.5, p);
        var rise = ease(0.46, 1, p);
        group.style.clipPath = covered ? "inset(0 0 " + (covered * (1 - ease(0, 0.24, p))).toFixed(2) + "% 0)" : "";
        scrim.style.opacity = covered ? ease(0, 0.24, p).toFixed(4) : "1";
        art.style.opacity = (1 - ease(0, 0.24, p)).toFixed(4);
        band.style.transform = "translate3d(0," + (ease(0, 0.28, p) * 100).toFixed(2) + "%,0)";
        sky.style.transform = move;
        hole.style.transform = move;
        // The moon is only seen where it crosses the sun, coming in from the upper right
        moon.style.transform = "translate3d(" + ((1 - bite) * 86).toFixed(3) + "%," + ((1 - bite) * -60).toFixed(3) + "%,0)";
        amber.style.opacity = ease(0.04, 0.34, p).toFixed(4);
        dusk.style.opacity = ease(0.2, 0.5, p).toFixed(4);
        night.style.opacity = ease(0.34, 0.62, p).toFixed(4);
        var c = {
          x: mix(sun.x, end.ring.x, rise),
          y: mix(sun.y + y, end.ring.y, rise),
          r: mixLog(sun.r * s, end.ring.r, rise)
        };
        ringDraw(c, ease(0.38, 0.56, p), 0, p);
        hole.style.opacity = (1 - ease(0.44, 0.56, p)).toFixed(4);
        if (figures) {
          figures.style.transform = "translate3d(0," + (y + H * 0.16 * rise).toFixed(2) + "px,0) scale(" + (s + 0.1 * rise).toFixed(5) + ")";
          figures.style.opacity = (1 - ease(0.62, 0.86, p)).toFixed(4);
          shadow.style.opacity = ease(0.12, 0.46, p).toFixed(4);
          // Fully dark by now: without the lit copy underneath there is no bright rim
          lit.style.opacity = (1 - ease(0.44, 0.52, p)).toFixed(4);
        }
      };
    } else {
      var light = { x: end.ring.x, y: end.ring.y, r: end.ring.r * 0.4 };
      var shot = null;
      var tint = null;
      var from = null;
      var big = null;
      var lx = 0;
      var ly = 0;
      var lift = 1;
      if (source.kind === "shot") {
        from = fullBox(source.el);
        lx = story.cover.x;
        ly = story.cover.y;
        // Large enough to fill the screen once its light reaches the middle
        var bw = Math.max(end.ring.x / lx, (W - end.ring.x) / (1 - lx),
          (end.ring.y / ly) * (from.w / from.h), ((H - end.ring.y) / (1 - ly)) * (from.w / from.h)) * 1.02;
        big = { w: bw, h: bw * from.h / from.w };
        big.x = end.ring.x - big.w * lx;
        big.y = end.ring.y - big.h * ly;
        shot = add(root, "passage__shot");
        shot.style.cssText = "left:" + big.x + "px;top:" + big.y + "px;width:" + big.w + "px;height:" + big.h + "px";
        origin(shot, big, end.ring.x, end.ring.y);
        var src = source.el.currentSrc || source.el.src;
        var all = { x: 0, y: 0, w: big.w, h: big.h };
        picture(shot, "passage__pic", src, all);
        tint = picture(shot, "passage__pic", src, all);
        tint.style.filter = getComputedStyle(source.el).filter;
        lift = source.lift === undefined ? 1 : source.lift;
        source.el.style.visibility = "hidden";
      }
      var smallRing = eclipse(root);

      draw = function (p) {
        scrim.style.opacity = ease(0, 0.36, p).toFixed(4);
        var c = light;
        if (shot) {
          var go = ease(0, 0.6, p);
          var k = mixLog(from.w / big.w, 1, go);
          var x = mix(from.x + from.w * lx, end.ring.x, go);
          var y = mix(from.y + from.h * ly, end.ring.y, go);
          shot.style.transform = "translate3d(" + (x - end.ring.x).toFixed(2) + "px," + (y - end.ring.y).toFixed(2) + "px,0) scale(" + k.toFixed(5) + ")";
          // The crop opens until the whole picture shows
          var open = 1 - ease(0, 0.4, p);
          var f = big.w / from.w;
          var r = from.crop;
          shot.style.clipPath = "inset(" + [
            Math.max(0, r.top - from.y), Math.max(0, from.x + from.w - r.right),
            Math.max(0, from.y + from.h - r.bottom), Math.max(0, r.left - from.x)
          ].map(function (v) { return (v * f * open).toFixed(2) + "px"; }).join(" ") + ")";
          shot.style.opacity = (mix(lift, 1, ease(0, 0.12, p)) * (1 - ease(0.44, 0.72, p))).toFixed(4);
          tint.style.opacity = (1 - ease(0, 0.24, p)).toFixed(4);
          c = { x: x, y: y, r: big.w * story.cover.r * k };
        }
        var spread = ease(0.4, 1, p);
        smallRing(
          { x: mix(c.x, end.ring.x, spread), y: mix(c.y, end.ring.y, spread), r: mixLog(c.r, end.ring.r, spread) },
          ease(0.38, 0.62, p), ease(0.36, 0.56, p), p
        );
      };
    }

    // The story page's own shading, so the two frames match
    var veil = add(root, "passage__veil");
    veil.style.height = end.stageH + "px";
    P.draw = function (p) {
      P.p = p;
      veil.style.opacity = ease(0.6, 0.96, p).toFixed(4);
      draw(p);
    };
    root.addEventListener("wheel", function (e) { e.preventDefault(); }, { passive: false });
    root.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });
    return P;
  }

  function play(P, to, ms, done) {
    cancelAnimationFrame(P.raf);
    var start = null;
    var p0 = P.p;
    function step(t) {
      if (start === null) start = t;
      var n = clamp((t - start) / ms, 0, 1);
      P.draw(mix(p0, to, n));
      if (n < 1) P.raf = requestAnimationFrame(step);
      else if (done) done();
    }
    P.raf = requestAnimationFrame(step);
  }

  function clear() {
    if (!now) return;
    cancelAnimationFrame(now.raf);
    if (now.source.el) now.source.el.style.visibility = "";
    now.root.remove();
    now = null;
    document.documentElement.classList.remove("is-passing");
  }

  function go(slug, url, source, record) {
    if (now) return;
    warm(slug, url);
    now = build(slug, source);
    now.draw(0);
    document.documentElement.classList.add("is-passing");
    play(now, 1, source.kind === "cover" ? 2300 : 2000, function () {
      try {
        sessionStorage.setItem("cse-from", JSON.stringify(record));
        sessionStorage.setItem("cse-arrive", slug);
      } catch (e) {}
      window.location.href = url;
    });
  }

  function comeBack() {
    if (!now) return;
    var P = now;
    P.draw(1);
    // The navigation returns with the page, not after it
    setTimeout(function () { document.documentElement.classList.remove("is-passing"); }, 850);
    play(P, 0, P.source.kind === "cover" ? 1500 : 1300, function () {
      // The list preview isn't there any more, so its picture fades instead of landing
      if (P.source.fade) {
        P.root.classList.add("is-fading");
        setTimeout(clear, 260);
      } else clear();
    });
  }

  // Page was reloaded instead of being kept in memory: rebuild the last frame first
  function restore(slug, source) {
    now = build(slug, source);
    document.documentElement.classList.add("is-passing");
    comeBack();
  }

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    try { sessionStorage.removeItem("cse-back"); sessionStorage.removeItem("cse-from"); } catch (err) {}
    comeBack();
  });

  window.PASSAGE = {
    has: has, warm: warm, go: go, restore: restore,
    isOn: function () { return !!now; },
    seek: function (p) { if (now) { cancelAnimationFrame(now.raf); now.draw(p); } }
  };
})();

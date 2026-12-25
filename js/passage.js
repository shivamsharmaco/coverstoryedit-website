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
      // Same picture with its black made transparent, so it can lie over anything cheaply
      light: "stories/dune-part-three/images/eclipse-light.webp",
      size: [1945, 809],
      ring: { x: 0.5083, y: 0.4849, r: 0.1711 },
      hero: { x: 0.5004, y: 0.9947, r: 0.3002, horizon: 0.98 },
      cover: { x: 0.5109, y: 0.6991, r: 0.2261, horizon: 0.679 },
      // The two figures and the ground on the poster, cut out in black
      figures: "stories/dune-part-three/images/poster-front.webp"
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

  // Layers that can't be seen are left out of the drawing altogether
  function show(el, v) {
    el.style.opacity = v.toFixed(4);
    el.style.visibility = v < 0.002 ? "hidden" : "visible";
  }

  function has(slug) { return !REDUCED && !!STORIES[slug]; }

  function warm(slug, url) {
    if (!has(slug) || warmed[slug]) return;
    warmed[slug] = new Image();
    warmed[slug].src = STORIES[slug].frame;
    ["light", "figures"].forEach(function (k) {
      warmed[slug + k] = new Image();
      warmed[slug + k].src = STORIES[slug][k];
    });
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

  // The same shape in solid black, drawn once
  function silhouette(parent, img, box) {
    var c = add(parent, "passage__pic", "canvas");
    var k = Math.min(window.devicePixelRatio || 1, 2, (img.naturalWidth || box.w) / box.w);
    c.width = Math.round(box.w * k);
    c.height = Math.round(box.h * k);
    c.style.cssText = "left:" + box.x + "px;top:" + box.y + "px;width:" + box.w + "px;height:" + box.h + "px";
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, c.width, c.height);
    g.globalCompositeOperation = "source-in";
    g.fillRect(0, 0, c.width, c.height);
    return c;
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
      // The whole picture at the same scale, before the page crops its sides
      full: { x: (W - story.size[0] * k) / 2, y: (h - story.size[1] * k) / 2, w: story.size[0] * k, h: story.size[1] * k },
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

    // Small and moving, the eclipse is the uncropped picture; at full size it becomes the
    // story page's own crop, which on a phone is much narrower
    function eclipse(parent) {
      var disc = add(parent, "passage__disc");
      var wide = picture(parent, "passage__light", story.light, end.full);
      var last = picture(parent, "passage__eclipse passage__eclipse--last", story.frame, end);
      origin(wide, end.full, end.ring.x, end.ring.y);
      origin(last, end, end.ring.x, end.ring.y);
      return function (c, alpha, discAlpha, p) {
        var move = "translate3d(" + (c.x - end.ring.x).toFixed(2) + "px," + (c.y - end.ring.y).toFixed(2) + "px,0) scale(" + (c.r / end.ring.r).toFixed(5) + ")";
        wide.style.transform = last.style.transform = move;
        show(wide, alpha * 0.9 * (1 - ease(0.93, 1, p)));
        show(last, 0.9 * ease(0.84, 0.95, p));
        show(disc, discAlpha * (1 - ease(0.8, 0.95, p)));
        disc.style.transform = "translate3d(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px,0) scale(" + (c.r / 100).toFixed(5) + ")";
      };
    }
    // A sun with a moon to cross it, cut off where the ground starts
    function makeSun(parent, x, y, r, horizon) {
      var hole = add(parent, "passage__sun");
      hole.style.cssText = "left:" + (x - r) + "px;top:" + (y - r) + "px;width:" + r * 2 + "px;height:" + r * 2 + "px";
      hole.style.clipPath = "inset(0 0 " + (clamp(1 - (horizon - (y - r)) / (r * 2), 0, 1) * 100).toFixed(2) + "% 0)";
      return { hole: hole, moon: add(hole, "passage__moon") };
    }
    function cross(moon, bite) {
      // Only seen where it covers the sun, coming in from the upper right
      moon.style.transform = "translate3d(" + ((1 - bite) * 86).toFixed(3) + "%," + ((1 - bite) * -60).toFixed(3) + "%,0)";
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
      var star = makeSun(group, sun.x, sun.y, sun.r, box.y + box.h * story.hero.horizon);
      var hole = star.hole;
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
        shadow = silhouette(figures, imgs[1], box);
        figures.style.transformOrigin = sun.x + "px " + sun.y + "px";
      }
      var bandPlate = plate.cloneNode(false);
      group.appendChild(bandPlate);
      var band = issue.querySelector(".issue__band").cloneNode(true);
      band.style.transition = "none";
      bandPlate.appendChild(band);
      origin(sky, box, sun.x, sun.y);

      draw = function (p) {
        var push = ease(0, 0.46, p);
        var s = mix(1, grow, push);
        var y = drop * push;
        var move = "translate3d(0," + y.toFixed(2) + "px,0) scale(" + s.toFixed(5) + ")";
        var bite = ease(0.05, 0.5, p);
        var rise = ease(0.46, 1, p);
        // The view tilts up: figures and ground leave through the bottom, still solid
        var sink = ease(0.54, 0.96, p);
        group.style.clipPath = covered ? "inset(0 0 " + (covered * (1 - ease(0, 0.24, p))).toFixed(2) + "% 0)" : "";
        scrim.style.opacity = covered ? ease(0, 0.24, p).toFixed(4) : "1";
        show(art, 1 - ease(0, 0.24, p));
        band.style.transform = "translate3d(0," + (ease(0, 0.28, p) * 100).toFixed(2) + "%,0)";
        show(sky, p < 0.63 ? 1 : 0);
        sky.style.transform = move;
        hole.style.transform = move;
        cross(star.moon, bite);
        show(amber, p < 0.63 ? ease(0.04, 0.34, p) : 0);
        show(dusk, p < 0.63 ? ease(0.2, 0.5, p) : 0);
        show(night, ease(0.34, 0.62, p));
        var c = {
          x: mix(sun.x, end.ring.x, rise),
          y: mix(sun.y + y, end.ring.y, rise),
          r: mixLog(sun.r * s, end.ring.r, rise)
        };
        ringDraw(c, ease(0.38, 0.56, p), ease(0.4, 0.5, p), p);
        show(hole, 1 - ease(0.44, 0.56, p));
        if (figures) {
          figures.style.transform = "translate3d(0," + (y + H * 0.95 * sink).toFixed(2) + "px,0) scale(" + (s + 0.1 * rise).toFixed(5) + ")";
          show(figures, 1 - ease(0.84, 0.95, p));
          show(shadow, ease(0.1, 0.4, p));
          // Fully dark by now: without the lit copy underneath there is no bright rim
          show(lit, 1 - ease(0.37, 0.44, p));
        }
      };
    } else {
      var shot = null;
      var from, big, tint, spot, front, dim, red, dark;
      // Where the poster's sun comes to rest: low enough to keep the figures and sky in view
      var rest = { x: W / 2, y: H * 0.66 };
      if (source.kind === "shot") {
        var L = story.cover;
        from = fullBox(source.el);
        var tall = from.h / from.w;
        var bw = Math.max(rest.x / L.x, (W - rest.x) / (1 - L.x), rest.y / L.y / tall, (H - rest.y) / (1 - L.y) / tall) * 1.03;
        big = { w: bw, h: bw * tall };
        big.x = rest.x - big.w * L.x;
        big.y = rest.y - big.h * L.y;
        var all = { x: 0, y: 0, w: big.w, h: big.h };
        var src = source.el.currentSrc || source.el.src;
        var place = function (el) {
          el.style.cssText = "left:" + big.x + "px;top:" + big.y + "px;width:" + big.w + "px;height:" + big.h + "px";
          origin(el, big, rest.x, rest.y);
        };
        shot = add(root, "passage__shot");
        place(shot);
        picture(shot, "passage__pic", src, all);
        spot = makeSun(shot, big.w * L.x, big.h * L.y, big.w * L.r, big.h * L.horizon);
        dim = add(shot, "passage__dusk passage__dusk--amber");
        red = add(shot, "passage__dusk");
        dark = add(shot, "passage__night");
        tint = picture(shot, "passage__pic", src, all);
        tint.style.filter = getComputedStyle(source.el).filter;
        source.el.style.visibility = "hidden";
      }
      var smallRing = eclipse(root);
      if (shot) {
        front = add(root, "passage__shot");
        place(front);
        picture(front, "passage__pic", story.figures, { x: 0, y: 0, w: big.w, h: big.h });
      }

      draw = function (p) {
        show(scrim, ease(0, 0.34, p));
        var up = ease(0.56, 1, p);
        if (!shot) {
          smallRing({ x: end.ring.x, y: end.ring.y, r: mixLog(end.ring.r * 0.5, end.ring.r, ease(0.1, 1, p)) }, ease(0.2, 0.6, p), 0, p);
          return;
        }
        var go = ease(0, 0.52, p);
        var k = mixLog(from.w / big.w, 1, go);
        var x = mix(from.x + from.w * L.x, rest.x, go);
        var y = mix(from.y + from.h * L.y, rest.y, go);
        var at = "translate3d(" + (x - rest.x).toFixed(2) + "px," + (y - rest.y).toFixed(2) + "px,0) scale(";
        shot.style.transform = at + k.toFixed(5) + ")";
        // The crop opens until the whole picture shows
        var open = 1 - ease(0, 0.36, p);
        var f = big.w / from.w;
        var r = from.crop;
        shot.style.clipPath = open ? "inset(" + [
          Math.max(0, r.top - from.y), Math.max(0, from.x + from.w - r.right),
          Math.max(0, from.y + from.h - r.bottom), Math.max(0, r.left - from.x)
        ].map(function (v) { return (v * f * open).toFixed(2) + "px"; }).join(" ") + ")" : "";
        show(shot, mix(source.lift === undefined ? 1 : source.lift, 1, ease(0, 0.12, p)) * (1 - ease(0.66, 0.74, p)));
        show(tint, 1 - ease(0, 0.24, p));
        cross(spot.moon, ease(0.2, 0.58, p));
        show(dim, ease(0.2, 0.44, p) * 0.7);
        show(red, ease(0.32, 0.58, p));
        show(dark, ease(0.46, 0.66, p));
        front.style.transform = "translate3d(" + (x - rest.x).toFixed(2) + "px," + (y - rest.y + H * 0.8 * ease(0.62, 0.98, p)).toFixed(2) + "px,0) scale(" + (k + 0.1 * up).toFixed(5) + ")";
        show(front, ease(0.34, 0.5, p) * (1 - ease(0.86, 0.96, p)));
        smallRing(
          { x: mix(x, end.ring.x, up), y: mix(y, end.ring.y, up), r: mixLog(big.w * L.r * k, end.ring.r, up) },
          ease(0.48, 0.64, p), ease(0.52, 0.6, p), p
        );
      };
    }

    // The story page's own shading, so the two frames match
    var veil = add(root, "passage__veil");
    veil.style.height = end.stageH + "px";
    P.draw = function (p) {
      P.p = p;
      show(veil, ease(0.6, 0.96, p));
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
    play(now, 1, source.kind === "none" ? 1500 : 2300, function () {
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
    play(P, 0, P.source.kind === "none" ? 1000 : 1500, function () {
      // The list preview isn't there any more, so its picture fades instead of landing
      if (P.source.fade) {
        P.root.classList.add("is-fading");
        setTimeout(clear, 260);
      } else if (P.source.kind === "cover") {
        // The cover underneath has to be drawn before it is uncovered
        var imgs = [].slice.call(P.source.el.querySelectorAll(".issue__move img"));
        var ready = Promise.all(imgs.map(function (i) {
          i.decoding = "sync";
          return i.decode ? i.decode().catch(function () {}) : null;
        }));
        ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(clear); }); });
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

/*
 * Opening sequence
 *  Runs by itself from start to finish (no skip button, on purpose):
 *  1. the envelope settles in
 *  2. the seal lifts and the flap opens
 *  3. a flower rises out of the envelope and blooms (SVG)
 *  4. flowers bloom outward until they fill the screen (canvas)
 *  5. the flowers part from the centre: each one drifts outward, sinks
 *     slowly, turns a little and fades, and the room appears through them
 */
(function () {
  "use strict";

  const F = window.Flowers;
  const SVGNS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ───────────────── hero flower (SVG) ─────────────────
  function el(name, attrs, parent) {
    const n = document.createElementNS(SVGNS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function rosePetal(L, hw) {
    const f = (v) => v.toFixed(2);
    return (
      "M0 0 C" + f(-0.6 * hw) + " " + f(-0.14 * L) + " " + f(-1.0 * hw) + " " + f(-0.54 * L) + " " + f(-0.8 * hw) + " " + f(-0.83 * L) +
      " C" + f(-0.62 * hw) + " " + f(-0.99 * L) + " " + f(-0.16 * hw) + " " + f(-1.0 * L) + " 0 " + f(-0.93 * L) +
      " C" + f(0.16 * hw) + " " + f(-1.0 * L) + " " + f(0.62 * hw) + " " + f(-0.99 * L) + " " + f(0.8 * hw) + " " + f(-0.83 * L) +
      " C" + f(1.0 * hw) + " " + f(-0.54 * L) + " " + f(0.6 * hw) + " " + f(-0.14 * L) + " 0 0Z"
    );
  }

  function buildHeroFlower(svg) {
    const P = F.PALETTES;
    const defs = el("defs", {}, svg);
    const rings = [
      { n: 6, L: 60, hw: 30, pal: "ivory",   d: 0.00 },
      { n: 5, L: 50, hw: 27, pal: "petal",   d: 0.18 },
      { n: 5, L: 38, hw: 23, pal: "crimson", d: 0.36 },
      { n: 4, L: 25, hw: 17, pal: "wine",    d: 0.54 }
    ];
    rings.forEach(function (r, i) {
      const g = el("linearGradient", { id: "hp" + i, x1: "0", y1: "1", x2: "0", y2: "0" }, defs);
      el("stop", { offset: "0", "stop-color": P[r.pal][0] }, g);
      el("stop", { offset: ".5", "stop-color": P[r.pal][1] }, g);
      el("stop", { offset: "1", "stop-color": P[r.pal][2] }, g);
    });
    const lg = el("linearGradient", { id: "hleaf", x1: "0", y1: "1", x2: "0", y2: "0" }, defs);
    el("stop", { offset: "0", "stop-color": "#1B3026" }, lg);
    el("stop", { offset: "1", "stop-color": "#57785F" }, lg);
    const shadow = el("filter", { id: "hshadow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feDropShadow", { dx: "0", dy: "1.5", stdDeviation: "1.6", "flood-color": "#3A0A16", "flood-opacity": ".35" }, shadow);

    // stem
    el("path", {
      class: "hf-stem",
      d: "M100 400 C 104 330, 94 270, 101 220 S 99 150, 100 112",
      fill: "none", stroke: "#2F4A3B", "stroke-width": "3.4", "stroke-linecap": "round",
      pathLength: "1"
    }, svg);

    // leaves
    const leaves = [
      { x: 101, y: 214, a: -52, s: 1 },
      { x: 99, y: 176, a: 48, s: 0.85 },
      { x: 101, y: 252, a: 60, s: 0.7 }
    ];
    leaves.forEach(function (l, i) {
      const g = el("g", { transform: "translate(" + l.x + " " + l.y + ") rotate(" + l.a + ")" }, svg);
      const p = el("path", {
        class: "hf-leaf",
        d: "M0 0 C -11 -10, -10 -32, 0 -44 C 10 -32, 11 -10, 0 0Z",
        fill: "url(#hleaf)",
        style: "--d:" + (0.35 + i * 0.18) + "s; --s:" + l.s
      }, g);
      el("path", { d: "M0 -2 Q 1 -22 0 -40", stroke: "#8FAE91", "stroke-width": ".7", fill: "none", opacity: ".45", class: "hf-leaf-vein", style: "--d:" + (0.35 + i * 0.18) + "s; --s:" + l.s }, g);
      void p;
    });

    // head
    const head = el("g", { class: "hf-head", transform: "translate(100 108)" }, svg);
    const inner = el("g", { class: "hf-head-inner" }, head);
    rings.forEach(function (r, i) {
      for (let j = 0; j < r.n; j++) {
        const a = (j / r.n) * 360 + i * 23;
        const g = el("g", { transform: "rotate(" + a.toFixed(1) + ")" }, inner);
        el("path", {
          class: "hf-petal",
          d: rosePetal(r.L, r.hw),
          fill: "url(#hp" + i + ")",
          filter: "url(#hshadow)",
          style: "--d:" + (r.d + j * 0.03).toFixed(2) + "s"
        }, g);
      }
    });
    // spiral heart of the rose
    el("circle", { class: "hf-core", r: "9", fill: "#3E1A22" }, inner);
    el("path", {
      class: "hf-core",
      d: "M0 0 m-1 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a5.5 5.5 0 1 1 11 0 a7.5 7.5 0 1 1 -15 0",
      fill: "none", stroke: "#793F49", "stroke-width": "1.3", opacity: ".9"
    }, inner);
  }

  // ───────────────── flower flood (canvas) ─────────────────
  // two stacked canvases: finished flowers stay on `baked` and are never
  // redrawn; only blooming ones are painted each frame. The camera zoom is a
  // CSS transform on both, so the GPU does the scaling.
  // pre-rendered blooms, keyed by size + type + palette
  let blooms = {}, bloomRc = 0;
  // (hydrangeas open from their own drawing, but get an image too for the
  // moment the flowers scatter)
  const BLOOM_TYPES = ["peony", "rose", "lily", "blossom", "dahlia", "bud", "hydrangea"];

  function createFlood(canvas, baked) {
    const ctx = canvas.getContext("2d");
    const bctx = baked.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    let flowers = [], petals = [];
    let bakedIndex = 0, raf = 0, t0 = 0, running = false;
    let origin = { x: 0, y: 0 };
    let bx = 0, by = 0, bw = 0, bh = 0; // where the canvases sit, in page px
    let dirty = [];                     // rects painted on the active canvas last frame
    const Z0 = 0.55, zoomT = 2100, DRIFT = 0.024 / 1000;
    // the bouquet grows toward the viewer while the camera keeps a slow,
    // steady drift in. One smooth curve: it starts at rest, peaks early and
    // eases into the drift with no change of speed anywhere.
    const grow = (u) => 1 - Math.pow(1 - u, 3) * (1 + 3 * u);
    function zoomAt(now) {
      const t = Math.max(0, now);
      return Z0 + (1 - Z0) * grow(Math.min(1, t / zoomT)) + DRIFT * t;
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      // the flowers are soft and keep growing toward the viewer: a little
      // under the screen's full sharpness costs nothing to the eye and cuts
      // the drawing by a third to a half
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.25 : 1.5);
    }

    // While zoomed out the camera sees past the screen edges, so the
    // canvases reach as far as the kept flowers do, never to a hard edge.
    function place(list) {
      let x0 = 0, y0 = 0, x1 = W, y1 = H;
      list.forEach(function (f) {
        const m = f.size * 0.8;
        x0 = Math.min(x0, f.x - m); y0 = Math.min(y0, f.y - m);
        x1 = Math.max(x1, f.x + m); y1 = Math.max(y1, f.y + m);
      });
      bx = Math.floor(x0); by = Math.floor(y0);
      bw = Math.ceil(x1) - bx; bh = Math.ceil(y1) - by;
      [canvas, baked].forEach(function (c) {
        c.width = Math.round(bw * dpr);
        c.height = Math.round(bh * dpr);
        c.style.left = bx + "px";
        c.style.top = by + "px";
        c.style.width = bw + "px";
        c.style.height = bh + "px";
        c.style.transformOrigin = (origin.x - bx) + "px " + (origin.y - by) + "px";
        // how far it must fall to clear the screen completely, top edge too
        c.style.setProperty("--fall", Math.ceil(H - by + 60) + "px");
      });
    }

    function baseSize() { return Math.max(120, Math.min(300, Math.min(W, H) * 0.36)); }

    // Build the bloom images a few at a time while the envelope is still
    // opening, so nothing heavy happens once the flood starts.
    let prepTimer = 0;
    function prepare() {
      resize();
      const Rc = Math.round(Math.min(170, baseSize() * 0.55 * dpr));
      if (Rc !== bloomRc) { blooms = {}; bloomRc = Rc; }
      const pals = Object.keys(F.PALETTES);
      const todo = [];
      BLOOM_TYPES.forEach(function (t) { pals.forEach(function (p) { if (!blooms[t + ":" + p]) todo.push([t, p]); }); });
      const probe = document.createElement("canvas").getContext("2d");
      clearTimeout(prepTimer);
      (function step() {
        const t1 = performance.now();
        while (todo.length && performance.now() - t1 < 8) {
          const job = todo.shift();
          const img = F.bloomImage(job[0], job[1], Rc);
          probe.drawImage(img, 0, 0, 1, 1);   // makes the browser paint it now
          blooms[job[0] + ":" + job[1]] = img;
        }
        if (todo.length) prepTimer = setTimeout(step, 16);
      })();
    }

    // the flowers nearest the start keep their full petal-by-petal opening;
    // the rest, which fly past quickly, open from a pre-rendered image
    function paint(c, f, now) {
      const img = !f.full && f.type !== "hydrangea" && blooms[f.type + ":" + f.palette];
      if (img) F.drawBloom(c, f, now, img);
      else F.drawFlower(c, f, now);
    }

    function pick(r, table) {
      let x = r(), acc = 0;
      for (const k in table) { acc += table[k]; if (x <= acc) return k; }
      return Object.keys(table)[0];
    }

    function plan(origin) {
      const r = F.rand(20261225);
      const base = baseSize();
      const cell = base * 0.56;
      // everything the camera can see at its widest
      const ex0 = origin.x - origin.x / Z0, ex1 = origin.x + (W - origin.x) / Z0;
      const ey0 = origin.y - origin.y / Z0, ey1 = origin.y + (H - origin.y) / Z0;
      const EW = ex1 - ex0, EH = ey1 - ey0;
      const cols = Math.ceil(EW / cell) + 1;
      const rows = Math.ceil(EH / cell) + 1;
      const maxD = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y));
      const types = { peony: 0.3, rose: 0.2, hydrangea: 0.16, lily: 0.14, blossom: 0.14, dahlia: 0.06 };
      const pals = { crimson: 0.2, wine: 0.16, ivory: 0.24, champagne: 0.08, blush: 0.16, petal: 0.16 };
      const SPREAD = 820;
      const list = [];

      function add(x, y, size, delay, typeTable) {
        const d = Math.hypot(x - origin.x, y - origin.y) / maxD;
        const nl = 1 + Math.floor(r() * 3);
        const leaves = [];
        for (let i = 0; i < nl; i++) leaves.push({ a: r() * Math.PI * 2, s: 0.75 + r() * 0.4 });
        list.push({
          x: x, y: y, size: size,
          rot: r() * Math.PI * 2,
          seed: r(),
          type: pick(r, typeTable || types),
          palette: pick(r, pals),
          start: d * SPREAD + r() * 180 + (delay || 0),
          dur: 660 + r() * 240,
          leaves: leaves
        });
      }

      // base layer — a jittered grid guarantees full coverage
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const x = ex0 + (cx + (cy % 2 ? 0.5 : 0) + (r() - 0.5) * 0.5) * cell;
          const y = ey0 + (cy + (r() - 0.5) * 0.5) * cell;
          add(x, y, base * (0.85 + r() * 0.45), 0);
        }
      }
      // depth layer — fewer, larger blooms that arrive a beat later
      const big = Math.round((EW * EH) / (base * base) * 0.5) + 3;
      for (let i = 0; i < big; i++) add(ex0 + r() * EW, ey0 + r() * EH, base * (1.15 + r() * 0.35), 200, { peony: 0.55, rose: 0.25, hydrangea: 0.2 });
      // a few delicate blossoms on top
      const small = Math.round((EW * EH) / (base * base) * 0.9) + 4;
      for (let i = 0; i < small; i++) add(ex0 + r() * EW, ey0 + r() * EH, base * (0.38 + r() * 0.2), 380, { blossom: 0.7, bud: 0.3 });

      // keep only flowers the camera will actually show: once a flower is
      // off-screen as it opens, the zoom only carries it further out
      const kept = list.filter(function (f) {
        const z = zoomAt(f.start + f.dur * 0.3), m = f.size * 0.55;
        const sx = origin.x + (f.x - origin.x) * z, sy = origin.y + (f.y - origin.y) * z;
        return sx > -m && sx < W + m && sy > -m && sy < H + m;
      });
      list.length = 0;
      Array.prototype.push.apply(list, kept);
      list.sort(function (a, b) { return a.start - b.start; });
      for (let i = 0; i < Math.min(10, list.length); i++) list[i].full = true;

      // loose petals drifting outward from the centre
      const pr = F.rand(7);
      const np = W < 700 ? 26 : 44;
      const shapes = ["rose", "blossom"];
      const pk = Object.keys(pals);
      for (let i = 0; i < np; i++) {
        const a = pr() * Math.PI * 2;
        const sp = 0.05 + pr() * 0.12;
        petals.push({
          x: origin.x + (pr() - 0.5) * 60,
          y: origin.y + (pr() - 0.5) * 60,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.02,
          rot: pr() * 6.28,
          vr: (pr() - 0.5) * 0.004,
          size: 12 + pr() * 22,
          start: pr() * 1500,
          sprite: F.sprite(shapes[i % 2], pk[Math.floor(pr() * pk.length)])
        });
      }
      return list;
    }

    function frame(ts) {
      if (!running) return;
      const now = ts - t0;

      // bake finished flowers into the static layer (keeps frames cheap)
      bctx.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
      while (bakedIndex < flowers.length && now >= flowers[bakedIndex].start + flowers[bakedIndex].dur) {
        const f = flowers[bakedIndex];
        paint(bctx, f, f.start + f.dur + 1);
        bakedIndex++;
      }

      const zt = "scale(" + zoomAt(now).toFixed(5) + ")";
      canvas.style.transform = zt;
      baked.style.transform = zt;
      ctx.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
      // clear only what was painted last frame, not the whole (large) canvas
      for (let i = 0; i < dirty.length; i += 4) ctx.clearRect(dirty[i], dirty[i + 1], dirty[i + 2], dirty[i + 3]);
      dirty.length = 0;
      for (let i = bakedIndex; i < flowers.length; i++) {
        const f = flowers[i];
        if (f.start > now) break;
        paint(ctx, f, now);
        const m = f.size * 0.9 + 4;
        dirty.push(f.x - m, f.y - m, m * 2, m * 2);
      }

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const age = now - p.start;
        if (age < 0) continue;
        const x = p.x + p.vx * age + Math.sin(age / 600 + i) * 8;
        const y = p.y + p.vy * age + age * age * 0.000012;
        const m = p.size + 4;
        dirty.push(x - m, y - m, m * 2, m * 2);
        ctx.save();
        ctx.globalAlpha = Math.min(1, age / 400) * 0.9;
        ctx.translate(x, y);
        ctx.rotate(p.rot + p.vr * age);
        F.drawPetal(ctx, p.sprite, p.size, p.size * 0.42);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }

    // ── the farewell: the field comes apart from the centre ──
    // The biggest flowers on screen become loose blooms of their own: each
    // drifts gently away from the middle, sinks with a little sway, turns,
    // shrinks a touch and fades, the ones near the centre first. Behind
    // them the rest of the field softly fades into the room. Each bloom is
    // drawn once, while the field is holding still; after that only
    // position and opacity change, which the GPU does, so it stays smooth
    // even on a slow phone.
    let parting = null;
    function prepareScatter(host) {
      if (parting) return;
      const now0 = performance.now() - t0;
      const z = zoomAt(now0);
      const maxD = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y)) || 1;
      const r = F.rand(1231);
      const sd = Math.min(dpr, 1.25);
      const layer = document.createElement("div");
      layer.className = "bloom-parting";
      const items = [];
      // only what is actually on screen (the canvases reach past it), and of
      // that only the largest blooms, kept in their drawing order
      const onScreen = flowers.filter(function (f) {
        if (f.start > now0) return false;
        const m = f.size * 0.5;
        const sx = origin.x + (f.x - origin.x) * z, sy = origin.y + (f.y - origin.y) * z;
        return sx > -m && sx < W + m && sy > -m && sy < H + m;
      });
      // The blooms that come loose are the ones lying on the surface: going
      // from the top of the pile down, a flower may come loose only if every
      // flower drawn over it does too. So the layering never changes and
      // nothing jumps when the field turns into loose blooms.
      const shown = new Set(onScreen);
      const drawn = flowers.filter(function (f) { return f.start <= now0; });
      const chosen = new Set();
      let budget = (W < 700 ? 3.5 : 12) * 1e6, count = W < 700 ? 32 : 70;
      const blocked = new Set();
      for (let i = drawn.length - 1; i >= 0; i--) {
        const f = drawn[i];
        const px = Math.pow(f.size * 1.9 * sd, 2);
        const ok = shown.has(f) && !blocked.has(f) && count > 0 && px <= budget;
        if (ok) { chosen.add(f); budget -= px; count--; continue; }
        // this one stays: everything beneath it that it covers stays too
        for (let j = i - 1; j >= 0; j--) {
          const g = drawn[j];
          if (Math.hypot(g.x - f.x, g.y - f.y) < (f.size + g.size) * 0.38) blocked.add(g);
        }
      }
      const done = (f) => f.start + f.dur + 1;
      // The field behind them is drawn again without them, so no flower is
      // ever seen twice (one copy drifting off, another fading in place).
      const rest = document.createElement("canvas");
      rest.width = baked.width; rest.height = baked.height;
      rest.className = "bloom-rest";
      ["left", "top", "width", "height", "transformOrigin"].forEach(function (k) { rest.style[k] = baked.style[k]; });
      const rg = rest.getContext("2d");
      rg.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
      flowers.forEach(function (f) { if (f.start <= now0 && !chosen.has(f)) paint(rg, f, done(f)); });
      rest.style.visibility = "hidden";
      baked.parentNode.insertBefore(rest, baked.nextSibling);
      // how high in the pile each loose bloom lies: 0 at the bottom, 1 on top
      const loose = onScreen.filter(function (f) { return chosen.has(f); });
      const rankOf = new Map(loose.map(function (f, k) { return [f, loose.length > 1 ? k / (loose.length - 1) : 1]; }));
      onScreen.forEach(function (f) {
        if (!chosen.has(f)) return;
        const rank = rankOf.get(f);
        // drawn exactly as in the field (shadow, leaves, turn), on its own layer
        const w = f.size * 1.9;
        const c = document.createElement("canvas");
        c.width = c.height = Math.max(2, Math.round(w * sd));
        const g = c.getContext("2d");
        g.setTransform(sd, 0, 0, sd, 0, 0);
        paint(g, Object.assign({}, f, { x: w / 2, y: w / 2 }), done(f));
        c.style.width = c.style.height = w.toFixed(1) + "px";
        c.style.left = (f.x - w / 2).toFixed(1) + "px";
        c.style.top = (f.y - w / 2).toFixed(1) + "px";
        layer.appendChild(c);
        const dx = f.x - origin.x, dy = f.y - origin.y, d = Math.hypot(dx, dy) || 1;
        // The pile comes apart layer by layer: the blooms on top let go
        // first and, being nearest, fall further and grow a little as they
        // pass the camera; those beneath follow, drift less and recede.
        items.push({
          el: c, rot: 0,
          delay: (1 - rank) * 620 + Math.min(1, d / maxD) * 260 + r() * 140,
          life: 1300 + rank * 250 + r() * 400,
          // outward, a little more sideways than up or down
          ox: (dx / d) * (22 + rank * 46 + r() * 30), oy: (dy / d) * (12 + rank * 24 + r() * 16),
          fall: 50 + rank * 130 + r() * 70, spin: (r() - 0.5) * (0.5 + rank * 0.7), sway: 3 + rank * 6 + r() * 4, ph: r() * 6.28,
          grow: (rank - 0.55) * 0.22
        });
      });
      layer.style.visibility = "hidden";
      host.appendChild(layer);
      parting = { layer: layer, items: items, rest: rest };
    }
    function scatter(host) {
      running = false;
      cancelAnimationFrame(raf);
      prepareScatter(host);
      const layer = parting.layer;
      // the blooms take the field's place, at the camera's last zoom
      layer.style.transformOrigin = origin.x + "px " + origin.y + "px";
      layer.style.transform = "scale(" + zoomAt(performance.now() - t0).toFixed(5) + ")";
      layer.style.visibility = "";
      // the rest of the field fades softly behind them; the active canvas
      // now only holds the loose petals, which fade too
      const rest = parting.rest;
      rest.style.transform = layer.style.transform;
      rest.style.visibility = "";
      baked.style.visibility = "hidden";
      rest.classList.add("is-parting");
      // the field behind opens outward a little as it fades, with the blooms
      const zs = parseFloat(layer.style.transform.slice(6)) || 1;
      requestAnimationFrame(function () { rest.style.transform = "scale(" + (zs * 1.06).toFixed(5) + ")"; });
      canvas.classList.add("is-parting");
      let end = 0;
      parting.items.forEach(function (it) {
        const frames = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 8, e = u * u * (3 - 2 * u);
          const x = it.ox * e + Math.sin(it.ph + u * 3.2) * it.sway * u;
          const y = it.oy * e + it.fall * u * u;
          frames.push({
            transform: "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + (it.rot + it.spin * e).toFixed(3) + "rad) scale(" + (1 + (it.grow - 0.08) * e).toFixed(3) + ")",
            opacity: Math.max(0, 1 - Math.pow(u, 1.35) * (1.6 - 0.6 * u)).toFixed(3)
          });
        }
        it.el.animate(frames, { duration: it.life, delay: it.delay, fill: "both", easing: "linear" });
        end = Math.max(end, it.delay + it.life);
      });
      return end + 60;
    }

    return {
      prepare: prepare,
      prepareScatter: prepareScatter,
      scatter: scatter,
      start: function (o) {
        resize();
        F.warm();
        origin = o;
        flowers = plan(o);
        place(flowers);
        bakedIndex = 0;
        dirty.length = 0;
        running = true;
        t0 = performance.now();
        raf = requestAnimationFrame(frame);
        return flowers.reduce(function (m, f) { return Math.max(m, f.start + f.dur * 0.8); }, 0);
      },
      stop: function () {
        running = false;
        cancelAnimationFrame(raf);
        clearTimeout(prepTimer);
      },
      // the opening is over: give all of its drawing memory back
      release: function () {
        blooms = {}; bloomRc = 0;
        if (parting) { parting.layer.remove(); parting.rest.remove(); parting = null; }
        canvas.width = canvas.height = baked.width = baked.height = 0;
      }
    };
  }

  // ───────────────── orchestration ─────────────────
  function Opening(opts) {
    const root = document.getElementById("opening");
    const canvas = document.getElementById("bloomCanvas");
    const bakedCanvas = document.getElementById("bloomBaked");
    const hero = document.getElementById("heroFlower");
    let flood = null;
    let run = 0;               // id of the sequence currently allowed to act
    let finished = false;
    let doneTimer = 0;

    buildHeroFlower(hero);

    function finish() {
      if (finished) return;
      finished = true;
      run++;                   // any pending step of the sequence stops here
      // the field comes apart from the centre and fades into the room
      const dur = flood && !reduceMotion ? flood.scatter(canvas.parentNode) : 450;
      root.style.setProperty("--leave", dur + "ms");
      root.classList.add("is-leaving");
      opts.onReveal && opts.onReveal();
      clearTimeout(doneTimer);
      doneTimer = setTimeout(function () {
        if (flood) { flood.stop(); flood.release(); }
        root.classList.add("is-gone");
        opts.onDone && opts.onDone();
      }, dur);
    }

    async function play() {
      const id = ++run;
      const alive = () => id === run && !finished;
      root.classList.add("is-started");
      opts.onStart && opts.onStart();

      if (reduceMotion) {
        root.classList.add("is-open", "is-rising", "is-bloom");
        await wait(1100);
        if (alive()) finish();
        return;
      }

      // prepare every flower image now, while the envelope is still settling
      flood = createFlood(canvas, bakedCanvas);
      setTimeout(function () { if (alive()) { F.warm(); flood.prepare(); } }, 60);
      // let the envelope settle in (and the lettering font arrive)
      await Promise.race([
        Promise.all([wait(900), document.fonts ? document.fonts.ready : null]),
        wait(1200)
      ]);
      if (!alive()) return;
      root.classList.add("is-sealbreak");
      await wait(300);
      if (!alive()) return;
      root.classList.add("is-open");          // flap swings open
      await wait(620);
      if (!alive()) return;
      root.classList.add("is-rising");        // the flower rises out
      await wait(520);
      if (!alive()) return;
      root.classList.add("is-bloom");         // petals unfurl
      await wait(640);
      if (!alive()) return;

      // flood: bloom outward from the flower's head
      const head = hero.querySelector(".hf-head").getBoundingClientRect();
      const origin = { x: head.left + head.width / 2, y: head.top + head.height / 2 };
      root.classList.add("is-flooding");
      const total = flood.start(origin);
      setTimeout(function () { if (alive()) root.classList.add("is-deep"); }, total * 0.4);
      // hold the full field of flowers for a breath while the camera drifts;
      // meanwhile each bloom is readied for the farewell
      await wait(total);
      if (!alive()) return;
      flood.prepareScatter(canvas.parentNode);
      await wait(220);
      if (alive()) finish();
    }

    // start on its own once the page has painted
    requestAnimationFrame(function () { requestAnimationFrame(play); });
  }

  window.Opening = Opening;
})();

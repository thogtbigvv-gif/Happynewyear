/*
 * Opening sequence
 *  1. ivory page, envelope waiting
 *  2. tap → seal lifts, flap opens
 *  3. a rose rises out of the envelope and blooms (SVG)
 *  4. flowers bloom outward until they fill the screen (canvas)
 *  5. the flowers drift away and reveal the Christmas room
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
    el("circle", { class: "hf-core", r: "9", fill: "#4A1322" }, inner);
    el("path", {
      class: "hf-core",
      d: "M0 0 m-1 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a5.5 5.5 0 1 1 11 0 a7.5 7.5 0 1 1 -15 0",
      fill: "none", stroke: "#8F2638", "stroke-width": "1.3", opacity: ".9"
    }, inner);
  }

  // ───────────────── flower flood (canvas) ─────────────────
  function createFlood(canvas) {
    const ctx = canvas.getContext("2d");
    const baked = document.createElement("canvas");
    const bctx = baked.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    let flowers = [], petals = [];
    let bakedIndex = 0, raf = 0, t0 = 0, running = false;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
      [canvas, baked].forEach(function (c) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      });
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
    }

    function pick(r, table) {
      let x = r(), acc = 0;
      for (const k in table) { acc += table[k]; if (x <= acc) return k; }
      return Object.keys(table)[0];
    }

    function plan(origin) {
      const r = F.rand(20261225);
      const base = Math.max(120, Math.min(300, Math.min(W, H) * 0.36));
      const cell = base * 0.56;
      const cols = Math.ceil(W / cell) + 1;
      const rows = Math.ceil(H / cell) + 1;
      const maxD = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y));
      const types = { rose: 0.46, blossom: 0.3, dahlia: 0.24 };
      const pals = { crimson: 0.22, wine: 0.16, ivory: 0.22, champagne: 0.14, blush: 0.12, petal: 0.14 };
      const SPREAD = 1700;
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
          start: d * SPREAD + r() * 320 + (delay || 0),
          dur: 1150 + r() * 450,
          leaves: leaves
        });
      }

      // base layer — a jittered grid guarantees full coverage
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const x = (cx + (cy % 2 ? 0.5 : 0) + (r() - 0.5) * 0.5) * cell;
          const y = (cy + (r() - 0.5) * 0.5) * cell;
          add(x, y, base * (0.85 + r() * 0.45), 0);
        }
      }
      // depth layer — fewer, larger blooms that arrive a beat later
      const big = Math.round((W * H) / (base * base) * 0.5) + 3;
      for (let i = 0; i < big; i++) add(r() * W, r() * H, base * (1.15 + r() * 0.35), 380);
      // a few delicate blossoms on top
      const small = Math.round((W * H) / (base * base) * 0.9) + 4;
      for (let i = 0; i < small; i++) add(r() * W, r() * H, base * (0.38 + r() * 0.2), 700, { blossom: 0.7, bud: 0.3 });

      list.sort(function (a, b) { return a.start - b.start; });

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
          start: pr() * 2600,
          sprite: F.sprite(shapes[i % 2], pk[Math.floor(pr() * pk.length)])
        });
      }
      return list;
    }

    function frame(ts) {
      if (!running) return;
      const now = ts - t0;

      // bake finished flowers into the static layer (keeps frames cheap)
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      while (bakedIndex < flowers.length && now >= flowers[bakedIndex].start + flowers[bakedIndex].dur) {
        const f = flowers[bakedIndex];
        F.drawFlower(bctx, f, f.start + f.dur + 1);
        bakedIndex++;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(baked, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = bakedIndex; i < flowers.length; i++) {
        const f = flowers[i];
        if (f.start > now) break;
        F.drawFlower(ctx, f, now);
      }

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const age = now - p.start;
        if (age < 0) continue;
        const x = p.x + p.vx * age + Math.sin(age / 600 + i) * 8;
        const y = p.y + p.vy * age + age * age * 0.000012;
        ctx.save();
        ctx.globalAlpha = Math.min(1, age / 400) * 0.9;
        ctx.translate(x, y);
        ctx.rotate(p.rot + p.vr * age);
        F.drawPetal(ctx, p.sprite, p.size, p.size * 0.42);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }

    return {
      start: function (origin) {
        resize();
        F.warm();
        flowers = plan(origin);
        bakedIndex = 0;
        running = true;
        t0 = performance.now();
        raf = requestAnimationFrame(frame);
        const last = flowers.reduce(function (m, f) { return Math.max(m, f.start + f.dur * 0.8); }, 0);
        return last;
      },
      stop: function () {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
  }

  // ───────────────── orchestration ─────────────────
  function Opening(opts) {
    const root = document.getElementById("opening");
    const env = document.getElementById("openingEnvelope");
    const canvas = document.getElementById("bloomCanvas");
    const skip = document.getElementById("skipOpening");
    const hero = document.getElementById("heroFlower");
    const content = window.GIFT_CONTENT || {};
    let flood = null;
    let started = false, finished = false;

    if (content.opening) {
      document.getElementById("openingLine").textContent = content.opening.line;
      document.getElementById("openingHint").textContent = content.opening.hint;
      document.getElementById("openingAddress").textContent = content.opening.addressedTo;
    }
    buildHeroFlower(hero);

    function finish() {
      if (finished) return;
      finished = true;
      root.classList.add("is-leaving");
      opts.onReveal && opts.onReveal();
      setTimeout(function () {
        if (flood) flood.stop();
        root.classList.add("is-gone");
        opts.onDone && opts.onDone();
      }, reduceMotion ? 700 : 2400);
    }

    async function play() {
      if (started) return;
      started = true;
      env.disabled = true;
      root.classList.add("is-started");
      opts.onStart && opts.onStart();

      if (reduceMotion) {
        root.classList.add("is-open", "is-rising", "is-bloom");
        await wait(1600);
        return finish();
      }

      root.classList.add("is-sealbreak");
      await wait(380);
      root.classList.add("is-open");          // flap swings open
      await wait(850);
      root.classList.add("is-rising");        // rose rises out
      await wait(1150);
      root.classList.add("is-bloom");         // petals unfurl
      await wait(1900);
      if (finished) return;

      // flood: bloom outward from the rose's head
      const head = hero.querySelector(".hf-head").getBoundingClientRect();
      const origin = { x: head.left + head.width / 2, y: head.top + head.height / 2 };
      flood = createFlood(canvas);
      root.classList.add("is-flooding");
      const total = flood.start(origin);
      setTimeout(function () { root.classList.add("is-deep"); }, total * 0.45);
      await wait(total + 250);
      finish();
    }

    env.addEventListener("click", play);
    skip.addEventListener("click", function () {
      started = true;
      finish();
    });

    return {
      reset: function () {
        // replay from the footer link
        if (flood) flood.stop();
        flood = null;
        started = false;
        finished = false;
        env.disabled = false;
        root.className = "opening";
        const c = canvas.getContext("2d");
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, canvas.width, canvas.height);
        // restart CSS animations on the hero flower
        hero.innerHTML = "";
        buildHeroFlower(hero);
        setTimeout(function () { env.focus({ preventScroll: true }); }, 50);
      }
    };
  }

  window.Opening = Opening;
})();

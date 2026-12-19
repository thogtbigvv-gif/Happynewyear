/*
 * Flower engine — draws layered, blooming flowers on a canvas.
 * Petals are pre-rendered once into small sprites (with gradient and
 * soft shadow) and then stamped with transforms, which keeps the
 * full-screen bloom smooth on phones.
 */
(function () {
  "use strict";

  const TAU = Math.PI * 2;

  const PALETTES = {
    crimson:   ["#3E1A22", "#67313B", "#955862"],
    wine:      ["#2E1219", "#51252F", "#7D4450"],
    blush:     ["#7A534B", "#A77B70", "#D3AFA3"],
    petal:     ["#A6837A", "#D2B4A8", "#F1E2D8"],
    ivory:     ["#B49C88", "#E9D8C8", "#FBF3EA"],
    champagne: ["#93795A", "#D6B98D", "#EEDDC2"]
  };
  const LEAF = ["#1E2620", "#344137", "#5E6E5F"];

  // ── petal outlines, drawn pointing up, base at (cx, h) ──
  function petalPath(ctx, shape, w, h) {
    const cx = w / 2;
    ctx.beginPath();
    ctx.moveTo(cx, h);
    if (shape === "rose") {
      ctx.bezierCurveTo(cx - 0.30 * w, h * 0.86, cx - 0.50 * w, h * 0.46, cx - 0.40 * w, h * 0.17);
      ctx.bezierCurveTo(cx - 0.31 * w, h * 0.01, cx - 0.08 * w, h * 0.0, cx, h * 0.07);
      ctx.bezierCurveTo(cx + 0.08 * w, h * 0.0, cx + 0.31 * w, h * 0.01, cx + 0.40 * w, h * 0.17);
      ctx.bezierCurveTo(cx + 0.50 * w, h * 0.46, cx + 0.30 * w, h * 0.86, cx, h);
    } else if (shape === "blossom") {
      ctx.bezierCurveTo(cx - 0.34 * w, h * 0.80, cx - 0.50 * w, h * 0.40, cx - 0.34 * w, h * 0.12);
      ctx.bezierCurveTo(cx - 0.22 * w, h * -0.02, cx - 0.06 * w, h * 0.02, cx, h * 0.14);
      ctx.bezierCurveTo(cx + 0.06 * w, h * 0.02, cx + 0.22 * w, h * -0.02, cx + 0.34 * w, h * 0.12);
      ctx.bezierCurveTo(cx + 0.50 * w, h * 0.40, cx + 0.34 * w, h * 0.80, cx, h);
    } else if (shape === "leaf") {
      ctx.bezierCurveTo(cx - 0.55 * w, h * 0.70, cx - 0.40 * w, h * 0.22, cx, 0);
      ctx.bezierCurveTo(cx + 0.40 * w, h * 0.22, cx + 0.55 * w, h * 0.70, cx, h);
    } else { // pointed
      ctx.bezierCurveTo(cx - 0.48 * w, h * 0.72, cx - 0.36 * w, h * 0.20, cx, 0);
      ctx.bezierCurveTo(cx + 0.36 * w, h * 0.20, cx + 0.48 * w, h * 0.72, cx, h);
    }
    ctx.closePath();
  }

  function makeSprite(shape, colors) {
    const W = shape === "leaf" ? 70 : 150;
    const H = 200;
    const pad = 14;
    const c = document.createElement("canvas");
    c.width = W + pad * 2;
    c.height = H + pad * 2;
    const g = c.getContext("2d");
    g.translate(pad, pad);

    // soft shadow beneath the petal
    g.save();
    g.shadowColor = "rgba(40, 6, 16, 0.32)";
    g.shadowBlur = 12;
    g.shadowOffsetY = 4;
    petalPath(g, shape, W, H);
    g.fillStyle = colors[1];
    g.fill();
    g.restore();

    // body gradient: dark base → light tip
    const lg = g.createLinearGradient(0, H, 0, 0);
    lg.addColorStop(0, colors[0]);
    lg.addColorStop(0.45, colors[1]);
    lg.addColorStop(1, colors[2]);
    petalPath(g, shape, W, H);
    g.fillStyle = lg;
    g.fill();

    // side shading — gives a cupped, curved feel
    g.save();
    petalPath(g, shape, W, H);
    g.clip();
    const sg = g.createLinearGradient(0, 0, W, 0);
    sg.addColorStop(0, "rgba(30,0,10,0.18)");
    sg.addColorStop(0.35, "rgba(255,255,255,0.0)");
    sg.addColorStop(0.62, "rgba(255,255,255,0.10)");
    sg.addColorStop(1, "rgba(30,0,10,0.22)");
    g.fillStyle = sg;
    g.fillRect(0, 0, W, H);

    // veins
    g.strokeStyle = shape === "leaf" ? "rgba(200,230,200,0.22)" : "rgba(60,10,20,0.10)";
    g.lineWidth = shape === "leaf" ? 1.6 : 1;
    g.beginPath();
    g.moveTo(W / 2, H);
    g.quadraticCurveTo(W / 2 + 2, H * 0.5, W / 2, H * 0.12);
    if (shape !== "leaf") {
      g.moveTo(W / 2, H * 0.9); g.quadraticCurveTo(W * 0.32, H * 0.5, W * 0.26, H * 0.22);
      g.moveTo(W / 2, H * 0.9); g.quadraticCurveTo(W * 0.68, H * 0.5, W * 0.74, H * 0.22);
    }
    g.stroke();
    g.restore();

    // delicate rim
    petalPath(g, shape, W, H);
    g.strokeStyle = "rgba(255,240,235,0.18)";
    g.lineWidth = 1.2;
    g.stroke();

    return { canvas: c, w: W, h: H, pad: pad };
  }

  const spriteCache = {};
  function sprite(shape, palette) {
    const key = shape + ":" + palette;
    if (!spriteCache[key]) {
      spriteCache[key] = makeSprite(shape, palette === "leaf" ? LEAF : PALETTES[palette]);
    }
    return spriteCache[key];
  }

  // ── easing ──
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c1 = 1.2, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  function rand(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /*
   * A flower description:
   *  { x, y, size, rot, type, palette, start, dur, leaves:[{a, s}] }
   *  type: "rose" | "blossom" | "dahlia" | "bud"
   */
  const TYPES = {
    rose: {
      rings: [
        { n: 6, len: 1.00, wid: 1.00, shape: "rose", delay: 0.00, open: 1.0 },
        { n: 5, len: 0.80, wid: 0.92, shape: "rose", delay: 0.12, open: 0.9 },
        { n: 5, len: 0.60, wid: 0.84, shape: "rose", delay: 0.24, open: 0.7 },
        { n: 4, len: 0.40, wid: 0.74, shape: "rose", delay: 0.36, open: 0.5 }
      ],
      center: "rose"
    },
    blossom: {
      rings: [
        { n: 5, len: 1.00, wid: 1.12, shape: "blossom", delay: 0.00, open: 1.0 },
        { n: 5, len: 0.62, wid: 0.95, shape: "blossom", delay: 0.18, open: 0.8 }
      ],
      center: "stamen"
    },
    dahlia: {
      rings: [
        { n: 12, len: 1.00, wid: 0.62, shape: "pointed", delay: 0.00, open: 1.0 },
        { n: 11, len: 0.80, wid: 0.58, shape: "pointed", delay: 0.10, open: 0.9 },
        { n: 9,  len: 0.58, wid: 0.54, shape: "pointed", delay: 0.20, open: 0.75 },
        { n: 7,  len: 0.36, wid: 0.50, shape: "pointed", delay: 0.30, open: 0.55 }
      ],
      center: "dot"
    },
    bud: {
      rings: [
        { n: 3, len: 0.85, wid: 0.95, shape: "rose", delay: 0.0, open: 0.6 },
        { n: 3, len: 0.62, wid: 0.85, shape: "rose", delay: 0.2, open: 0.4 }
      ],
      center: "rose"
    }
  };

  function drawCenter(ctx, kind, r, p, palette) {
    if (p <= 0) return;
    const cols = PALETTES[palette] || PALETTES.crimson;
    ctx.save();
    ctx.scale(p, p);
    if (kind === "stamen") {
      ctx.fillStyle = "rgba(90,40,20,0.35)";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(-r * 0.15, -r * 0.15, 0, 0, 0, r * 0.5);
      g.addColorStop(0, "#F7E2B5"); g.addColorStop(1, "#B88A48");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, TAU); ctx.fill();
      ctx.fillStyle = "#8A5E2A";
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.06, 0, TAU); ctx.fill();
      }
    } else if (kind === "rose") {
      // a tight, still-closed heart of small petals
      const sp = sprite("rose", palette);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(i * 1.7);
        drawPetal(ctx, sp, r * (0.5 - i * 0.08), r * (0.36 - i * 0.05));
        ctx.restore();
      }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.2);
      g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, TAU); ctx.fill();
      ctx.strokeStyle = cols[0];
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = Math.max(0.8, r * 0.035);
      ctx.beginPath();
      ctx.arc(r * 0.02, 0, r * 0.07, 0.4, 4.6);
      ctx.arc(-r * 0.01, r * 0.01, r * 0.12, 4.0, 8.2);
      ctx.stroke();
    } else {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.4);
      g.addColorStop(0, cols[2]); g.addColorStop(1, cols[0]);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawPetal(ctx, sp, len, wid) {
    // sprite drawn with its base at the origin, tip pointing to -y
    const sx = (wid * 2) / sp.w;      // wid = half-width in px
    const sy = len / sp.h;
    ctx.drawImage(
      sp.canvas,
      -(sp.w / 2 + sp.pad) * sx,
      -(sp.h + sp.pad) * sy,
      sp.canvas.width * sx,
      sp.canvas.height * sy
    );
  }

  // cheap deterministic hash in [0,1)
  function jitter(seed, n) {
    const x = Math.sin(seed * 9301.17 + n * 49.297) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawFlower(ctx, f, now) {
    const p = clamp01((now - f.start) / f.dur);
    if (p <= 0) return;
    const type = TYPES[f.type];
    const R = f.size / 2;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot + (1 - easeOutCubic(p)) * -0.5);

    // leaves first, tucked underneath
    if (f.leaves) {
      const lsp = sprite("leaf", "leaf");
      for (let i = 0; i < f.leaves.length; i++) {
        const L = f.leaves[i];
        const lp = easeOutCubic(clamp01(p * 1.5 - i * 0.08));
        if (lp <= 0) continue;
        ctx.save();
        ctx.rotate(L.a);
        drawPetal(ctx, lsp, R * 1.25 * L.s * lp, R * 0.34 * L.s * Math.pow(lp, 0.7));
        ctx.restore();
      }
    }

    for (let k = 0; k < type.rings.length; k++) {
      const ring = type.rings[k];
      const rp = clamp01((p - ring.delay) / (1 - ring.delay));
      if (rp <= 0) continue;
      const sp = sprite(ring.shape, f.palette);
      const off = (k * Math.PI) / ring.n + (f.seed || 0) * 0.7;
      const twist = (1 - easeOutCubic(rp)) * 0.9;
      for (let j = 0; j < ring.n; j++) {
        // each petal gets its own small, repeatable quirk so no flower opens
        // like a perfect stamp: a slightly later start, length and angle
        const h = jitter(f.seed || 0, k * 31 + j);
        const pp = clamp01((rp - h * 0.14) / (1 - h * 0.14));
        if (pp <= 0) continue;
        const e = easeOutBack(pp);
        const len = R * ring.len * e * (0.9 + 0.18 * jitter(f.seed || 0, k * 31 + j + 7));
        const wid = R * 0.42 * ring.wid * Math.pow(Math.min(e, 1.05), 0.75) * (0.55 + 0.45 * ring.open);
        ctx.save();
        ctx.rotate(off + (j / ring.n) * TAU + twist + (h - 0.5) * 0.22);
        drawPetal(ctx, sp, len, wid);
        ctx.restore();
      }
    }
    drawCenter(ctx, type.center, R * 0.42, easeOutCubic(clamp01((p - 0.35) / 0.65)), f.palette);
    ctx.restore();
  }

  window.Flowers = {
    PALETTES: PALETTES,
    TYPES: TYPES,
    sprite: sprite,
    drawFlower: drawFlower,
    drawPetal: drawPetal,
    rand: rand,
    clamp01: clamp01,
    easeOutCubic: easeOutCubic,
    warm: function () {
      // build all sprites up-front so the first frames don't stutter
      Object.keys(PALETTES).forEach(function (p) {
        ["rose", "blossom", "pointed"].forEach(function (s) { sprite(s, p); });
      });
      sprite("leaf", "leaf");
    }
  };
})();

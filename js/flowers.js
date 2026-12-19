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
    crimson:   ["#3A1720", "#622C37", "#874B57"],
    wine:      ["#2A1017", "#4C222C", "#6F3A45"],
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
    } else if (shape === "ruffle") {
      // peony petal: broad, with a soft ruffled top edge
      ctx.bezierCurveTo(cx - 0.36 * w, h * 0.86, cx - 0.52 * w, h * 0.50, cx - 0.44 * w, h * 0.20);
      ctx.quadraticCurveTo(cx - 0.40 * w, h * 0.02, cx - 0.24 * w, h * 0.06);
      ctx.quadraticCurveTo(cx - 0.14 * w, h * -0.02, cx - 0.04 * w, h * 0.08);
      ctx.quadraticCurveTo(cx + 0.06 * w, h * -0.02, cx + 0.16 * w, h * 0.05);
      ctx.quadraticCurveTo(cx + 0.36 * w, h * 0.00, cx + 0.44 * w, h * 0.20);
      ctx.bezierCurveTo(cx + 0.52 * w, h * 0.50, cx + 0.36 * w, h * 0.86, cx, h);
    } else if (shape === "lily") {
      // long, slender and pointed
      ctx.bezierCurveTo(cx - 0.30 * w, h * 0.80, cx - 0.44 * w, h * 0.34, cx - 0.06 * w, h * 0.04);
      ctx.quadraticCurveTo(cx, h * -0.02, cx + 0.06 * w, h * 0.04);
      ctx.bezierCurveTo(cx + 0.44 * w, h * 0.34, cx + 0.30 * w, h * 0.80, cx, h);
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
    const W = shape === "leaf" ? 70 : shape === "lily" ? 110 : 150;
    const H = 200;
    const pad = 16;
    const c = document.createElement("canvas");
    c.width = W + pad * 2;
    c.height = H + pad * 2;
    const g = c.getContext("2d");
    const r = rand(W * 7 + colors[1].charCodeAt(2) * 13 + shape.length);
    g.translate(pad, pad);

    // soft shadow beneath the petal
    g.save();
    g.shadowColor = "rgba(30, 8, 14, 0.36)";
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    petalPath(g, shape, W, H);
    g.fillStyle = colors[1];
    g.fill();
    g.restore();

    // body gradient: deep base → light tip
    const lg = g.createLinearGradient(0, H, 0, 0);
    lg.addColorStop(0, colors[0]);
    lg.addColorStop(0.42, colors[1]);
    lg.addColorStop(1, colors[2]);
    petalPath(g, shape, W, H);
    g.fillStyle = lg;
    g.fill();

    g.save();
    petalPath(g, shape, W, H);
    g.clip();

    // cupped light in the middle of the petal
    const cg = g.createRadialGradient(W * 0.46, H * 0.4, 0, W * 0.5, H * 0.45, W * 0.62);
    cg.addColorStop(0, "rgba(255, 248, 240, 0.22)");
    cg.addColorStop(1, "rgba(255, 248, 240, 0)");
    g.fillStyle = cg;
    g.fillRect(0, 0, W, H);

    // side shading — gives a curved, cupped feel
    const sg = g.createLinearGradient(0, 0, W, 0);
    sg.addColorStop(0, "rgba(30,0,10,0.22)");
    sg.addColorStop(0.32, "rgba(255,255,255,0.0)");
    sg.addColorStop(0.6, "rgba(255,255,255,0.08)");
    sg.addColorStop(1, "rgba(30,0,10,0.26)");
    g.fillStyle = sg;
    g.fillRect(0, 0, W, H);

    if (shape !== "leaf") {
      // the heart end of the petal sits in the flower's own shadow
      const hg = g.createRadialGradient(W / 2, H * 1.02, 0, W / 2, H * 1.02, H * 0.58);
      hg.addColorStop(0, "rgba(28, 4, 12, 0.42)");
      hg.addColorStop(0.55, "rgba(28, 4, 12, 0.12)");
      hg.addColorStop(1, "rgba(28, 4, 12, 0)");
      g.fillStyle = hg;
      g.fillRect(0, 0, W, H);
      // a soft fold of light where the tip curls back
      const tg = g.createRadialGradient(W * 0.5, H * 0.06, 0, W * 0.5, H * 0.1, W * 0.58);
      tg.addColorStop(0, "rgba(255, 250, 244, 0.3)");
      tg.addColorStop(0.6, "rgba(255, 250, 244, 0.08)");
      tg.addColorStop(1, "rgba(255, 250, 244, 0)");
      g.fillStyle = tg;
      g.fillRect(0, 0, W, H);
    }

    // fine grain, like pigment settling into paper
    if (shape !== "leaf") {
      for (let i = 0; i < 160; i++) {
        const x = r() * W, y = r() * H;
        g.fillStyle = r() < 0.5 ? "rgba(60,15,25,0.07)" : "rgba(255,250,245,0.08)";
        g.fillRect(x, y, 1 + r() * 1.6, 1 + r() * 1.6);
      }
    }

    // veins
    g.strokeStyle = shape === "leaf" ? "rgba(200,230,200,0.2)" : "rgba(60,10,20,0.09)";
    g.lineWidth = shape === "leaf" ? 1.6 : 1;
    g.beginPath();
    g.moveTo(W / 2, H);
    g.quadraticCurveTo(W / 2 + 2, H * 0.5, W / 2, H * 0.12);
    if (shape !== "leaf") {
      for (let k = 0; k < 4; k++) {
        const t = 0.18 + k * 0.12;
        g.moveTo(W / 2, H * 0.92); g.quadraticCurveTo(W * (0.5 - t * 0.6), H * 0.5, W * (0.5 - t), H * (0.16 + k * 0.03));
        g.moveTo(W / 2, H * 0.92); g.quadraticCurveTo(W * (0.5 + t * 0.6), H * 0.5, W * (0.5 + t), H * (0.16 + k * 0.03));
      }
    }
    g.stroke();

    // lily: a pale centre stripe and a few freckles
    if (shape === "lily") {
      const st = g.createLinearGradient(W * 0.38, 0, W * 0.62, 0);
      st.addColorStop(0, "rgba(255,245,235,0)");
      st.addColorStop(0.5, "rgba(255,245,235,0.3)");
      st.addColorStop(1, "rgba(255,245,235,0)");
      g.fillStyle = st;
      g.fillRect(W * 0.38, H * 0.2, W * 0.24, H * 0.75);
      g.fillStyle = "rgba(70,18,28,0.45)";
      for (let i = 0; i < 16; i++) {
        const y = H * (0.5 + r() * 0.38), x = W * (0.5 + (r() - 0.5) * 0.34);
        g.beginPath(); g.ellipse(x, y, 1.4, 2.4, 0, 0, TAU); g.fill();
      }
    }

    if (shape === "leaf") {
      petalPath(g, shape, W, H);
      g.strokeStyle = "rgba(10,20,14,0.22)";
      g.lineWidth = 4;
      g.stroke();
    } else {
      // light shining through the thin edge, strongest toward the tip
      // (dark petals get less of it, so wine and crimson stay deep)
      const hex = colors[1], lum = (parseInt(hex.substr(1, 2), 16) * 0.3 + parseInt(hex.substr(3, 2), 16) * 0.59 + parseInt(hex.substr(5, 2), 16) * 0.11) / 255;
      const ea = 0.22 + 0.3 * lum;
      const eg = g.createLinearGradient(0, 0, 0, H);
      eg.addColorStop(0, "rgba(255, 248, 242, " + ea.toFixed(2) + ")");
      eg.addColorStop(0.5, "rgba(255, 248, 242, " + (ea * 0.32).toFixed(2) + ")");
      eg.addColorStop(1, "rgba(255, 248, 242, 0)");
      petalPath(g, shape, W, H);
      g.strokeStyle = eg;
      g.lineWidth = 7;
      g.stroke();
    }
    g.restore();

    // a hair-fine rim of deeper pigment, so overlapping petals stay distinct
    petalPath(g, shape, W, H);
    g.strokeStyle = shape === "leaf" ? "rgba(10,20,14,0.2)" : "rgba(58,14,26,0.22)";
    g.lineWidth = 1.2;
    g.stroke();

    return { canvas: c, w: W, h: H, pad: pad };
  }

  // one soft round shadow, stamped wherever depth is needed
  let shadowBlob = null;
  function shadow() {
    if (shadowBlob) return shadowBlob;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, "rgba(28, 8, 14, 1)");
    rg.addColorStop(0.3, "rgba(28, 8, 14, 0.85)");
    rg.addColorStop(1, "rgba(28, 8, 14, 0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
    return (shadowBlob = c);
  }
  function stampShadow(ctx, x, y, r, alpha) {
    if (r <= 1 || alpha <= 0) return;
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * alpha;
    ctx.drawImage(shadow(), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = a;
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
    peony: {
      rings: [
        { n: 7, len: 1.00, wid: 1.12, shape: "ruffle", delay: 0.00, open: 1.0 },
        { n: 7, len: 0.84, wid: 1.06, shape: "ruffle", delay: 0.08, open: 0.95 },
        { n: 6, len: 0.68, wid: 0.98, shape: "ruffle", delay: 0.16, open: 0.85 },
        { n: 6, len: 0.52, wid: 0.88, shape: "ruffle", delay: 0.24, open: 0.7 },
        { n: 5, len: 0.36, wid: 0.78, shape: "ruffle", delay: 0.32, open: 0.55 }
      ],
      center: "rose"
    },
    lily: {
      rings: [
        { n: 3, len: 1.10, wid: 0.62, shape: "lily", delay: 0.00, open: 1.0 },
        { n: 3, len: 1.00, wid: 0.56, shape: "lily", delay: 0.08, open: 1.0 }
      ],
      center: "lily"
    },
    hydrangea: { rings: [], cluster: true, center: "none" },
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
    } else if (kind === "lily") {
      ctx.drawImage(lilyCenter(), -1.3 * r, -1.3 * r, 2.6 * r, 2.6 * r);
    } else if (kind === "lilyRaw") {
      // a pale throat, then long stamens with rust anthers
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
      g.addColorStop(0, "rgba(240,232,200,0.75)"); g.addColorStop(1, "rgba(240,232,200,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, TAU); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        const L = r * (0.95 + (i % 2) * 0.15);
        ctx.strokeStyle = "rgba(225,215,180,0.85)";
        ctx.lineWidth = Math.max(0.6, r * 0.025);
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a + 0.2) * L * 0.5, Math.sin(a + 0.2) * L * 0.5, Math.cos(a) * L, Math.sin(a) * L);
        ctx.stroke();
        ctx.fillStyle = "#6E3A26";
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * L, Math.sin(a) * L, r * 0.08, r * 0.035, a + 1.57, 0, TAU); ctx.fill();
      }
    } else if (kind === "none") {
      // nothing
    } else {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.4);
      g.addColorStop(0, cols[2]); g.addColorStop(1, cols[0]);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawLilyCenter(ctx, r) { drawCenter(ctx, "lilyRaw", r, 1, "ivory"); }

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

    // soft contact shadow: lifts each flower off the ones beneath it
    const sp0 = easeOutCubic(p);
    if (!f.noShadow) stampShadow(ctx, R * 0.08, R * 0.16, R * 1.2 * sp0, 0.34 * sp0);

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

    if (type.cluster) {
      const img = hydrangeaImage(f.palette);
      const e = easeOutBack(p);
      const k = (R / 100) * e;
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * clamp01(p * 2.5);
      ctx.drawImage(img, -120 * k, -120 * k, 240 * k, 240 * k);
      ctx.globalAlpha = a;
      ctx.restore();
      return;
    }

    for (let k = 0; k < type.rings.length; k++) {
      const ring = type.rings[k];
      const rp = clamp01((p - ring.delay) / (1 - ring.delay));
      if (rp <= 0) continue;
      const deep = k >= 2 && (f.type === "peony" || f.type === "rose");
      const sp = sprite(ring.shape, deep ? (DEEPER[f.palette] || f.palette) : f.palette);
      const off = (k * Math.PI) / ring.n + (f.seed || 0) * 0.7;
      if (k >= 1 && ring.shape !== "lily") {
        // a soft shadow where this ring tucks under the one before
        stampShadow(ctx, 0, 0, R * ring.len * 0.95 * easeOutCubic(rp), 0.27);
      }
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

  // the heart of a full flower sits in its own shadow
  const DEEPER = { ivory: "petal", petal: "blush", blush: "crimson", crimson: "wine", wine: "wine", champagne: "blush" };

  // a dome of small four-petal florets, opening from the middle outward
  const HYD = (function () {
    const pts = [];
    const r = rand(4242);
    for (let i = 0; i < 26; i++) {
      const d = Math.sqrt((i + 0.5) / 26);
      const a = i * 2.39996;                    // golden angle
      pts.push({ x: Math.cos(a) * d * 0.82, y: Math.sin(a) * d * 0.82, d: d, rot: r() * TAU, s: 0.9 + r() * 0.25 });
    }
    // outer florets first so the inner ones sit on top
    return pts.sort(function (a, b) { return b.d - a.d; });
  })();
  function drawHydrangea(ctx, f, p, R) {
    const sp = sprite("rose", f.palette);
    const shade = sprite("rose", DEEPER[f.palette] || f.palette);
    for (let i = 0; i < HYD.length; i++) {
      const q = HYD[i];
      const fp = clamp01((p - (1 - q.d) * 0.35) / 0.65);
      if (fp <= 0) continue;
      const e = easeOutBack(fp);
      const fr = R * 0.2 * q.s * e;
      ctx.save();
      ctx.translate(q.x * R, q.y * R);
      ctx.rotate(q.rot);
      const s = q.d > 0.8 ? shade : sp;        // the rim sits a little in shadow
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate(k * 1.5708);
        drawPetal(ctx, s, fr, fr * 0.55);
        ctx.restore();
      }
      ctx.fillStyle = "rgba(240,225,200,0.8)";
      ctx.beginPath(); ctx.arc(0, 0, fr * 0.12, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  const hydCache = {};
  function hydrangeaImage(palette) {
    if (hydCache[palette]) return hydCache[palette];
    const c = document.createElement("canvas");
    c.width = c.height = 240;
    const g = c.getContext("2d");
    g.translate(120, 120);
    drawHydrangea(g, { palette: palette }, 1, 100);
    return (hydCache[palette] = c);
  }

  // the lily's stamens, drawn once
  let lilyHeart = null;
  function lilyCenter() {
    if (lilyHeart) return lilyHeart;
    const c = document.createElement("canvas");
    c.width = c.height = 260;
    const g = c.getContext("2d");
    g.translate(130, 130);
    drawLilyCenter(g, 100);
    return (lilyHeart = c);
  }

  // ── pre-rendered blooms ──
  // A fully open flower drawn once into its own canvas (no contact shadow,
  // since that must not turn with the flower). The flood paints most of its
  // flowers from these: one image per frame instead of dozens of petals.
  function bloomImage(type, palette, Rc) {
    const side = Math.ceil(Rc * 3.1);
    const c = document.createElement("canvas");
    c.width = c.height = side;
    const ctx = c.getContext("2d");
    drawFlower(ctx, {
      x: side / 2, y: side / 2, size: Rc * 2, rot: 0, seed: 0.37,
      type: type, palette: palette, start: 0, dur: 1, noShadow: true,
      leaves: [{ a: 0.9, s: 1 }, { a: 3.7, s: 0.85 }]
    }, 2);
    c.Rc = Rc;
    return c;
  }

  // the same opening motion as drawFlower, in one image: it swells with a
  // little overshoot and turns as it unfurls
  function drawBloom(ctx, f, now, img) {
    const p = clamp01((now - f.start) / f.dur);
    if (p <= 0) return;
    const R = f.size / 2;
    const sp0 = easeOutCubic(p);
    ctx.save();
    ctx.translate(f.x, f.y);
    stampShadow(ctx, R * 0.08, R * 0.16, R * 1.2 * sp0, 0.34 * sp0);
    ctx.rotate(f.rot + (1 - sp0) * -0.5);
    const k = (R / img.Rc) * (0.32 + 0.68 * easeOutBack(p));
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * clamp01(p * 3.2);
    const w = img.width * k;
    ctx.drawImage(img, -w / 2, -w / 2, w, w);
    ctx.globalAlpha = a;
    ctx.restore();
  }

  window.Flowers = {
    bloomImage: bloomImage,
    drawBloom: drawBloom,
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
        ["rose", "blossom", "pointed", "ruffle", "lily"].forEach(function (s) { sprite(s, p); });
        hydrangeaImage(p);
      });
      shadow();
      lilyCenter();
      sprite("leaf", "leaf");
    }
  };
})();

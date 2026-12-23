/*
 * The Christmas tree — generated as SVG so it stays crisp at any size.
 * Envelopes and the secret ornament are real <button>s laid over it.
 * Coordinates use the SVG's 400 × 600 viewBox.
 */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const CX = 200;

  // tiers, top → bottom
  const TIERS = [
    { top: 58,  bottom: 150, hw: 60 },
    { top: 96,  bottom: 215, hw: 96 },
    { top: 146, bottom: 286, hw: 126 },
    { top: 206, bottom: 362, hw: 154 },
    { top: 270, bottom: 440, hw: 178 },
    { top: 338, bottom: 506, hw: 194 }
  ];

  // where letters hang (x, y = hook point; len = thread length)
  const HANG = [
    { x: 158, y: 206, len: 14, sway: 5.6 },
    { x: 266, y: 279, len: 12, sway: 6.4 },
    { x: 118, y: 352, len: 16, sway: 5.1 },
    { x: 292, y: 430, len: 10, sway: 6.9 },
    { x: 178, y: 436, len: 20, sway: 5.9 },
    { x: 232, y: 140, len: 10, sway: 6.2 }
  ];
  const SECRET = { x: 238, y: 205, len: 7 };
  const GIFTS = [];   // where the gifts lie, filled in as they're drawn
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const f1 = (v) => Math.round(v * 10) / 10;

  function hwAt(t, y) {
    return t.hw * Math.max(0, (y - t.top) / (t.bottom - t.top));
  }

  function tierPath(t, rnd) {
    const h = t.bottom - t.top;
    let d = "M" + CX + " " + t.top;
    // right side — gentle concave line with a few branch tips
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const y = t.top + (h * i) / steps;
      const x = CX + t.hw * (i / steps);
      const py = t.top + (h * (i - 0.5)) / steps;
      const px = CX + t.hw * ((i - 0.5) / steps) - t.hw * 0.06;
      d += " Q" + f1(px) + " " + f1(py) + " " + f1(x + 3) + " " + f1(y + (i === steps ? 2 : 3));
      if (i < steps) d += " L" + f1(x - t.hw * 0.05) + " " + f1(y - 2);
    }
    // scalloped bottom: drooping tips with arches between
    const n = Math.max(4, Math.round(t.hw / 20));
    for (let i = n - 1; i >= 0; i--) {
      const x = CX - t.hw + (2 * t.hw * i) / n;
      const xm = CX - t.hw + (2 * t.hw * (i + 0.5)) / n;
      const tipY = t.bottom + 2 + rnd() * 6;
      d += " Q" + f1(xm) + " " + f1(t.bottom - 9 - rnd() * 4) + " " + f1(x) + " " + f1(tipY);
    }
    // left side back up
    for (let i = steps - 1; i >= 0; i--) {
      const y = t.top + (h * i) / steps;
      const x = CX - t.hw * (i / steps);
      const py = t.top + (h * (i + 0.5)) / steps;
      const px = CX - t.hw * ((i + 0.5) / steps) + t.hw * 0.06;
      d += " L" + f1(CX - t.hw * ((i + 1) / steps) + t.hw * 0.05) + " " + f1(t.top + (h * (i + 1)) / steps - 2);
      d += " Q" + f1(px) + " " + f1(py) + " " + f1(i === 0 ? CX : x - 3) + " " + f1(i === 0 ? t.top : y + 3);
    }
    return d + "Z";
  }

  function buildDefs(svg) {
    const defs = el("defs", {}, svg);
    function lin(id, stops, x2, y2) {
      const g = el("linearGradient", { id: id, x1: 0, y1: 0, x2: x2 == null ? 0 : x2, y2: y2 == null ? 1 : y2 }, defs);
      stops.forEach((s) => el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }, g));
      return g;
    }
    function rad(id, stops, cx, cy, r) {
      const g = el("radialGradient", { id: id, cx: cx || "50%", cy: cy || "50%", r: r || "50%" }, defs);
      stops.forEach((s) => el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }, g));
      return g;
    }
    lin("tierFill", [[0, "#3E4D41"], [0.55, "#2C382F"], [1, "#1A221C"]]);
    rad("glowWarm", [[0, "#FFE6BE", 0.85], [0.35, "#F3CC96", 0.3], [1, "#E9B67E", 0]]);
    rad("glowRose", [[0, "#F6D6CC", 0.8], [0.4, "#D9A79B", 0.28], [1, "#A77B70", 0]]);
    rad("starGlow", [[0, "#FBEBD0", 0.6], [0.3, "#E6CDA4", 0.22], [1, "#D6B98D", 0]]);
    rad("bGold", [[0, "#F8EBD2"], [0.35, "#D6B98D"], [0.8, "#8F7350"], [1, "#5E4A34"]], "35%", "30%", "75%");
    rad("bRed", [[0, "#D7A3A2"], [0.3, "#8A4652"], [0.8, "#56262F"], [1, "#2E151B"]], "35%", "30%", "75%");
    rad("bIvory", [[0, "#FFF8EE"], [0.4, "#E9D8C8"], [0.85, "#B99886"], [1, "#806558"]], "35%", "30%", "75%");
    rad("bHeart", [[0, "#FFD6DA"], [0.35, "#D9505F"], [1, "#6B1426"]], "38%", "30%", "80%");
    lin("starFill", [[0, "#F6E8CF"], [0.5, "#D6B98D"], [1, "#9E8560"]], 1, 1);
    lin("trunk", [[0, "#4A2C1F"], [1, "#2A1710"]], 1, 0);
    lin("giftCream", [[0, "#EFE2D4"], [1, "#D8C3AF"]]);
    lin("giftWine", [[0, "#793F49"], [1, "#51252F"]]);
    lin("giftGold", [[0, "#C59A8F"], [1, "#A77B70"]]);
    const blur = el("filter", { id: "softShadow", x: "-20%", y: "-20%", width: "140%", height: "160%" }, defs);
    el("feGaussianBlur", { stdDeviation: "5" }, blur);
    const blur2 = el("filter", { id: "tinyBlur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "1.2" }, blur2);
  }

  function buildTree(svg, count) {
    const rnd = window.Flowers.rand(1225);
    buildDefs(svg);

    // floor shadow
    el("ellipse", { cx: 200, cy: 556, rx: 180, ry: 16, fill: "#1A0710", opacity: ".55", filter: "url(#softShadow)" }, svg);

    // trunk
    el("path", { d: "M186 488 L184 546 Q200 552 216 546 L214 488 Z", fill: "url(#trunk)" }, svg);

    const foliage = el("g", { class: "tree-foliage" }, svg);
    const COLORS = ["#141A16", "#232D26", "#344137", "#4F5F51", "#7E8C7B"];

    // bottom tier first, so upper tiers overlap lower ones
    for (let ti = TIERS.length - 1; ti >= 0; ti--) {
      const t = TIERS[ti];
      const g = el("g", {}, foliage);
      const d = tierPath(t, rnd);
      // cast shadow on the tier below
      if (ti < TIERS.length - 1) {
        el("path", { d: d, transform: "translate(0 9)", fill: "#06100B", opacity: ".55", filter: "url(#softShadow)" }, g);
      }
      el("path", { d: d, fill: "url(#tierFill)" }, g);

      // needle tufts, merged into one path per tone
      const paths = COLORS.map(() => "");
      const h = t.bottom - t.top;
      const count = Math.round((t.hw * h) / 95);
      function tuft(x, y, dirx, diry, len, tone) {
        const n = 4 + Math.floor(rnd() * 3);
        const base = Math.atan2(diry, dirx);
        let s = "";
        for (let k = 0; k < n; k++) {
          const a = base + (k / (n - 1) - 0.5) * 1.0 + (rnd() - 0.5) * 0.2;
          const l = len * (0.65 + rnd() * 0.45);
          s += "M" + f1(x) + " " + f1(y) + "l" + f1(Math.cos(a) * l) + " " + f1(Math.sin(a) * l);
        }
        paths[tone] += s;
      }
      for (let i = 0; i < count; i++) {
        const tt = Math.sqrt(rnd());
        const y = t.top + h * tt * 0.97 + 4;
        const half = hwAt(t, y) * 0.94;
        const x = CX + (rnd() * 2 - 1) * half;
        const side = (x - CX) / (t.hw || 1);
        const dirx = side * 0.9 + (rnd() - 0.5) * 0.3;
        const diry = 0.75;
        // lighting: warm light from the upper left & front
        let light = 0.5 - side * 0.32 + (1 - tt) * 0.25 + (rnd() - 0.5) * 0.55;
        // deeper toward the inside of each tier
        if (tt < 0.35) light -= 0.15;
        const tone = light < 0.18 ? 0 : light < 0.42 ? 1 : light < 0.66 ? 2 : light < 0.86 ? 3 : 4;
        tuft(x, y, dirx, diry, 7 + rnd() * 5, tone);
      }
      // edge tufts give the silhouette its feathered branch tips
      const edgeN = Math.round(t.hw / 5);
      for (let i = 0; i < edgeN; i++) {
        const u = i / (edgeN - 1);
        const x = CX - t.hw + u * 2 * t.hw;
        const y = t.bottom - 3 + rnd() * 4;
        const side = (x - CX) / t.hw;
        tuft(x, y, side * 0.7, 1, 8 + rnd() * 5, rnd() < 0.5 ? 1 : 2);
      }
      for (let i = 0; i < 10; i++) {
        const tt = 0.15 + (i / 10) * 0.85;
        const y = t.top + h * tt;
        const hx = hwAt(t, y);
        tuft(CX + hx, y, 1, 0.8, 9, rnd() < 0.6 ? 1 : 0);
        tuft(CX - hx, y, -1, 0.8, 9, rnd() < 0.7 ? 2 : 3);
      }
      const widths = [1.5, 1.4, 1.25, 1.05, 0.8];
      const ops = [0.95, 0.95, 0.9, 0.8, 0.55];
      paths.forEach(function (p, k) {
        if (p) el("path", { d: p, stroke: COLORS[k], "stroke-width": widths[k], "stroke-linecap": "round", fill: "none", opacity: ops[k] }, g);
      });
    }

    // ── satin ribbons ──
    const deco = el("g", { class: "tree-deco" }, svg);
    [2, 4].forEach(function (ti, n) {
      const t = TIERS[ti];
      const yL = t.top + (t.bottom - t.top) * 0.78;
      const yR = yL + (n ? -14 : 14);
      const xL = CX - hwAt(t, yL) * 0.97;
      const xR = CX + hwAt(t, yR) * 0.97;
      const d = "M" + f1(xL) + " " + f1(yL) + " Q" + CX + " " + f1(Math.max(yL, yR) + 26) + " " + f1(xR) + " " + f1(yR);
      el("path", { d: d, stroke: "#2A1218", "stroke-width": 6, fill: "none", opacity: ".35", transform: "translate(0 3)", filter: "url(#tinyBlur)" }, deco);
      el("path", { d: d, stroke: "#67313B", "stroke-width": 4.2, fill: "none", "stroke-linecap": "round" }, deco);
      el("path", { d: d, stroke: "#9A5D66", "stroke-width": 1.1, fill: "none", opacity: ".7", transform: "translate(0 -1.3)" }, deco);
    });

    // ── baubles, tiny blossoms & stars, placed away from the letters ──
    const taken = HANG.slice(0, count).map((h) => ({ x: h.x, y: h.y + h.len + 12, r: 30 })).concat([{ x: SECRET.x, y: SECRET.y + 10, r: 22 }]);
    function free(x, y, r) {
      for (const p of taken) if (Math.hypot(p.x - x, p.y - y) < p.r + r) return false;
      return true;
    }
    function spot(r, minTier) {
      for (let tries = 0; tries < 200; tries++) {
        const ti = minTier + Math.floor(rnd() * (TIERS.length - minTier));
        const t = TIERS[ti];
        const y = t.top + (t.bottom - t.top) * (0.55 + rnd() * 0.42);
        const half = hwAt(t, y) * 0.82;
        const x = CX + (rnd() * 2 - 1) * half;
        if (free(x, y, r)) { taken.push({ x: x, y: y, r: r }); return { x: x, y: y }; }
      }
      return null;
    }
    const ornaments = el("g", { class: "tree-ornaments" }, svg);

    // Everything that glows or moves lives on its own light layers above
    // the foliage, so twinkling never repaints the (heavy) tree drawing.
    let lastLayer = svg;
    function layer(cls) {
      const l = el("svg", { class: "tree__svg " + cls, viewBox: "0 0 400 600", "aria-hidden": "true", focusable: "false" });
      lastLayer.parentNode.insertBefore(l, lastLayer.nextSibling);
      lastLayer = l;
      return l;
    }
    const glowLayers = [layer("tree__glow tree__glow--a"), layer("tree__glow tree__glow--b"), layer("tree__glow tree__glow--c")];
    // the star's halo breathes on a layer of its own (an opacity and scale
    // change the GPU does), under the star itself
    const starGlow = layer("tree__starglow");
    el("circle", { cx: 200, cy: 42, r: 56, fill: "url(#starGlow)" }, starGlow);
    const fx = layer("tree__fx");
    // twinkling sparkles are small elements of their own, so they never
    // repaint the drawing they sit on
    const sparks = document.createElement("div");
    sparks.className = "tree__sparks";
    sparks.setAttribute("aria-hidden", "true");
    fx.parentNode.insertBefore(sparks, fx.nextSibling);
    for (let i = 0; i < 14; i++) {
      const r = 4.6 + rnd() * 3;
      const p = spot(r + 6, 1);
      if (!p) continue;
      // mostly burgundy, some cream, a rare touch of muted gold
      const kind = i % 7 === 3 ? "bGold" : i % 3 === 0 ? "bIvory" : "bRed";
      const g = el("g", { transform: "translate(" + f1(p.x) + " " + f1(p.y) + ")" }, ornaments);
      el("ellipse", { cx: 0.8, cy: r + 1.5, rx: r * 0.9, ry: r * 0.35, fill: "#06100B", opacity: ".35", filter: "url(#tinyBlur)" }, g);
      el("rect", { x: -1.6, y: -r - 2.6, width: 3.2, height: 3, rx: 0.6, fill: "#B9A07A" }, g);
      el("circle", { r: r, fill: "url(#" + kind + ")" }, g);
      // now and then a bauble catches the light: a tiny glint on its shine
      if (i % 3 === 1) {
        const gl = document.createElement("span");
        gl.className = "tree-glint";
        gl.style.cssText = "left:" + f1((p.x - r * 0.35) / 4) + "%;top:" + f1((p.y - r * 0.4) / 6) + "%;--d:" + (-rnd() * 9).toFixed(2) + "s;--t:" + (7 + rnd() * 5).toFixed(1) + "s";
        sparks.appendChild(gl);
      }
      el("ellipse", { cx: -r * 0.35, cy: -r * 0.4, rx: r * 0.28, ry: r * 0.18, fill: "#FFF6EA", opacity: ".4", transform: "rotate(-30 " + f1(-r * 0.35) + " " + f1(-r * 0.4) + ")" }, g);
    }
    for (let i = 0; i < 4; i++) {
      const p = spot(9, 1);
      if (!p) continue;
      const g = el("g", { transform: "translate(" + f1(p.x) + " " + f1(p.y) + ") rotate(" + Math.round(rnd() * 70) + ")" }, ornaments);
      for (let k = 0; k < 5; k++) {
        el("ellipse", { rx: 2.6, ry: 4.4, transform: "rotate(" + k * 72 + ") translate(0 -3.8)", fill: k % 2 ? "#E9D8C8" : "#DDC7B5" }, g);
      }
      el("circle", { r: 1.7, fill: "#A77B70" }, g);
    }
    // a few motes of gold dust rising slowly in the warmth of the lights
    for (let i = 0; i < 5; i++) {
      const m = document.createElement("span");
      m.className = "tree-mote";
      m.style.cssText = "left:" + f1(22 + rnd() * 56) + "%;top:" + f1(58 + rnd() * 30) + "%;--d:" + (-rnd() * 14).toFixed(2) + "s;--t:" + (11 + rnd() * 7).toFixed(1) + "s;--x:" + f1((rnd() - 0.5) * 8) + "cqw";
      sparks.appendChild(m);
    }
    for (let i = 0; i < 4; i++) {
      const p = spot(5, 0);
      if (!p) continue;
      const sp = document.createElement("span");
      sp.className = "tree-sparkle";
      sp.style.cssText = "left:" + f1(p.x / 4) + "%;top:" + f1(p.y / 6) + "%;--d:" + (rnd() * 4).toFixed(2) + "s";
      sparks.appendChild(sp);
    }

    // ── fairy lights ──
    const lights = el("g", { class: "tree-lights" }, svg);
    const cores = el("g", { class: "tree-lights" }, fx);
    let li = 0;
    [0, 1, 2, 3, 4, 5].forEach(function (ti) {
      const t = TIERS[ti];
      const yL = t.top + (t.bottom - t.top) * (ti === 0 ? 0.62 : 0.42);
      const yR = yL + (ti % 2 ? -12 : 12);
      const xL = CX - hwAt(t, yL) * 0.96;
      const xR = CX + hwAt(t, yR) * 0.96;
      const cy = Math.max(yL, yR) + 22 + ti * 2;
      el("path", { d: "M" + f1(xL) + " " + f1(yL) + " Q" + CX + " " + f1(cy) + " " + f1(xR) + " " + f1(yR), stroke: "#1A120C", "stroke-width": 0.8, fill: "none", opacity: ".6" }, lights);
      const len = Math.hypot(xR - xL, (cy - yL) * 1.3);
      const n = Math.max(5, Math.round(len / 13));
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const x = (1 - u) * (1 - u) * xL + 2 * (1 - u) * u * CX + u * u * xR;
        const y = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * cy + u * u * yR + 2.5;
        const rose = rnd() < 0.12;
        const st = "--i:" + li;
        // glows are spread over three layers that breathe out of step
        el("circle", { cx: f1(x), cy: f1(y), r: 8, fill: rose ? "url(#glowRose)" : "url(#glowWarm)", class: "tree-light", style: st }, glowLayers[Math.floor(rnd() * 3)]);
        el("circle", { cx: f1(x), cy: f1(y), r: 2.1, fill: rose ? "#F6DDD4" : "#FFF0D4", class: "tree-light", style: st }, cores);
        li++;
      }
    });

    // ── star ──
    const star = el("g", { class: "tree-star", transform: "translate(200 42)" }, fx);
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 9 : 21;
      pts.push(f1(Math.cos(a) * r) + "," + f1(Math.sin(a) * r));
    }
    el("polygon", { points: pts.join(" "), fill: "url(#starFill)", stroke: "#8C7550", "stroke-width": 0.8, "stroke-linejoin": "round" }, star);
    el("polygon", { points: pts.join(" "), fill: "none", stroke: "#FFF7E4", "stroke-width": 0.6, opacity: ".6", transform: "scale(.6)" }, star);

    // ── bow beneath the star ──
    const bow = el("g", { transform: "translate(200 70)" }, fx);
    el("path", { d: "M0 0 C-10 -9 -20 -6 -17 2 C-15 8 -6 5 0 0Z M0 0 C10 -9 20 -6 17 2 C15 8 6 5 0 0Z", fill: "#67313B" }, bow);
    el("path", { d: "M-1 1 L-9 18 L-5 16 L-3 20 Z M1 1 L9 18 L5 16 L3 20Z", fill: "#51252F" }, bow);
    el("circle", { r: 3, fill: "#793F49" }, bow);

    // ── gifts ──
    // On a small layer of their own, so a gift can hop when tapped without
    // repainting the tree.
    const gifts = layer("tree__gifts");
    function gift(x, y, w, h, fill, ribbon, lid) {
      el("rect", { x: x + 2, y: y + 4, width: w, height: h, fill: "#12040A", opacity: ".35", filter: "url(#tinyBlur)" }, gifts);
      const g = el("g", { class: "tree-gift", transform: "translate(" + x + " " + y + ")" }, gifts);
      const box = el("g", { class: "tree-gift__box" }, g);
      el("rect", { width: w, height: h, fill: fill }, box);
      el("rect", { x: w / 2 - 3.5, width: 7, height: h, fill: ribbon }, box);
      el("rect", { x: w * 0.62, width: w * 0.38, height: h, fill: "#000", opacity: ".12" }, box);
      // the tree's warm light catching the left edge
      el("rect", { width: 1.6, height: h, fill: "#FFF3DE", opacity: ".16" }, box);
      el("rect", { y: 5, width: w, height: 2, fill: "#000", opacity: ".1" }, box);
      const top = el("g", { class: "tree-gift__lid" }, g);
      el("rect", { y: -4, x: -2, width: w + 4, height: 9, fill: lid }, top);
      el("rect", { x: w / 2 - 3.5, y: -4, width: 7, height: 9, fill: ribbon }, top);
      el("rect", { y: -4, x: -2, width: w + 4, height: 1.4, fill: "#FFF6E6", opacity: ".2" }, top);
      el("path", { d: "M" + w / 2 + " -4 C" + (w / 2 - 14) + " -18 " + (w / 2 - 18) + " -4 " + w / 2 + " -4 C" + (w / 2 + 14) + " -18 " + (w / 2 + 18) + " -4 " + w / 2 + " -4Z", fill: ribbon }, top);
      el("circle", { cx: w / 2, cy: -4, r: 2.4, fill: ribbon }, top);
      el("circle", { cx: w / 2, cy: -4, r: 2.4, fill: "#000", opacity: ".14" }, top);
      GIFTS.push({ x: x - 2, y: y - 16, w: w + 4, h: h + 16 });
    }
    gift(108, 516, 62, 40, "url(#giftCream)", "#67313B", "#E9D8C8");
    gift(236, 522, 58, 34, "url(#giftWine)", "#D6B98D", "#793F49");
    gift(182, 534, 34, 22, "url(#giftGold)", "#51252F", "#C69B82");

    return { lightCount: li };
  }

  // ───────────── interactive layer ─────────────
  // a tapped gift gives a little hop, its lid lifts, and a few gold sparks fly
  function giftHop(svgGift, hit, e) {
    if (svgGift.classList.contains("is-hopping")) return;
    svgGift.classList.add("is-hopping");
    setTimeout(function () { svgGift.classList.remove("is-hopping"); }, 900);
    if (reduceMotion) return;
    const host = hit.parentNode;
    const hr = host.getBoundingClientRect(), br = hit.getBoundingClientRect();
    const x = (br.left + br.width / 2 - hr.left) / hr.width * 100, y = (br.top + br.height * 0.15 - hr.top) / hr.height * 100;
    for (let k = 0; k < 7; k++) {
      const sp = document.createElement("span");
      sp.className = "gift-spark";
      sp.style.left = x + "%";
      sp.style.top = y + "%";
      host.appendChild(sp);
      const a = -Math.PI / 2 + (k - 3) * 0.38 + (Math.random() - 0.5) * 0.3;
      const d = 22 + Math.random() * 22;
      sp.animate([
        { transform: "translate(-50%, -50%) scale(.4)", opacity: 0 },
        { transform: "translate(-50%, -50%) translate(" + (Math.cos(a) * d * 0.5).toFixed(1) + "px," + (Math.sin(a) * d * 0.5).toFixed(1) + "px) scale(1)", opacity: 1, offset: 0.3 },
        { transform: "translate(-50%, -50%) translate(" + (Math.cos(a) * d).toFixed(1) + "px," + (Math.sin(a) * d + 10).toFixed(1) + "px) scale(.5)", opacity: 0 }
      ], { duration: 900 + Math.random() * 300, delay: 120, easing: "cubic-bezier(.2,.6,.4,1)", fill: "both" })
        .finished.then(function () { sp.remove(); }, function () { sp.remove(); });
    }
  }

  function envelopeMarkup() {
    return (
      '<span class="hanger__ring"></span>' +
      '<span class="hanger__thread"></span>' +
      '<span class="hanger__env">' +
        '<span class="hanger__flap"></span>' +
        '<span class="hanger__sprig"></span>' +
        '<span class="hanger__seal"></span>' +
        '<span class="hanger__bow"></span>' +
      "</span>"
    );
  }

  function build(opts) {
    const svg = document.getElementById("treeSvg");
    const layer = document.getElementById("treeHangers");
    const content = window.GIFT_CONTENT;
    const letters = content.letters.slice(0, HANG.length);
    buildTree(svg, letters.length);
    const buttons = letters.map(function (letter, i) {
      const h = HANG[i];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hanger";
      b.style.left = (h.x / 400) * 100 + "%";
      b.style.top = (h.y / 600) * 100 + "%";
      b.style.setProperty("--len", h.len);
      b.style.setProperty("--sway", h.sway + "s");
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", "Захидал " + (i + 1) + ": " + letter.label + " — нээх");
      b.innerHTML = envelopeMarkup();
      b.addEventListener("click", function () {
        // a small tug on the thread before the envelope lifts away
        if (b.classList.contains("is-tugged")) return;
        // the page may answer first (a passcode, or nothing while the sky is busy)
        if (opts.onLetterTap && opts.onLetterTap(i, b) === false) return;
        b.classList.add("is-tugged");
        setTimeout(function () {
          b.classList.remove("is-tugged");
          opts.onLetter(i, b);
        }, reduceMotion ? 0 : 200);
      });
      layer.appendChild(b);
      return b;
    });

    const s = document.createElement("button");
    s.type = "button";
    s.className = "hanger hanger--secret";
    s.style.left = (SECRET.x / 400) * 100 + "%";
    s.style.top = (SECRET.y / 600) * 100 + "%";
    s.style.setProperty("--len", SECRET.len);
    s.style.setProperty("--sway", "6.4s");
    s.setAttribute("aria-label", "Жижигхэн цагтай чимэглэл");
    // a tiny gold pocket watch, stopped at five to midnight
    s.innerHTML =
      '<span class="hanger__thread"></span>' +
      '<span class="secret-clock__wrap">' +
      // a warm halo (when every letter has been read) and a passing glint,
      // both kept off the drawing so they don't repaint it
      '<span class="secret-clock__halo" aria-hidden="true"></span>' +
      '<svg class="secret-clock" viewBox="0 0 30 36" aria-hidden="true">' +
        '<circle cx="15" cy="3.2" r="2.2" fill="none" stroke="#D6B98D" stroke-width="1.1"/>' +
        '<rect x="12.8" y="5" width="4.4" height="3.4" rx="1" fill="#B9A07A"/>' +
        '<circle cx="15" cy="21" r="12.5" fill="url(#bGold)"/>' +
        '<circle cx="15" cy="21" r="9.6" fill="#F3E7DA" stroke="#8F7350" stroke-width=".6"/>' +
        '<path d="M15 12.6v1.6M15 27.8v1.6M6.6 21h1.6M21.8 21h1.6" stroke="#7A5A2E" stroke-width=".9" stroke-linecap="round"/>' +
        '<line class="secret-clock__hour" x1="15" y1="21" x2="15" y2="16" stroke="#3A2228" stroke-width="1.4" stroke-linecap="round"/>' +
        '<line class="secret-clock__min" x1="15" y1="21" x2="15" y2="13.6" stroke="#3A2228" stroke-width=".9" stroke-linecap="round"/>' +
        '<circle cx="15" cy="21" r="1" fill="#67313B"/>' +
        '<ellipse cx="9.6" cy="14.6" rx="2.6" ry="1.4" fill="#fff" opacity=".55" transform="rotate(-40 9.6 14.6)"/>' +
      "</svg>" +
      '<span class="secret-clock__glint" aria-hidden="true"></span>' +
      "</span>";
    s.addEventListener("click", function () { opts.onSecret(s); });
    layer.appendChild(s);

    // gifts under the tree: just for fun, a little hop when tapped
    const giftEls = svg.parentNode.querySelectorAll(".tree-gift");
    GIFTS.forEach(function (g, k) {
      const hit = document.createElement("span");
      hit.className = "gift-hit";
      hit.setAttribute("aria-hidden", "true");
      hit.style.left = (g.x / 4) + "%";
      hit.style.top = (g.y / 6) + "%";
      hit.style.width = (g.w / 4) + "%";
      hit.style.height = (g.h / 6) + "%";
      hit.addEventListener("click", function (e) { if (giftEls[k]) giftHop(giftEls[k], hit, e); });
      layer.appendChild(hit);
    });

    // the star on top: starts the fireworks
    const star = document.createElement("button");
    star.type = "button";
    star.className = "star-btn";
    star.setAttribute("aria-label", "Од: салют буудуулах");
    star.addEventListener("click", function () { opts.onStar && opts.onStar(star); });
    layer.appendChild(star);

    return {
      buttons: buttons,
      count: letters.length,
      markRead: function (i) { buttons[i] && buttons[i].classList.add("is-read"); }
    };
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  window.Tree = { build: build, escapeHtml: escapeHtml };
})();

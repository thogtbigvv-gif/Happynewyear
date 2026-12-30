/*
 * A small stack of old instant photographs inside a letter.
 * The front one can be dragged aside with a finger or the mouse: let go
 * far enough and it swings out and slides to the back of the stack, the
 * next one coming forward; let go too soon and it settles back. Tap it to
 * look at it closer. The photos are set in js/content.js (`photos`).
 */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE_SETTLE = "cubic-bezier(.22, 1, .36, 1)";   // long, soft landing
  const EASE_TUCK = "cubic-bezier(.45, 0, .25, 1)";     // gentle in and out

  // a fixed little scatter, so the stack looks the same each time it's opened
  const SCATTER = [
    { r: -2.2, x: -4, y: 0 }, { r: 4.1, x: 7, y: 4 }, { r: -5.6, x: -9, y: 7 },
    { r: 2.9, x: 10, y: 9 }, { r: -3.4, x: -6, y: 12 }, { r: 6.2, x: 8, y: 14 }
  ];
  const TAPE = [-4, 3, -2, 5, -5, 2];
  const TINTS = ["#F2E7D3", "#EFE2CB", "#F3E9D8", "#EEDFC6", "#F1E5CF", "#ECDDC3"];


  // a frame edge that is not quite straight, like old card stock
  function roughEdge(seed) {
    let s = seed * 9301 + 49297;
    const rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pts = [], N = 9;
    const j = function () { return (rnd() * 0.2).toFixed(2); };
    for (let k = 0; k < N; k++) pts.push((k * 100 / N).toFixed(1) + "% " + j() + "%");
    for (let k = 0; k < N; k++) pts.push((100 - j()) + "% " + (k * 100 / N).toFixed(1) + "%");
    for (let k = N; k > 0; k--) pts.push((k * 100 / N).toFixed(1) + "% " + (100 - j()) + "%");
    for (let k = N; k > 0; k--) pts.push(j() + "% " + (k * 100 / N).toFixed(1) + "%");
    return "polygon(" + pts.join(",") + ")";
  }

  function photoHtml(p, k, esc) {
    const img = p.src
      ? '<img src="' + esc(p.src) + '" alt="' + esc(p.alt || "") + '" draggable="false" decoding="async">'
      : '<span class="pola__empty">[Зураг ' + (k + 1) + "]</span>";
    return '<span class="pola__shade"></span>' +
      '<span class="pola__paper' + (p.caption ? " has-caption" : "") + '" style="background-color:' + TINTS[k % TINTS.length] + ";clip-path:" + roughEdge(k + 3) + '">' +
      '<span class="pola__photo">' + img + '<span class="pola__develop"></span><span class="pola__gloss"></span></span>' +
      '<span class="pola__mark"></span>' +
      '<span class="pola__caption">' + esc(p.caption || "") + "</span>" +
      "</span>" +
      // a strip of old paper tape holding it to the next page
      '<span class="pola__tape" style="--tr:' + TAPE[k % TAPE.length] + 'deg;--tx:' + (k % 2 ? 8 : -6) + '%"></span>';
  }

  let hinted = false;      // the turning hint plays once per visit
  function mount(host, photos, overlayHost) {
    const esc = window.Tree.escapeHtml;
    const list = (photos || []).filter(Boolean).slice(0, 8);
    const n = list.length;
    host.innerHTML =
      '<div class="polas" role="group" aria-roledescription="зургийн цомог" aria-label="Зургууд">' +
        '<div class="polas__stack"></div>' +
        '<div class="polas__nav">' +
          '<button class="polas__btn" type="button" data-dir="-1" aria-label="Өмнөх зураг">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
          '<span class="polas__count" aria-live="polite"></span>' +
          '<button class="polas__btn" type="button" data-dir="1" aria-label="Дараагийн зураг">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        "</div>" +
      "</div>";
    const root = host.firstChild;
    const stack = root.querySelector(".polas__stack");
    const count = root.querySelector(".polas__count");
    const prevBtn = root.querySelector('[data-dir="-1"]');
    const nextBtn = root.querySelector('[data-dir="1"]');

    const cards = list.map(function (p, k) {
      const c = document.createElement("div");
      c.className = "pola";
      c.innerHTML = photoHtml(p, k, esc);
      stack.appendChild(c);
      return c;
    });

    let i = 0, busy = false, zoom = null;
    // a small random lie for each photo, drawn again whenever it is put back,
    // so the stack never settles into the same neat fan twice
    const jit = cards.map(function () { return lie(); });
    function lie() { return { x: (Math.random() - 0.5) * 9, y: (Math.random() - 0.5) * 6, r: (Math.random() - 0.5) * 5, f: (Math.random() - 0.5) * 1.4 }; }

    // where a photo lies when it is `slot` places from the front
    function slotTransform(k, slot, extra) {
      const s = SCATTER[k % SCATTER.length], j = jit[k];
      const d = Math.min(slot, 4);
      if (d === 0) {
        const x = extra ? extra.x : 0, lift = extra ? extra.lift : 0, rot = extra ? extra.rot : 0;
        // `turn` tips the photo away in depth, as a hand turns it aside
        const turn = extra && extra.turn ? " rotateY(" + extra.turn.toFixed(1) + "deg)" : "";
        const sc = extra && extra.scale ? " scale(" + extra.scale.toFixed(3) + ")" : "";
        return "perspective(1100px) translate(" + x.toFixed(1) + "px," + (-lift).toFixed(1) + "px) rotate(" + (s.r * 0.35 + j.f + rot).toFixed(2) + "deg)" + turn + sc;
      }
      // further back: a little smaller, and fanned out more, so the edges show
      return "perspective(1100px) translate(" + (s.x * (1 + d * 0.45) + j.x).toFixed(1) + "px," + (s.y * 0.4 + d * 3 + j.y).toFixed(1) + "px) rotate(" + (s.r * (1.15 + d * 0.2) + j.r).toFixed(2) + "deg) scale(" + (1 - d * 0.04).toFixed(3) + ")";
    }
    function slotOf(k) { return (k - i + n) % n; }

    // move to a new place from wherever it is now, even mid-way
    function glide(el, to, dur, easing, delay) {
      const from = getComputedStyle(el).transform;
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.style.transform = to;
      if (reduceMotion || !dur) return Promise.resolve();
      return el.animate([{ transform: from }, { transform: to }], { duration: dur, easing: easing, delay: delay || 0, fill: "backwards" })
        .finished.catch(function () {});
    }

    function develop(c) { if (!c.dataset.seen) { c.dataset.seen = "1"; c.classList.add("is-developing"); } }
    // which photo is in front (for taps, the keyboard and screen readers)
    // changes at once, not when the motion ends
    function roles() {
      cards.forEach(function (c, k) {
        const slot = slotOf(k);
        c.style.setProperty("--depth", String(Math.min(slot, 4)));
        c.classList.toggle("is-front", slot === 0);
        c.setAttribute("aria-hidden", slot === 0 ? "false" : "true");
        if (slot === 0) {
          // the first time a photo reaches the front it develops, like an instant print
          develop(c);
          c.tabIndex = 0;
          c.setAttribute("role", "button");
          c.setAttribute("aria-label", "Зураг " + (k + 1) + ", томруулж харах");
        } else {
          c.removeAttribute("tabindex");
          c.removeAttribute("role");
          c.removeAttribute("aria-label");
        }
      });
    }
    function arrange(skip, dur) {
      roles();
      cards.forEach(function (c, k) {
        const slot = slotOf(k);
        c.style.zIndex = String(n - slot);
        if (c !== skip) glide(c, slotTransform(k, slot), dur, EASE_SETTLE);
      });
      ui();
    }
    // the counter and the arrows follow at once, not after the motion
    function ui() {
      count.textContent = "Зураг " + (i + 1) + " / " + n;
      prevBtn.disabled = i === 0;
      nextBtn.disabled = i === n - 1;
    }

    // the front photo swings out to one side, then tucks in at the back
    async function forward(dir, fromX, vel) {
      if (busy || i >= n - 1) return;
      busy = true;
      const card = cards[i], k = i, W = stack.offsetWidth;
      const speed = Math.min(2.2, Math.abs(vel || 0));   // px per ms at release
      i++;
      ui();
      const focused = card.contains(document.activeElement);
      roles();
      card.classList.remove("is-front");
      if (focused) cards[i].focus({ preventScroll: true });
      if (reduceMotion) {
        arrange(null, 0);
        card.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 220 });
        busy = false;
        return;
      }
      // a harder flick carries it further and faster, then it slows by itself
      const reach = W * (0.88 + speed * 0.12);
      const out = slotTransform(k, 0, { x: dir * reach, lift: 20 + speed * 6, rot: dir * (13 + speed * 3), turn: -dir * 24, scale: 1.03 });
      card.style.zIndex = String(n + 1);   // stays on top while it swings out
      card.classList.remove("is-front");
      card.classList.add("is-flying");
      // the next photo is lifted a little toward the viewer and set down in
      // front; the rest shuffle up one after another, not all at once
      cards.forEach(function (c, j) {
        if (c === card) return;
        const sl = slotOf(j);
        c.style.zIndex = String(n - sl);
        if (sl === 0) {
          const from = getComputedStyle(c).transform;
          c.getAnimations().forEach(function (a) { a.cancel(); });
          c.style.transform = slotTransform(j, 0);
          c.animate([
            { transform: from },
            { transform: slotTransform(j, 0, { x: -dir * 4, lift: 10, rot: -dir * 1.5, turn: dir * 6, scale: 1.035 }), offset: 0.45 },
            { transform: slotTransform(j, 0) }
          ], { duration: 760, easing: "cubic-bezier(.3, .6, .3, 1)" });
        } else {
          glide(c, slotTransform(j, sl), 640, EASE_SETTLE, sl * 45);
        }
      });
      const far = Math.abs(fromX || 0) / reach;
      await glide(card, out, Math.max(190, (340 - speed * 70) * (1 - far * 0.45)), "cubic-bezier(.15, .7, .3, 1)");
      card.style.zIndex = "0";
      jit[k] = lie();                       // it lands a little differently each time
      await glide(card, slotTransform(k, slotOf(k)), 560, EASE_TUCK);
      card.classList.remove("is-flying");
      arrange(null, 0);
      busy = false;
    }

    // the last photo put away comes out from the back and lands in front
    async function back() {
      if (busy || i <= 0) return;
      busy = true;
      i--;
      ui();
      const card = cards[i], W = stack.offsetWidth;
      const focused = cards[i + 1].contains(document.activeElement);
      roles();
      if (focused) card.focus({ preventScroll: true });
      if (reduceMotion) { arrange(null, 0); busy = false; return; }
      cards.forEach(function (c, j) { if (c !== card) glide(c, slotTransform(j, slotOf(j)), 640, EASE_SETTLE, (slotOf(j) - 1) * 40); });
      card.classList.add("is-flying");
      await glide(card, slotTransform(i, 0, { x: -W * 0.9, lift: 20, rot: -14, turn: 24, scale: 1.03 }), 340, EASE_TUCK);
      card.style.zIndex = String(n + 1);
      await glide(card, slotTransform(i, 0), 600, EASE_SETTLE);
      card.classList.remove("is-flying");
      arrange(null, 0);
      busy = false;
    }

    // ── dragging the front photo ──
    let drag = null;
    function setDrag(x) {
      const W = stack.offsetWidth;
      const card = cards[i];
      // past the last photo the stack only gives a little, like a held hand
      const atEnd = i === n - 1;
      const dx = atEnd ? x * 0.3 : x;
      const rot = Math.max(-14, Math.min(14, dx * 0.07));
      card.style.transform = slotTransform(i, 0, { x: dx, lift: 4 + Math.min(14, Math.abs(dx) * 0.05), rot: rot, turn: Math.max(-16, Math.min(16, -dx * 0.06)), scale: 1.02 });
      // the next photo rises a little as the front one moves away
      if (!atEnd) {
        const p = Math.min(1, Math.abs(dx) / (W * 0.6));
        const nx = cards[i + 1];
        const a = slotTransform(i + 1, 1);
        nx.style.transform = a + " translateY(" + (-4 * p).toFixed(1) + "px) scale(" + (1 + 0.04 * p).toFixed(3) + ")";
      }
      return dx;
    }
    stack.addEventListener("pointerdown", function (e) {
      const card = e.target.closest(".pola");
      if (!card || card !== cards[i] || busy || zoom || drag || (e.button && e.button !== 0)) return;
      card.getAnimations().forEach(function (a) { a.cancel(); });
      if (cards[i + 1]) cards[i + 1].getAnimations().forEach(function (a) { a.cancel(); });
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), x: 0, moved: false, hist: [[performance.now(), e.clientX]], card: card };
      card.setPointerCapture(e.pointerId);
      card.classList.add("is-held");
    });
    stack.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) < 6 && Math.abs(e.clientY - drag.y0) < 6) return;
      drag.moved = true;
      e.preventDefault();
      drag.x = dx;
      drag.hist.push([performance.now(), e.clientX]);
      if (drag.hist.length > 6) drag.hist.shift();
      if (!drag.raf) drag.raf = requestAnimationFrame(function () { if (drag) { drag.raf = 0; drag.shown = setDrag(drag.x); } });
    });
    function release(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      cancelAnimationFrame(d.raf);
      d.card.classList.remove("is-held");
      if (!d.moved) {
        if (!cancelled && performance.now() - d.t0 < 500) openZoom();
        return;
      }
      const W = stack.offsetWidth;
      const h = d.hist, a = h[0], b = h[h.length - 1];
      const v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]);   // px per ms
      const far = Math.abs(d.x) > Math.min(110, W * 0.32);
      const flung = Math.abs(v) > 0.5 && Math.sign(v) === Math.sign(d.x) && Math.abs(d.x) > 24;
      if (!cancelled && i < n - 1 && (far || flung)) {
        forward(Math.sign(d.x) || 1, d.shown || d.x, v);
      } else {
        // not far enough: it settles back where it was
        // a soft spring back: a touch past centre, then at rest
        const kick = -Math.sign(d.x) * Math.min(6, Math.abs(d.x) * 0.06);
        d.card.getAnimations().forEach(function (a) { a.cancel(); });
        const from = getComputedStyle(d.card).transform;
        d.card.style.transform = slotTransform(i, 0);
        if (!reduceMotion) d.card.animate([
          { transform: from },
          { transform: slotTransform(i, 0, { x: kick, lift: 1, rot: kick * 0.15 }), offset: 0.6 },
          { transform: slotTransform(i, 0) }
        ], { duration: 640, easing: "cubic-bezier(.25, .8, .35, 1)" });
        if (cards[i + 1]) glide(cards[i + 1], slotTransform(i + 1, 1), 520, EASE_SETTLE);
      }
    }
    stack.addEventListener("pointerup", function (e) { release(e, false); });
    stack.addEventListener("pointercancel", function (e) { release(e, true); });
    // no native image dragging or long-press menu on the photos
    stack.addEventListener("dragstart", function (e) { e.preventDefault(); });
    stack.addEventListener("contextmenu", function (e) { if (e.target.closest(".pola")) e.preventDefault(); });

    prevBtn.addEventListener("click", back);
    nextBtn.addEventListener("click", function () { forward(1, 0); });
    root.addEventListener("keydown", function (e) {
      if (zoom) return;
      if (e.key === "ArrowRight") { e.preventDefault(); forward(1, 0); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
      else if ((e.key === "Enter" || e.key === " ") && e.target === cards[i]) { e.preventDefault(); openZoom(); }
    });

    // ── looking closer ──
    function openZoom() {
      if (zoom || busy) return;
      const card = cards[i];
      const el = document.createElement("div");
      el.className = "pola-zoom";
      el.innerHTML =
        '<div class="pola-zoom__backdrop" data-zoom-close></div>' +
        '<div class="pola pola--big">' + photoHtml(list[i], i, esc) + "</div>" +
        '<button class="pola-zoom__close" type="button" data-zoom-close aria-label="Хаах">' +
          '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>';
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "Зураг " + (i + 1));
      overlayHost.appendChild(el);
      const big = el.querySelector(".pola--big");
      // Enlarged, the photo is shown whole, in its own shape, as a print
      // with a narrow border: the stack crops every photo to a square.
      const img = card.querySelector("img");
      if (img && img.naturalWidth) {
        const ar = img.naturalWidth / img.naturalHeight;
        const capH = list[i].caption ? 0.16 : 0.1;     // the border under the photo
        // the overlay keeps 24 px on each side: wider, the grid would push it right
        const w = Math.min(window.innerWidth - 48, 620, (window.innerHeight - 150) / (0.92 / ar + 0.04 + capH));
        big.classList.add("pola--print");
        big.style.setProperty("--ar", ar.toFixed(4));
        big.style.setProperty("--cap", capH);
        big.style.width = w.toFixed(0) + "px";
      }
      zoom = { el: el, big: big, card: card, k: i, closing: false };
      const from = flight(card, big);
      card.style.visibility = "hidden";
      el.querySelector(".pola-zoom__close").focus({ preventScroll: true });
      el.addEventListener("click", function (e) { if (e.target.closest("[data-zoom-close]")) closeZoom(); });
      if (reduceMotion) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return; }
      // the photo is drawn up toward the viewer: it lifts, grows past its
      // place by a hair and settles, while the room dims behind it
      el.querySelector(".pola-zoom__backdrop").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, easing: "cubic-bezier(.3, 0, .3, 1)" });
      el.querySelector(".pola-zoom__close").animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 760 });
      big.animate([
        { transform: from },
        { transform: "translateY(-6px) scale(1.012)", offset: 0.72 },
        { transform: "none" }
      ], { duration: 780, easing: "cubic-bezier(.2, .75, .3, 1)" });
    }
    // the transform that puts the big photo exactly over the small one
    function flight(card, big) {
      const a = card.getBoundingClientRect(), b = big.getBoundingClientRect();
      const s = card.offsetWidth / big.offsetWidth;
      const r = SCATTER[zoom.k % SCATTER.length].r * 0.35 + jit[zoom.k].f;
      return "translate(" + ((a.left + a.width / 2) - (b.left + b.width / 2)).toFixed(1) + "px," +
        ((a.top + a.height / 2) - (b.top + b.height / 2)).toFixed(1) + "px) rotate(" + r + "deg) scale(" + s.toFixed(4) + ")";
    }
    async function closeZoom(instant) {
      if (!zoom || zoom.closing) return;
      const z = zoom;
      z.closing = true;
      if (!instant && !reduceMotion) {
        const to = flight(z.card, z.big);
        z.el.querySelector(".pola-zoom__close").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
        z.el.querySelector(".pola-zoom__backdrop").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, easing: "cubic-bezier(.4, 0, .6, 1)", fill: "forwards" });
        await z.big.animate([
          { transform: "none" },
          { transform: "translateY(-4px) scale(1.008)", offset: 0.18 },
          { transform: to }
        ], { duration: 600, easing: "cubic-bezier(.5, 0, .25, 1)", fill: "forwards" }).finished.catch(function () {});
      } else if (!instant) {
        await z.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished.catch(function () {});
      }
      z.card.style.visibility = "";
      z.el.remove();
      zoom = null;
      if (!instant) z.card.focus({ preventScroll: true });
    }

    arrange(null, 0);
    // Once, a little after the first photo has developed, it is lifted aside
    // a touch and set back, showing the one beneath: the photos can be turned.
    let hintTimer = 0;
    if (!reduceMotion && n > 1 && !hinted) {
      hintTimer = setTimeout(function () {
        if (busy || drag || zoom || i !== 0 || !document.body.contains(stack)) return;
        hinted = true;
        const c = cards[0], nx = cards[1];
        c.animate([
          { transform: slotTransform(0, 0) },
          { transform: slotTransform(0, 0, { x: -34, lift: 8, rot: -4, turn: 6, scale: 1.015 }), offset: 0.42 },
          { transform: slotTransform(0, 0, { x: 3, lift: 0, rot: 0.4 }), offset: 0.8 },
          { transform: slotTransform(0, 0) }
        ], { duration: 1500, easing: "cubic-bezier(.45, 0, .3, 1)" });
        nx.animate([
          { transform: slotTransform(1, 1) },
          { transform: slotTransform(1, 1) + " translateY(-3px) scale(1.02)", offset: 0.42 },
          { transform: slotTransform(1, 1) }
        ], { duration: 1500, easing: "cubic-bezier(.45, 0, .3, 1)" });
      }, 3600);
    }
    stack.addEventListener("pointerdown", function () { clearTimeout(hintTimer); }, true);
    // the first photo develops once the letter has come out of its envelope
    if (cards[0]) { cards[0].style.setProperty("--dd", "1.45s"); cards[0].style.setProperty("--gd", "1.3s"); }
    if (!reduceMotion) {
      // the photos settle into a stack as the letter opens
      cards.forEach(function (c, k) {
        c.animate([{ transform: "translate(0, 12px) rotate(0deg) scale(.96)", opacity: 0 }, { transform: c.style.transform, opacity: 1 }],
          { duration: 700, delay: 260 + (n - 1 - k) * 60, easing: EASE_SETTLE, fill: "backwards" });
      });
    }

    return {
      // the letter's own keys: Esc and Tab belong to the enlarged photo while it is open
      key: function (e) {
        // once the photo is already going back, a second Esc closes the letter
        if (!zoom || zoom.closing) return false;
        if (e.key === "Escape") { e.preventDefault(); closeZoom(); return true; }
        if (e.key === "Tab") { e.preventDefault(); zoom.el.querySelector(".pola-zoom__close").focus(); return true; }
        return false;
      },
      destroy: function () { clearTimeout(hintTimer); closeZoom(true); }
    };
  }

  window.Polaroids = { mount: mount };
})();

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

  // Every photo is fetched and decoded before it is needed (once the room is
  // quiet), so nothing has to be unpacked while a card is moving. Each also
  // leaves a tiny, soft copy of itself: stretched over the print it looks out
  // of focus, and fading it away brings the photo into focus. Only opacity
  // changes, never a blur filter, so it stays smooth on a phone.
  const prints = {};
  function print(src) {
    if (prints[src]) return prints[src];
    const img = new Image();
    img.src = src;
    const loaded = img.decode ? img.decode() : new Promise(function (ok, no) { img.onload = ok; img.onerror = no; });
    prints[src] = loaded.then(function () {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
      // halve it step by step: one big jump would leave hard, blocky colours
      let from = img, fx = sx, fy = sy, fs = side, c = null;
      for (let s = 320; s >= 20; s /= 2) {
        c = document.createElement("canvas");
        c.width = c.height = s;
        c.getContext("2d").drawImage(from, fx, fy, fs, fs, 0, 0, s, s);
        from = c; fx = fy = 0; fs = s;
      }
      // the same old-print colours the photo has in css/style.css (sepia .22,
      // saturate .86, contrast .94, brightness 1.02), worked out once here
      const g = c.getContext("2d");
      try {
        const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
        for (let q = 0; q < d.length; q += 4) {
          const R = d[q], G = d[q + 1], B = d[q + 2], m = 0.22;
          let a = [
            R + m * (0.393 * R + 0.769 * G + 0.189 * B - R),
            G + m * (0.349 * R + 0.686 * G + 0.168 * B - G),
            B + m * (0.272 * R + 0.534 * G + 0.131 * B - B)
          ];
          const l = 0.213 * a[0] + 0.715 * a[1] + 0.072 * a[2];
          a = a.map(function (v) { return ((l + (v - l) * 0.86 - 127.5) * 0.94 + 127.5) * 1.02; });
          d[q] = a[0]; d[q + 1] = a[1]; d[q + 2] = a[2];
        }
        g.putImageData(px, 0, 0);
      } catch (e) { /* opened straight from a folder: the plain colours will do */ }
      return { img: img, soft: c };     // holding the image keeps it decoded
    }).catch(function () { delete prints[src]; return null; });
    return prints[src];
  }
  async function preload(list) {
    for (const p of list || []) if (p && p.src) await print(p.src);
  }

  function photoHtml(p, k, esc, big) {
    const img = p.src
      ? '<img src="' + esc(p.src) + '" alt="' + esc(p.alt || "") + '" draggable="false" decoding="' + (big ? "sync" : "async") + '">'
      : '<span class="pola__empty">[Зураг ' + (k + 1) + "]</span>";
    // the ragged edge is cut from the card alone: the photo lies on top of it,
    // so nothing that moves or fades has to be cut out again on every frame
    return '<span class="pola__hold' + (p.caption ? " has-caption" : "") + '"><span class="pola__shade"></span>' +
      '<span class="pola__paper" style="background-color:' + TINTS[k % TINTS.length] + ";clip-path:" + roughEdge(k + 3) + '"></span>' +
      '<span class="pola__photo">' + img + '<span class="pola__soft"></span><span class="pola__develop"></span><span class="pola__gloss"></span></span>' +
      '<span class="pola__mark"></span>' +
      '<span class="pola__caption">' + esc(p.caption || "") + "</span>" +
      // a strip of old paper tape holding it to the next page
      '<span class="pola__tape" style="--tr:' + TAPE[k % TAPE.length] + 'deg;--tx:' + (k % 2 ? 8 : -6) + '%"></span></span>';
  }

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
      // a print that hasn't been looked at yet is still undeveloped
      if (p.src && !reduceMotion) {
        c.classList.add("is-raw");
        print(p.src).then(function (pr) {
          if (pr && c.classList.contains("is-raw")) {
            const soft = document.createElement("canvas");
            soft.width = soft.height = pr.soft.width;
            soft.getContext("2d").drawImage(pr.soft, 0, 0);
            c.querySelector(".pola__soft").appendChild(soft);
          }
        });
      }
      stack.appendChild(c);
      return c;
    });

    let i = 0, busy = false, zoom = null, queued = null, gone = false;

    // the first time a photo reaches the front it develops, like an instant
    // print; it waits for the picture itself if that is still on its way
    function develop(k) {
      const c = cards[k];
      if (!c.classList.contains("is-raw") || c.dataset.seen) return;
      c.dataset.seen = "1";
      print(list[k].src).then(function () {
        if (gone) return;
        c.classList.add("is-developing");
        c.querySelector(".pola__develop").addEventListener("animationend", function () {
          // done: the two veils are taken off, leaving just the photo
          c.classList.remove("is-raw", "is-developing");
        }, { once: true });
      });
    }
    // one tap made while a photo is still moving is kept, not lost
    function rest() {
      busy = false;
      const next = queued;
      queued = null;
      if (next && !gone && !zoom) next();
    }

    // where a photo lies when it is `slot` places from the front
    function slotTransform(k, slot, extra) {
      const s = SCATTER[k % SCATTER.length];
      const d = Math.min(slot, 4);
      if (d === 0) {
        const x = extra ? extra.x : 0, lift = extra ? extra.lift : 0, rot = extra ? extra.rot : 0;
        return "translate(" + x.toFixed(1) + "px," + (-lift).toFixed(1) + "px) rotate(" + (s.r * 0.35 + rot).toFixed(2) + "deg)";
      }
      // further back: a little smaller, and fanned out more, so the edges show
      return "translate(" + (s.x * (1 + d * 0.45)).toFixed(1) + "px," + (s.y * 0.4 + d * 3).toFixed(1) + "px) rotate(" + (s.r * (1.15 + d * 0.2)).toFixed(2) + "deg) scale(" + (1 - d * 0.04).toFixed(3) + ")";
    }
    function slotOf(k) { return (k - i + n) % n; }

    // move to a new place from wherever it is now, even mid-way
    function glide(el, to, dur, easing) {
      const from = getComputedStyle(el).transform;
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.style.transform = to;
      if (reduceMotion || !dur) return Promise.resolve();
      return el.animate([{ transform: from }, { transform: to }], { duration: dur, easing: easing })
        .finished.catch(function () {});
    }

    function arrange(skip, dur) {
      cards.forEach(function (c, k) {
        const slot = slotOf(k);
        c.style.zIndex = String(n - slot);
        c.classList.toggle("is-front", slot === 0);
        c.setAttribute("aria-hidden", slot === 0 ? "false" : "true");
        if (slot === 0) {
          develop(k);
          c.tabIndex = 0;
          c.setAttribute("role", "button");
          c.setAttribute("aria-label", "Зураг " + (k + 1) + ", томруулж харах");
        } else {
          c.removeAttribute("tabindex");
          c.removeAttribute("role");
          c.removeAttribute("aria-label");
        }
        if (c !== skip) glide(c, slotTransform(k, slot), dur, EASE_SETTLE);
      });
      ui();
    }
    // the counter and the arrows follow at once, not after the motion
    function ui() {
      count.textContent = "Зураг " + (i + 1) + " / " + n;
      const a = document.activeElement;
      prevBtn.disabled = i === 0;
      nextBtn.disabled = i === n - 1;
      // an arrow that goes to rest hands the focus to the photo, so the
      // keyboard keeps working
      if ((a === prevBtn && prevBtn.disabled) || (a === nextBtn && nextBtn.disabled)) {
        cards[i].tabIndex = 0;
        cards[i].focus({ preventScroll: true });
      }
      root.classList.toggle("is-last", i === n - 1);
    }

    // the front photo swings out to one side, then tucks in at the back
    async function forward(dir, fromX) {
      if (busy) { queued = function () { forward(1, 0); }; return; }
      if (i >= n - 1) return;
      busy = true;
      const card = cards[i], k = i, W = stack.offsetWidth;
      i++;
      ui();
      if (reduceMotion) {
        arrange(null, 0);
        card.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 220 });
        rest();
        return;
      }
      const out = slotTransform(k, 0, { x: dir * W * 0.92, lift: 18, rot: dir * 15 });
      card.style.zIndex = String(n + 1);   // stays on top while it swings out
      // let go of the float from where it is, so the card doesn't twitch
      const hold = card.querySelector(".pola__hold"), at = getComputedStyle(hold).transform;
      card.classList.remove("is-front");
      if (at !== "none") hold.animate([{ transform: at }, { transform: "none" }], { duration: 400, easing: "ease-out" });
      develop(i);
      // the others move up while it is out
      cards.forEach(function (c, j) { if (c !== card) { c.style.zIndex = String(n - slotOf(j)); glide(c, slotTransform(j, slotOf(j)), 620, EASE_SETTLE); } });
      const far = Math.abs(fromX || 0) / (W * 0.92);
      await glide(card, out, 300 * (1 - far * 0.5), "cubic-bezier(.25, .6, .35, 1)");
      card.style.zIndex = "0";
      await glide(card, slotTransform(k, slotOf(k)), 520, EASE_TUCK);
      arrange(null, 0);
      rest();
    }

    // the last photo put away comes out from the back and lands in front
    async function back() {
      if (busy) { queued = back; return; }
      if (i <= 0) return;
      busy = true;
      i--;
      ui();
      const card = cards[i], W = stack.offsetWidth;
      if (reduceMotion) { arrange(null, 0); rest(); return; }
      cards.forEach(function (c, j) { if (c !== card) glide(c, slotTransform(j, slotOf(j)), 620, EASE_SETTLE); });
      await glide(card, slotTransform(i, 0, { x: -W * 0.92, lift: 18, rot: -15 }), 320, EASE_TUCK);
      card.style.zIndex = String(n + 1);
      await glide(card, slotTransform(i, 0), 520, EASE_SETTLE);
      arrange(null, 0);
      rest();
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
      card.style.transform = slotTransform(i, 0, { x: dx, lift: Math.min(14, Math.abs(dx) * 0.05), rot: rot });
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
      if (!card || card !== cards[i] || busy || zoom || (e.button && e.button !== 0)) return;
      card.getAnimations().forEach(function (a) { a.cancel(); });
      if (cards[i + 1]) cards[i + 1].getAnimations().forEach(function (a) { a.cancel(); });
      queued = null;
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
        forward(Math.sign(d.x) || 1, d.shown || d.x);
      } else {
        // not far enough: it settles back where it was
        glide(d.card, slotTransform(i, 0), 520, EASE_SETTLE);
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
        '<div class="pola pola--big">' + photoHtml(list[i], i, esc, true) + "</div>" +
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
      el.querySelector(".pola-zoom__backdrop").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
      el.querySelector(".pola-zoom__close").animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 560 });
      big.animate([{ transform: from }, { transform: "none" }], { duration: 560, easing: EASE_SETTLE });
    }
    // the transform that puts the big photo exactly over the small one
    function flight(card, big) {
      const a = card.getBoundingClientRect(), b = big.getBoundingClientRect();
      const s = card.offsetWidth / big.offsetWidth;
      const r = SCATTER[zoom.k % SCATTER.length].r * 0.35;
      return "translate(" + ((a.left + a.width / 2) - (b.left + b.width / 2)).toFixed(1) + "px," +
        ((a.top + a.height / 2) - (b.top + b.height / 2)).toFixed(1) + "px) rotate(" + r + "deg) scale(" + s.toFixed(4) + ")";
    }
    async function closeZoom(instant) {
      if (!zoom) return;
      const z = zoom;
      if (z.closing) { if (instant) { z.el.remove(); zoom = null; } return; }
      z.closing = true;
      if (!instant && !reduceMotion) {
        const to = flight(z.card, z.big);
        z.el.querySelector(".pola-zoom__close").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
        z.el.querySelector(".pola-zoom__backdrop").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-in", fill: "forwards" });
        await z.big.animate([{ transform: "none" }, { transform: to }], { duration: 440, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).finished.catch(function () {});
      } else if (!instant) {
        await z.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished.catch(function () {});
      }
      if (zoom !== z) return;           // the letter was put away meanwhile
      z.card.style.visibility = "";
      z.el.remove();
      zoom = null;
      if (!instant) z.card.focus({ preventScroll: true });
    }

    arrange(null, 0);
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
        if (!zoom) return false;
        if (e.key === "Escape") { e.preventDefault(); closeZoom(); return true; }
        if (e.key === "Tab") { e.preventDefault(); zoom.el.querySelector(".pola-zoom__close").focus(); return true; }
        return false;
      },
      destroy: function () { gone = true; queued = null; drag = null; closeZoom(true); }
    };
  }

  window.Polaroids = { mount: mount, preload: preload };
})();

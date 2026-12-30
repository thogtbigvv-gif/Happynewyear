/*
 * A photo postcard inside a letter: the photograph on one side, a written
 * message on the other. It is one object with two faces, turned freely in
 * space with a finger or the mouse. Let go and it carries on a little,
 * slows down and stays the way it was left. The photograph and the words are
 * set in js/content.js (`postcard`, `greeting`, `body`, `signature`, `date`).
 */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PER_PX = 0.5;          // degrees of turn for each pixel dragged
  const COAST = 420;           // ms: how quickly a spin dies away

  // ───────── orientation, kept as a quaternion [w, x, y, z] ─────────
  // (it has no "stuck" angles, so any direction of drag keeps working however
  // far the card has already been turned)
  function axisAngle(x, y, z, deg) {
    const len = Math.hypot(x, y, z) || 1, h = (deg * Math.PI) / 360, s = Math.sin(h) / len;
    return [Math.cos(h), x * s, y * s, z * s];
  }
  function mul(a, b) {
    return [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
    ];
  }
  function unit(q) {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  function slerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }   // the short way round
    if (d > 0.9995) return unit([0, 1, 2, 3].map(function (k) { return a[k] + (b[k] - a[k]) * t; }));
    const th = Math.acos(d), s = Math.sin(th), p = Math.sin((1 - t) * th) / s, r = Math.sin(t * th) / s;
    return [0, 1, 2, 3].map(function (k) { return a[k] * p + b[k] * r; });
  }
  function matrix(q) {
    const w = q[0], x = q[1], y = q[2], z = q[3];
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
      2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
      2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)
    ];
  }

  function mount(host, L, overlayHost) {
    const esc = window.Tree.escapeHtml;
    const P = L.postcard || {};
    const body = (L.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    host.innerHTML =
      '<div class="pc">' +
        '<div class="pc__stage" tabindex="0" role="group" aria-roledescription="открытка" ' +
          'aria-label="Открытка. Сумаар эргүүлнэ, Enter дарж ар талыг нь үзнэ, Home дарж эхэнд нь буцаана.">' +
          '<span class="pc__shadow" aria-hidden="true"></span>' +
          '<div class="pc__float"><div class="pc__card">' +
            '<div class="pc__face pc__front">' +
              '<span class="pc__photo"></span>' +
              '<span class="pc__shine" aria-hidden="true"></span>' +
            "</div>" +
            '<div class="pc__face pc__back">' +
              '<div class="pc__write"><div class="pc__text">' +
                (L.greeting ? '<p class="pc__greeting">' + esc(L.greeting) + "</p>" : "") +
                body +
                (L.signoff || L.signature ? '<p class="pc__sign">' +
                  (L.signoff ? "<span>" + esc(L.signoff) + "</span> " : "") +
                  (L.signature ? '<span class="pc__name">' + esc(L.signature) + "</span>" : "") + "</p>" : "") +
              "</div></div>" +
              '<div class="pc__side">' +
                '<span class="pc__stamp" aria-hidden="true"><svg viewBox="-12 -12 24 24"><path d="M0-9C1-2.5 2.5-1 9 0 2.5 1 1 2.5 0 9-1 2.5-2.5 1-9 0-2.5-1-1-2.5 0-9Z"/></svg></span>' +
                (L.date ? '<span class="pc__date">' + esc(L.date) + "</span>" : "") +
              "</div>" +
              '<span class="pc__shine" aria-hidden="true"></span>' +
            "</div>" +
            '<span class="pc__edge pc__edge--t" aria-hidden="true"></span><span class="pc__edge pc__edge--b" aria-hidden="true"></span>' +
            '<span class="pc__edge pc__edge--l" aria-hidden="true"></span><span class="pc__edge pc__edge--r" aria-hidden="true"></span>' +
          "</div></div>" +
        "</div>" +
        '<p class="pc__hint" aria-hidden="true">чирж эргүүлээрэй</p>' +
        '<button class="pc__reset" type="button" aria-label="Открыткыг эхний байрлалд нь буцаах">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12a6.5 6.5 0 1 0 2-4.7M7 3.5v4.2h4.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      "</div>";

    const root = host.firstChild;
    const stage = root.querySelector(".pc__stage");
    const card = root.querySelector(".pc__card");
    const photo = root.querySelector(".pc__photo");
    const shadow = root.querySelector(".pc__shadow");
    const shines = root.querySelectorAll(".pc__shine");
    const write = root.querySelector(".pc__write");
    const text = root.querySelector(".pc__text");
    const reset = root.querySelector(".pc__reset");

    let q = [1, 0, 0, 0], drag = null, raf = 0, alive = true, ratio = 4 / 3, lastTap = 0;

    // ───────── the photograph ─────────
    function noPhoto() {
      photo.innerHTML = '<span class="pc__empty">[Открытканы зураг]<small>' + esc(P.src || "js/content.js → postcard.src") + "</small></span>";
    }
    if (P.src) {
      const img = new Image();
      img.alt = P.alt || "";
      img.draggable = false;
      img.decoding = "async";
      img.onload = function () {
        if (!alive) return;
        // the card takes the photograph's own shape, so nothing is stretched
        ratio = Math.max(0.6, Math.min(1.8, img.naturalWidth / img.naturalHeight));
        size();
      };
      img.onerror = function () { if (alive) noPhoto(); };
      img.src = P.src;
      photo.appendChild(img);
    } else noPhoto();

    // the card fits the screen; the writing is as large as the back allows
    function size() {
      const vw = window.innerWidth, vh = window.innerHeight;
      // a phone held sideways has little height: the hint steps aside there
      const under = vh < 500 ? 112 : 190;
      const w = Math.round(Math.max(220, Math.min(vw - 32, 600, (vh - under) * ratio)));
      root.style.setProperty("--w", w + "px");
      root.style.setProperty("--h", Math.round(w / ratio) + "px");
      root.classList.toggle("is-narrow", w < 440 || ratio < 1);
      fit();
    }
    function fit() {
      let f = Math.max(14, Math.min(19, parseFloat(root.style.getPropertyValue("--w")) / 26));
      text.style.fontSize = f + "px";
      write.classList.remove("is-long");
      // the reader may still be hidden while the letter opens: nothing to measure yet
      if (!write.clientHeight) return;
      while (f > 12.5 && text.scrollHeight > write.clientHeight) { f -= 0.5; text.style.fontSize = f + "px"; }
      // longer still: that side scrolls
      write.classList.toggle("is-long", text.scrollHeight > write.clientHeight + 1);
    }
    const sizeSoon = setTimeout(size, 60);
    if (document.fonts) document.fonts.ready.then(function () { if (alive) fit(); });
    window.addEventListener("resize", size);
    size();

    // ───────── drawing the card as it is turned ─────────
    function paint() {
      const m = matrix(q);
      card.style.transform = "matrix3d(" + [m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1]
        .map(function (v) { return v.toFixed(5); }).join(",") + ")";
      const front = m[8] >= 0;
      // only when the writing faces the reader squarely does up-and-down
      // belong to scrolling; at any other angle every drag turns the card
      stage.classList.toggle("is-reading-back", m[8] < -0.85);
      // the shadow is as wide as the card is seen, and the light slides over it
      const w = stage.offsetWidth || 1, h = stage.offsetHeight || 1;
      const seen = Math.min(1.15, Math.abs(m[0]) + Math.abs(m[1]) * (h / w));
      shadow.style.transform = "scaleX(" + Math.max(0.12, seen).toFixed(3) + ")";
      const nx = front ? m[2] : -m[2], ny = front ? m[5] : -m[5];
      const glare = Math.min(1, Math.hypot(nx, ny) * 1.6);
      shines.forEach(function (s) {
        s.style.opacity = (0.18 + glare * 0.65).toFixed(3);
        s.style.transform = "translate(" + (nx * 45).toFixed(1) + "%," + (ny * 30).toFixed(1) + "%)";
      });
    }
    function turn(ax, ay, az, deg) { q = unit(mul(axisAngle(ax, ay, az, deg), q)); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function glideTo(target, dur) {
      stop();
      if (reduceMotion || !dur) { q = target; paint(); return; }
      const from = q.slice(), t0 = performance.now();
      raf = requestAnimationFrame(function step(t) {
        const u = Math.max(0, Math.min(1, (t - t0) / dur));
        q = slerp(from, target, 1 - Math.pow(1 - u, 3));
        paint();
        raf = u < 1 ? requestAnimationFrame(step) : 0;
      });
    }
    // Once it has come to rest, a card that is facing the viewer but lying
    // askew is squared up. Which side shows, and its tilt, stay as chosen.
    function level() {
      const m = matrix(q);
      if (Math.abs(m[8]) < 0.35) return;             // seen nearly edge-on: leave it
      const ux = -m[1], uy = -m[4];                  // where the card's top points
      const roll = (Math.atan2(ux, -uy) * 180) / Math.PI;
      if (Math.abs(roll) < 1) return;
      glideTo(unit(mul(axisAngle(0, 0, 1, -roll), q)), 420 + Math.abs(roll) * 2.5);
    }
    function coast(vx, vy) {                          // px per ms at release
      stop();
      let last = performance.now();
      if (reduceMotion || Math.hypot(vx, vy) < 0.04) { level(); return; }
      raf = requestAnimationFrame(function step(t) {
        const dt = Math.max(0, Math.min(40, t - last));
        last = t;
        const k = Math.exp(-dt / COAST);
        vx *= k; vy *= k;
        const speed = Math.hypot(vx, vy);
        turn(-vy, vx, 0, speed * dt * PER_PX);
        paint();
        if (speed > 0.03) raf = requestAnimationFrame(step);
        else { raf = 0; level(); }
      });
    }
    function home() { glideTo([1, 0, 0, 0], 800); }
    function flip() { glideTo(unit(mul(axisAngle(0, 1, 0, 180), q)), 850); }
    function used() { root.classList.add("is-turned"); }

    // ───────── finger and mouse ─────────
    stage.addEventListener("pointerdown", function (e) {
      if (drag || !e.isPrimary || (e.button && e.button !== 0)) return;
      stop();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, hist: [[performance.now(), e.clientX, e.clientY]] };
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is already gone */ }
      stage.classList.add("is-held");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
      drag.moved = true;
      e.preventDefault();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!dx && !dy) return;
      used();
      turn(-dy, dx, 0, Math.hypot(dx, dy) * PER_PX);
      paint();
      const now = performance.now();
      drag.hist.push([now, e.clientX, e.clientY]);
      while (drag.hist.length > 2 && now - drag.hist[0][0] > 90) drag.hist.shift();
    });
    function release(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      stage.classList.remove("is-held");
      const now = performance.now();
      if (!d.moved) {
        // two quick taps bring it back to the front
        if (!cancelled && now - lastTap < 320) { home(); lastTap = 0; }
        else { lastTap = now; level(); }
        return;
      }
      const a = d.hist[0], b = d.hist[d.hist.length - 1];
      // held still before letting go: no spin
      const still = now - b[0] > 90 || cancelled;
      const span = Math.max(16, b[0] - a[0]);
      const vx = still ? 0 : (b[1] - a[1]) / span, vy = still ? 0 : (b[2] - a[2]) / span;
      const cap = Math.min(1, 2.4 / (Math.hypot(vx, vy) || 1));
      coast(vx * cap, vy * cap);
    }
    stage.addEventListener("pointerup", function (e) { release(e, false); });
    stage.addEventListener("pointercancel", function (e) { release(e, true); });
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });
    stage.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    reset.addEventListener("click", home);
    paint();

    return {
      key: function (e) {
        const at = document.activeElement;
        if (at !== stage && at !== overlayHost.querySelector(".paper")) return false;
        const way = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }[e.key];
        if (way) { e.preventDefault(); used(); turn(way[0], way[1], 0, 30); paint(); return true; }
        if (e.key === "Home") { e.preventDefault(); home(); return true; }
        if (at === stage && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); used(); flip(); return true; }
        return false;
      },
      destroy: function () {
        alive = false;
        drag = null;
        stop();
        clearTimeout(sizeSoon);
        window.removeEventListener("resize", size);
      }
    };
  }

  window.Postcard = { mount: mount };
})();

/*
 * Reading a letter:
 *  the envelope lifts off the branch and flies to the centre,
 *  the seal lifts, the flap opens, the letter slides out
 *  and unfolds into a sheet of paper you can read.
 */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const EASE = "cubic-bezier(.22,.8,.24,1)";

  function anim(node, frames, opts) {
    if (!node.animate) return Promise.resolve();
    const a = node.animate(frames, Object.assign({ fill: "forwards", easing: EASE }, opts));
    return a.finished.catch(function () {});
  }

  // A flight along a curve, sampled densely so the path is a real arc and
  // not two straight segments with a corner. `a` and `b` are poses
  // { x, y, s, r }; the curve bows upward by `lift` px; rotation adds a
  // gentle swing in the middle of the flight.
  function arc(a, b, lift, swing, n) {
    const frames = [];
    const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - lift;
    for (let k = 0; k <= n; k++) {
      const u = k / n, v = 1 - u;
      const x = v * v * a.x + 2 * v * u * cx + u * u * b.x;
      const y = v * v * a.y + 2 * v * u * cy + u * u * b.y;
      const sc = a.s + (b.s - a.s) * (u * u * (3 - 2 * u));
      const r = a.r + (b.r - a.r) * u + swing * Math.sin(Math.PI * u);
      frames.push({
        transform: "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px) scale(" + sc.toFixed(4) + ") rotate(" + r.toFixed(2) + "deg)",
        opacity: 1
      });
    }
    return frames;
  }

  // the live angle of a swaying hanger, so the flight starts where it is
  function swayAngle(btn) {
    const r = parseFloat(getComputedStyle(btn).rotate);
    return isFinite(r) ? r : 0;
  }

  function trapFocus(container, e) {
    // only what can really take focus now: not disabled, not hidden
    const f = Array.prototype.filter.call(
      container.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])"),
      function (el) { return !el.disabled && el.getClientRects().length > 0 && !el.closest("[aria-hidden='true']"); });
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

  function Reader(opts) {
    const root = document.getElementById("reader");
    const env = document.getElementById("readerEnv");
    const paper = document.getElementById("paper");
    const scroller = paper.querySelector(".paper__scroll");
    const content = window.GIFT_CONTENT;
    let busy = false, current = -1, source = null, pending = null, wantClose = false;
    let gallery = null;

    function fill(i) {
      const L = content.letters[i];
      const esc = window.Tree.escapeHtml;
      document.getElementById("paperNo").textContent = (ROMAN[i] || String(i + 1));
      // a letter with a `postcard` writes its words on the card itself
      const card = !!(L.postcard && window.Postcard);
      document.getElementById("paperLabel").textContent = card ? "" : L.label;
      document.getElementById("paperDate").textContent = L.date || "";
      document.getElementById("paperDate").hidden = !L.date || card;
      document.getElementById("paperGreeting").textContent = card ? "" : L.greeting || "";
      const bodyEl = document.getElementById("paperBody");
      if (gallery) { gallery.destroy(); gallery = null; }
      // a letter with `photos` holds a small stack of photographs instead of text
      const photos = L.photos && L.photos.length && window.Polaroids;
      // both kinds are held up with no sheet of paper behind them
      paper.classList.toggle("paper--photos", !!photos || card);
      paper.classList.toggle("paper--postcard", card);
      // the dialog is named by the greeting, else the letter's name, else "Зургууд"
      if (!card && (L.greeting || L.label)) { paper.removeAttribute("aria-label"); paper.setAttribute("aria-labelledby", L.greeting ? "paperGreeting" : "paperLabel"); }
      else { paper.removeAttribute("aria-labelledby"); paper.setAttribute("aria-label", card ? "Открытка" : photos ? "Зургууд" : "Захидал"); }
      if (card) gallery = window.Postcard.mount(bodyEl, L, root);
      else if (photos) gallery = window.Polaroids.mount(bodyEl, L.photos, root);
      else bodyEl.innerHTML = (L.body || []).map((p) => "<p>" + esc(p) + "</p>").join("");
      document.getElementById("paperSignoff").textContent = card ? "" : L.signoff || "";
      document.getElementById("paperSignature").textContent = card ? "" : L.signature || "";
      // each line gets its turn to appear as the letter opens
      paper.querySelectorAll(".paper__greeting, .paper__body > p, .paper__closing").forEach(function (n, k) { n.style.setProperty("--n", k); });
      paper.classList.remove("is-writing");
      scroller.scrollTop = 0;
    }

    async function open(i, btn) {
      if (busy) {
        // a tap that lands while a letter is still folding away is kept, not lost
        if (root.classList.contains("is-closing")) pending = [i, btn];
        return;
      }
      busy = true;
      wantClose = false;
      current = i;
      source = btn;
      fill(i);
      root.hidden = false;
      document.body.classList.add("is-reading");
      root.className = "reader";
      paper.style.opacity = "0";
      // let layout settle, then fade the room down
      await new Promise(requestAnimationFrame);
      root.classList.add("is-visible");

      if (reduceMotion) {
        env.style.opacity = "0";
        await anim(paper, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        paper.style.opacity = "";
        paper.focus({ preventScroll: true });
        busy = false;
        if (wantClose) close();
        return;
      }

      const tilt = swayAngle(btn);
      btn.classList.add("is-picked");
      const srcEl = btn.querySelector(".hanger__env");
      const s = srcEl.getBoundingClientRect();
      env.style.opacity = "1";
      env.getAnimations && env.getAnimations().forEach((a) => a.cancel());
      const d = env.getBoundingClientRect();
      const scale = s.width / d.width;
      const dx = s.left + s.width / 2 - (d.left + d.width / 2);
      const dy = s.top + s.height / 2 - (d.top + d.height / 2);

      // fly from the branch to the centre along a soft arc; the seal starts
      // to lift as it lands, then the flap and the letter follow, each
      // stage starting before the last one has fully settled
      const fly = anim(env, arc(
        { x: dx, y: dy, s: scale, r: tilt },
        { x: 0, y: 0, s: 1, r: 0 },
        40, 4, 24
      ), { duration: 600, easing: "cubic-bezier(.3,.05,.2,1)" });
      await wait(470);
      root.classList.add("is-unsealed");
      await wait(130);
      await fly;
      root.classList.add("is-flap-open");
      await wait(240);
      root.classList.add("is-pulled");
      await wait(300);

      // envelope drops away, letter unfolds toward the reader
      anim(env, [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(0,90px) scale(.92)", opacity: 0 }
      ], { duration: 450, easing: "cubic-bezier(.4,0,.6,1)" });
      paper.style.opacity = "";
      paper.classList.add("is-writing");
      await anim(paper, [
        { opacity: 0, transform: "perspective(1600px) translateY(-18px) rotateX(-26deg) scale(.94)" },
        { opacity: 1, offset: 0.4 },
        { opacity: 1, transform: "perspective(1600px) translateY(0) rotateX(0) scale(1)" }
      ], { duration: 720, fill: "none", easing: "cubic-bezier(.22,.8,.24,1)" });

      paper.focus({ preventScroll: true });
      busy = false;
      // Escape pressed while it was still opening: close it now
      if (wantClose) close();
    }

    function flyVector(from, to) {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      return {
        dx: a.left + a.width / 2 - (b.left + b.width / 2),
        dy: a.top + a.height / 2 - (b.top + b.height / 2),
        scale: a.width / b.width
      };
    }

    function finishClose() {
      if (gallery) gallery.destroy();
      root.hidden = true;
      root.className = "reader";
      paper.getAnimations && paper.getAnimations().forEach((a) => a.cancel());
      env.getAnimations && env.getAnimations().forEach((a) => a.cancel());
      env.style.opacity = "";
      document.body.classList.remove("is-reading");
      if (source) {
        source.classList.remove("is-picked");
        source.classList.add("is-read");
        source.focus({ preventScroll: true });
      }
      opts.onClose && opts.onClose(current);
      busy = false;
      if (pending) {
        const next = pending;
        pending = null;
        open(next[0], next[1]);
      }
    }

    async function close() {
      if (root.hidden) return;
      if (busy) {
        if (!root.classList.contains("is-closing")) wantClose = true;
        return;
      }
      wantClose = false;
      busy = true;
      root.classList.add("is-closing");

      if (reduceMotion || !source) {
        await anim(paper, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
        root.classList.remove("is-visible");
        await wait(200);
        return finishClose();
      }

      // the letter folds back toward the envelope…
      const fold = anim(paper, [
        { opacity: 1, transform: "perspective(1600px) rotateX(0) scale(1)" },
        { opacity: 0, transform: "perspective(1600px) translateY(-12px) rotateX(-24deg) scale(.95)" }
      ], { duration: 400, easing: "cubic-bezier(.45,0,.55,1)" });
      env.getAnimations && env.getAnimations().forEach((a) => a.cancel());
      env.style.opacity = "1";
      await wait(110);
      await anim(env, [
        { opacity: 0, transform: "translateY(44px) scale(.96)" },
        { opacity: 1, transform: "translateY(0) scale(1)" }
      ], { duration: 340 });
      await fold;

      // …slides in, the flap closes and the seal returns…
      root.classList.remove("is-pulled");
      await wait(230);
      root.classList.remove("is-flap-open");
      await wait(200);
      root.classList.remove("is-unsealed");
      await wait(120);

      // …and the envelope floats back to its branch, arriving at the
      // angle the branch is swaying to
      const v = flyVector(source.querySelector(".hanger__env"), env);
      root.classList.remove("is-visible");
      await anim(env, arc(
        { x: 0, y: 0, s: 1, r: 0 },
        { x: v.dx, y: v.dy, s: v.scale, r: swayAngle(source) },
        34, -3, 24
      ), { duration: 620, easing: "cubic-bezier(.42,0,.2,1)" });
      finishClose();
    }

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (root.hidden) return;
      if (gallery && gallery.key(e)) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") trapFocus(paper, e);
    });

    return {
      open: open,
      close: close,
      // open and not already on its way out
      get isOpen() { return !root.hidden && !root.classList.contains("is-closing"); }
    };
  }

  // ───────────── the hidden ornament ─────────────
  function Secret() {
    const root = document.getElementById("secret");
    const card = root.querySelector(".secret__card");
    const c = window.GIFT_CONTENT.secret;
    document.getElementById("secretTitle").textContent = c.title;
    document.getElementById("secretText").textContent = c.text;
    // without a title the card is named by its countdown
    if (!c.title) card.setAttribute("aria-labelledby", "secretCount");
    let source = null, state = "closed", timer = 0, tick = 0;

    // ── the pocket watch counts down to the New Year (1 January, 00:00,
    // on the visitor's own clock). Through January the year has come: the
    // card shows the new year's number instead of a count.
    const units = {};
    root.querySelectorAll("[data-u]").forEach(function (b) { units[b.dataset.u] = b; });
    const countEl = document.getElementById("secretCount");
    const labelEl = document.getElementById("secretLabel");
    const yearEl = document.getElementById("secretYear");
    let arrived = null;
    function remaining(now) {
      return new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime();
    }
    function showArrived(yes, now) {
      if (arrived === yes) return;
      const live = arrived === false && yes && state === "open";
      arrived = yes;
      card.classList.toggle("is-newyear", yes);
      labelEl.textContent = yes ? "Шинэ он гарлаа" : "Шинэ он хүртэл";
      yearEl.textContent = yes ? String(now.getFullYear()) : "";
      countEl.setAttribute("aria-label", yes ? "Шинэ он гарлаа" : "Шинэ он хүртэл");
      // the very moment, seen on the open card: a shower of sparks
      if (live) { const r = card.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.45); }
    }
    const pad = (n) => (n < 10 ? "0" : "") + n;
    // the watch face: twelve marks, and hands that keep the visitor's time
    const ticks = root.querySelector(".secret__ticks");
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, big = k % 3 === 0;
      const r1 = big ? 30 : 32.5, r2 = 36.5;
      const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
      l.setAttribute("x1", (50 + Math.sin(a) * r1).toFixed(2)); l.setAttribute("y1", (68 - Math.cos(a) * r1).toFixed(2));
      l.setAttribute("x2", (50 + Math.sin(a) * r2).toFixed(2)); l.setAttribute("y2", (68 - Math.cos(a) * r2).toFixed(2));
      l.setAttribute("stroke-width", big ? "1.8" : "1");
      ticks.appendChild(l);
    }
    const hands = { h: root.querySelector(".sw-hour"), m: root.querySelector(".sw-min"), s: root.querySelector(".sw-sec") };
    function setHands(now) {
      const sec = now.getSeconds(), min = now.getMinutes() + sec / 60, hr = (now.getHours() % 12) + min / 60;
      hands.h.style.transform = "rotate(" + (hr * 30).toFixed(2) + "deg)";
      hands.m.style.transform = "rotate(" + (min * 6).toFixed(2) + "deg)";
      hands.s.style.transform = "rotate(" + sec * 6 + "deg)";
    }
    function render() {
      const now = new Date();
      setHands(now);
      showArrived(now.getMonth() === 0, now);
      if (arrived) return;
      const left = Math.max(0, Math.floor(remaining(now) / 1000));
      const v = { d: String(Math.floor(left / 86400)), h: pad(Math.floor(left / 3600) % 24), m: pad(Math.floor(left / 60) % 60), s: pad(left % 60) };
      for (const k in v) if (units[k].textContent !== v[k]) units[k].textContent = v[k];
    }
    // tick on each new second while the note is open, and only then
    function startTicking() {
      clearTimeout(tick);
      render();
      tick = setTimeout(startTicking, 1000 - (Date.now() % 1000) + 5);
    }
    function stopTicking() { clearTimeout(tick); tick = 0; }

    function burst(x, y) {
      const n = reduceMotion ? 0 : 18;
      for (let i = 0; i < n; i++) {
        const s = document.createElement("span");
        s.className = "spark";
        s.style.left = x + "px";
        s.style.top = y + "px";
        document.body.appendChild(s);
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const r = 40 + Math.random() * 60;
        const fly = s.animate([
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
          { transform: "translate(calc(-50% + " + Math.cos(a) * r + "px), calc(-50% + " + (Math.sin(a) * r + 20) + "px)) scale(.2)", opacity: 0 }
        ], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.1,.7,.3,1)" });
        fly.onfinish = () => s.remove();
      }
    }

    function open(btn) {
      // one note at a time; a second tap while it opens is ignored
      if (state === "opening" || state === "open") return;
      clearTimeout(timer);
      state = "opening";
      source = btn;
      const r = btn.getBoundingClientRect();
      btn.classList.add("is-found");
      burst(r.left + r.width / 2, r.bottom - r.width * 0.4);
      startTicking();
      timer = setTimeout(function () {
        state = "open";
        root.hidden = false;
        document.body.classList.add("is-reading");
        void root.offsetWidth;
        root.classList.add("is-visible");
        card.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 420);
    }
    function close() {
      if (state !== "open") return;
      state = "closing";
      root.classList.remove("is-visible");
      source && source.focus({ preventScroll: true });
      timer = setTimeout(function () {
        state = "closed";
        stopTicking();
        root.hidden = true;
        document.body.classList.remove("is-reading");
      }, reduceMotion ? 0 : 450);
    }
    root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", (e) => {
      // Esc in the moment before the note appears: it simply doesn't open
      if (state === "opening" && e.key === "Escape") {
        clearTimeout(timer);
        stopTicking();
        state = "closed";
        return;
      }
      if (state !== "open") return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); root.querySelector(".secret__close").focus(); }
    });
    return { open: open, close: close, get isOpen() { return state !== "closed"; } };
  }

  window.Reader = Reader;
  window.Secret = Secret;
})();

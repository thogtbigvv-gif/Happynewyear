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

  function trapFocus(container, e) {
    const f = container.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])");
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
    let busy = false, current = -1, source = null, pending = null;

    function fill(i) {
      const L = content.letters[i];
      const esc = window.Tree.escapeHtml;
      document.getElementById("readerEnvLabel").textContent = L.label;
      document.getElementById("paperNo").textContent = "Захидал " + (ROMAN[i] || i + 1);
      document.getElementById("paperLabel").textContent = L.label;
      document.getElementById("paperDate").textContent = L.date || "";
      document.getElementById("paperGreeting").textContent = L.greeting || "";
      document.getElementById("paperBody").innerHTML = (L.body || []).map((p) => "<p>" + esc(p) + "</p>").join("");
      document.getElementById("paperSignoff").textContent = L.signoff || "";
      document.getElementById("paperSignature").textContent = L.signature || "";
      scroller.scrollTop = 0;
    }

    async function open(i, btn) {
      if (busy) {
        // a tap that lands while a letter is still folding away is kept, not lost
        if (root.classList.contains("is-closing")) pending = [i, btn];
        return;
      }
      busy = true;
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
        return;
      }

      btn.classList.add("is-picked");
      const srcEl = btn.querySelector(".hanger__env");
      const s = srcEl.getBoundingClientRect();
      env.style.opacity = "1";
      env.getAnimations && env.getAnimations().forEach((a) => a.cancel());
      const d = env.getBoundingClientRect();
      const scale = s.width / d.width;
      const dx = s.left + s.width / 2 - (d.left + d.width / 2);
      const dy = s.top + s.height / 2 - (d.top + d.height / 2);

      // fly from the branch to the centre with a soft arc
      await anim(env, [
        { transform: "translate(" + dx + "px," + dy + "px) scale(" + scale + ") rotate(-4deg)", opacity: 1 },
        { transform: "translate(" + dx * 0.4 + "px," + (dy * 0.4 - 30) + "px) scale(" + (scale + (1 - scale) * 0.7) + ") rotate(3deg)", opacity: 1, offset: 0.6 },
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 }
      ], { duration: 900 });

      root.classList.add("is-unsealed");
      await wait(260);
      root.classList.add("is-flap-open");
      await wait(560);
      root.classList.add("is-pulled");
      await wait(620);

      // envelope drops away, letter unfolds toward the reader
      anim(env, [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(0,90px) scale(.92)", opacity: 0 }
      ], { duration: 600, easing: "cubic-bezier(.4,0,.6,1)" });
      paper.style.opacity = "";
      await anim(paper, [
        { opacity: 0, transform: "perspective(1400px) translateY(-30px) rotateX(-62deg) scale(.82)" },
        { opacity: 1, offset: 0.35 },
        { opacity: 1, transform: "perspective(1400px) translateY(0) rotateX(0) scale(1)" }
      ], { duration: 950, fill: "none", easing: "cubic-bezier(.2,.75,.2,1)" });

      paper.focus({ preventScroll: true });
      busy = false;
    }

    async function close() {
      if (busy || root.hidden) return;
      busy = true;
      root.classList.add("is-closing");
      await anim(paper, [
        { opacity: 1, transform: "perspective(1400px) rotateX(0) scale(1)" },
        { opacity: 0, transform: "perspective(1400px) translateY(24px) rotateX(48deg) scale(.88)" }
      ], { duration: reduceMotion ? 200 : 520, easing: "cubic-bezier(.4,0,.7,.2)" });
      root.classList.remove("is-visible");
      await wait(reduceMotion ? 100 : 380);
      root.hidden = true;
      root.className = "reader";
      paper.getAnimations && paper.getAnimations().forEach((a) => a.cancel());
      env.getAnimations && env.getAnimations().forEach((a) => a.cancel());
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

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") trapFocus(paper, e);
    });

    return { open: open, close: close };
  }

  // ───────────── the hidden ornament ─────────────
  function Secret() {
    const root = document.getElementById("secret");
    const card = root.querySelector(".secret__card");
    const c = window.GIFT_CONTENT.secret;
    document.getElementById("secretTitle").textContent = c.title;
    document.getElementById("secretText").textContent = c.text;
    let source = null;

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
        const anim = s.animate([
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
          { transform: "translate(calc(-50% + " + Math.cos(a) * r + "px), calc(-50% + " + (Math.sin(a) * r + 20) + "px)) scale(.2)", opacity: 0 }
        ], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.1,.7,.3,1)" });
        anim.onfinish = () => s.remove();
      }
    }

    async function open(btn) {
      source = btn;
      const r = btn.getBoundingClientRect();
      btn.classList.add("is-found");
      burst(r.left + r.width / 2, r.bottom - r.width * 0.4);
      await wait(reduceMotion ? 0 : 420);
      root.hidden = false;
      document.body.classList.add("is-reading");
      requestAnimationFrame(() => root.classList.add("is-visible"));
      card.focus({ preventScroll: true });
    }
    async function close() {
      root.classList.remove("is-visible");
      await wait(450);
      root.hidden = true;
      document.body.classList.remove("is-reading");
      source && source.focus({ preventScroll: true });
    }
    root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", (e) => {
      if (root.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); root.querySelector(".secret__close").focus(); }
    });
    return { open: open };
  }

  window.Reader = Reader;
  window.Secret = Secret;
})();

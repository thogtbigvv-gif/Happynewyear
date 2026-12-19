(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const home = $("home");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───────── tree, letters & secret ─────────
  const read = new Set();
  const secret = window.Secret();
  const tree = window.Tree.build({
    onLetter: (i, btn) => reader.open(i, btn),
    onSecret: (btn) => secret.open(btn)
  });
  const reader = window.Reader({
    onClose: function (i) {
      read.add(i);
      updateProgress();
    }
  });

  function updateProgress() {
    const n = read.size, total = tree.count;
    const p = $("treeProgress");
    if (n === 0) { p.textContent = ""; return; }
    p.textContent = n + " / " + total + " захидал нээгдлээ";
    if (n >= total) {
      const s = document.querySelector(".hanger--secret");
      s && s.classList.add("is-hinting");
    }
  }

  // ───────── snow ─────────
  function Snow(canvas) {
    const ctx = canvas.getContext("2d");
    let W, H, dpr, flakes = [], raf = 0, last = 0, on = false;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      // keep the flakes that are already falling (mobile toolbars resize the
      // window while scrolling; restarting the snow would make it jump)
      const n = Math.round(Math.min(70, (W * H) / 16000));
      if (flakes.length > n) flakes.length = n;
      while (flakes.length < n) flakes.push(make(true));
    }
    function make(any) {
      const z = Math.random();
      return {
        x: Math.random() * W,
        y: any ? Math.random() * H : -10,
        r: 0.5 + z * 1.8,
        v: 9 + z * 24,
        drift: Math.random() * Math.PI * 2,
        a: 0.15 + z * 0.3
      };
    }
    function frame(ts) {
      const dt = Math.min(0.05, (ts - last) / 1000 || 0);
      last = ts;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#FFF6EC";
      for (const f of flakes) {
        f.drift += dt * 0.6;
        f.y += f.v * dt;
        f.x += Math.sin(f.drift) * 10 * dt;
        if (f.y > H + 5) Object.assign(f, make(false));
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (!on) return;
      if (document.hidden) cancelAnimationFrame(raf);
      else { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    return {
      start: function () {
        if (on || reduceMotion) return;
        on = true; resize(); last = performance.now(); raf = requestAnimationFrame(frame);
      }
    };
  }
  const snow = Snow($("snow"));

  // ───────── music ─────────
  const music = window.Music();
  const mbtn = $("musicToggle");
  mbtn.addEventListener("click", function () {
    if (music.playing) music.pause(); else music.play();
    const on = music.playing;
    mbtn.setAttribute("aria-pressed", String(on));
    const label = on ? "Хөгжмийг зогсоох" : "Хөгжим тоглуулах";
    mbtn.setAttribute("aria-label", label);
    mbtn.title = label;
    mbtn.classList.toggle("is-on", on);
  });

  // ───────── opening → home ─────────
  window.Opening({
    onReveal: function () {
      body.classList.remove("is-opening");
      home.setAttribute("aria-hidden", "false");
      home.classList.add("is-revealed");
      snow.start();
      // lights come on a moment after the room appears
      setTimeout(() => home.classList.add("is-lit"), reduceMotion ? 0 : 250);
    },
    onDone: function () {
      // only move focus if it was left inside the (now hidden) opening
      const a = document.activeElement;
      if (a && a.closest && a.closest("#opening")) {
        const first = tree.buttons[0];
        first && first.focus({ preventScroll: true });
      }
    }
  });
})();

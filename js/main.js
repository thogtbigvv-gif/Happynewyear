(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const home = $("home");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───────── tree, letters & secret ─────────
  const read = new Set();
  const secret = window.Secret();
  const lock = window.Lock();
  // nothing new opens while the sky show is on or another overlay is up
  const busy = () => (fireworks && fireworks.running) || lock.isOpen || secret.isOpen || !$("reader").hidden;
  const tree = window.Tree.build({
    onLetterTap: function (i, btn) {
      if (busy()) return false;
      if (lock.needs(i)) {
        // the passcode first; shown inside the tap so phones raise the keyboard
        lock.open(i, btn, (n, b) => reader.open(n, b));
        return false;
      }
      return true;
    },
    onLetter: (i, btn) => reader.open(i, btn),
    onSecret: (btn) => { if (!busy()) secret.open(btn); },
    onStar: (btn) => startFireworks(btn)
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
    let held = false;
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (!on || held) return;
      if (document.hidden) cancelAnimationFrame(raf);
      else run();
    });
    function run() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }
    return {
      start: function () {
        if (on || reduceMotion) return;
        on = true; resize(); run();
      },
      // the sky show covers the room: no need to keep the snow falling under it
      hold: function (h) {
        if (!on || h === held) return;
        held = h;
        if (h) cancelAnimationFrame(raf);
        else if (!document.hidden) run();
      }
    };
  }
  const snow = Snow($("snow"));

  // ───────── music corner ─────────
  const music = window.Music();
  const mbtn = $("musicToggle");
  const panel = $("player");
  const playBtn = $("playerPlay");
  const muteBtn = $("playerMute");
  const titleEl = $("playerTitle");
  const subEl = $("playerSub");

  // The records turn at about 5 s a turn. They speed up and slow down like
  // a real turntable instead of starting or stopping dead.
  const spins = [mbtn.querySelector(".music__label"), panel.querySelector(".player__label")]
    .map(function (el) {
      if (!el.animate || reduceMotion) return null;
      const a = el.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 5200, iterations: Infinity });
      a.pause();
      return a;
    })
    .filter(Boolean);
  let rate = 0, target = 0, spinRaf = 0, spinLast = 0;
  function spinStep(ts) {
    const dt = Math.min(0.05, (ts - (spinLast || ts)) / 1000);
    spinLast = ts;
    rate += (target - rate) * (1 - Math.exp(-dt / (target > rate ? 0.45 : 0.32)));
    if (Math.abs(target - rate) < 0.02) rate = target;
    spins.forEach(function (a) {
      if (rate <= 0) { a.pause(); return; }
      a.playbackRate = rate;
      if (a.playState !== "running") a.play();
    });
    spinRaf = rate === target ? 0 : requestAnimationFrame(spinStep);
  }
  function spinTo(t) {
    target = t;
    if (!spins.length || spinRaf) return;
    spinLast = 0;
    spinRaf = requestAnimationFrame(spinStep);
  }

  function render() {
    const st = music.state, on = st === "playing", busy = st === "loading";
    mbtn.classList.toggle("is-playing", on);
    panel.classList.toggle("is-playing", on);
    panel.classList.toggle("is-loading", busy);
    panel.classList.toggle("is-muted", music.muted);
    titleEl.textContent = music.title;
    subEl.textContent = st === "error" ? "тоглуулах боломжгүй" : music.subtitle;
    playBtn.disabled = st === "error";
    playBtn.setAttribute("aria-label", on || busy ? "Түр зогсоох" : "Тоглуулах");
    playBtn.setAttribute("aria-busy", String(busy));
    muteBtn.setAttribute("aria-pressed", String(music.muted));
    muteBtn.setAttribute("aria-label", music.muted ? "Дууг нээх" : "Дууг хаах");
    const label = on ? "Хөгжим, тоглож байна" : "Хөгжим";
    mbtn.setAttribute("aria-label", label);
    mbtn.title = label;
    spinTo(on ? 1 : 0);
  }
  music.onchange = render;
  render();

  let closeTimer = 0;
  function openPlayer() {
    music.warm();
    clearTimeout(closeTimer);
    panel.hidden = false;
    void panel.offsetWidth;            // let the opening transition run
    panel.classList.add("is-open");
    mbtn.setAttribute("aria-expanded", "true");
  }
  function closePlayer(returnFocus) {
    if (panel.hidden || !panel.classList.contains("is-open")) return;
    panel.classList.remove("is-open");
    mbtn.setAttribute("aria-expanded", "false");
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () { panel.hidden = true; }, reduceMotion ? 0 : 340);
    if (returnFocus) mbtn.focus({ preventScroll: true });
  }

  mbtn.addEventListener("click", function () {
    if (panel.classList.contains("is-open")) closePlayer(false); else openPlayer();
  });
  playBtn.addEventListener("click", function () {
    if (music.state === "playing" || music.state === "loading") music.pause(); else music.play();
  });
  muteBtn.addEventListener("click", function () { music.setMuted(!music.muted); });
  // a tap anywhere else tucks the player away (the tap still does its job)
  document.addEventListener("click", function (e) {
    if (!panel.classList.contains("is-open")) return;
    if (panel.contains(e.target) || mbtn.contains(e.target)) return;
    closePlayer(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !panel.classList.contains("is-open")) return;
    closePlayer(panel.contains(document.activeElement));
  });

  // ───────── fireworks from the star ─────────
  let fireworks = null;
  function startFireworks(btn) {
    // only once the room is lit, and not over an open letter or note
    if (!home.classList.contains("is-lit") || busy()) return;
    fireworks = fireworks || window.Fireworks({
      onFading: function () {
        body.classList.remove("is-fireworks");
        music.duck(false);
        snow.hold(false);
        // the close button is going away: give focus back to the star
        const a = document.activeElement;
        if (a && a.closest && a.closest("#sky")) btn.focus({ preventScroll: true });
      },
      onEnd: function () {
        btn.removeAttribute("aria-disabled");
        const a = document.activeElement;
        if (!a || a === document.body || a === btn) btn.focus({ preventScroll: true });
      }
    });
    closePlayer(false);
    // the music player's mute also silences the fireworks
    if (fireworks.play(music.muted)) {
      body.classList.add("is-fireworks");
      music.duck(true);                    // the song steps back for the show
      snow.hold(true);
      btn.setAttribute("aria-disabled", "true");
    }
  }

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

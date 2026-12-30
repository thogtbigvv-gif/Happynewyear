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
  // A letter already folding away, or a sky already fading back to the room,
  // no longer counts: a tap then is kept, not lost. A letter tapped but still
  // on its little tug before it flies (0.2 s) does count, so a quick tap on
  // the star or the watch in that moment can't open something under it.
  let tugging = false;
  const busy = () => tugging || (fireworks && fireworks.showing) || lock.isOpen || secret.isOpen || reader.isOpen;
  const tree = window.Tree.build({
    onLetterTap: function (i, btn) {
      if (busy()) return false;
      if (lock.needs(i)) {
        // the passcode first; shown inside the tap so phones raise the keyboard
        lock.open(i, btn, (n, b) => reader.open(n, b));
        return false;
      }
      tugging = true;
      return true;
    },
    onLetter: function (i, btn) { tugging = false; reader.open(i, btn); },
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
  // Three layers of flakes (far, middle, near), each drawn once into a tile
  // that repeats, then slid down the screen by the GPU with a slow sideways
  // sway. Nothing is redrawn while it snows, so the snow costs no work per
  // frame and never competes with the other animations.
  function Snow(host) {
    const LAYERS = [
      { n: 26, r: [0.5, 1.0], a: [0.16, 0.26], speed: 14, sway: 7, swayT: 7.5 },
      { n: 20, r: [0.9, 1.5], a: [0.22, 0.34], speed: 22, sway: 10, swayT: 6.1 },
      { n: 12, r: [1.4, 2.2], a: [0.3, 0.42], speed: 33, sway: 13, swayT: 5.2 }
    ];
    let on = false, built = "", urls = [];
    function tile(L, W, T) {
      const c = document.createElement("canvas");
      c.width = W; c.height = T;
      const g = c.getContext("2d");
      g.fillStyle = "#FFF6EC";
      const n = Math.round(L.n * Math.min(1.6, Math.max(0.6, (W * T) / (390 * 800))));
      for (let i = 0; i < n; i++) {
        const x = Math.random() * W, y = Math.random() * T;
        const r = L.r[0] + Math.random() * (L.r[1] - L.r[0]);
        g.globalAlpha = L.a[0] + Math.random() * (L.a[1] - L.a[0]);
        // drawn again across each edge it touches, so the tile repeats seamlessly
        const xs = [x], ys = [y];
        if (x < r) xs.push(x + W); else if (x > W - r) xs.push(x - W);
        if (y < r) ys.push(y + T); else if (y > T - r) ys.push(y - T);
        xs.forEach(function (px) { ys.forEach(function (py) { g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill(); }); });
      }
      return c;
    }
    function build() {
      const W = Math.ceil(window.innerWidth), T = Math.max(640, Math.ceil(Math.max(window.innerHeight, window.innerWidth)));
      const key = W + "x" + T;
      // phone toolbars change the height while scrolling: only rebuild when
      // the width really changes (turning the device)
      if (key.split("x")[0] === built.split("x")[0]) return;
      built = key;
      host.textContent = "";
      urls.forEach(function (u) { URL.revokeObjectURL(u); });
      urls = [];
      LAYERS.forEach(function (L) {
        const sway = document.createElement("div");
        sway.className = "snow__sway";
        sway.style.animationDuration = L.swayT + "s";
        sway.style.setProperty("--sway", L.sway + "px");
        const fall = document.createElement("div");
        fall.className = "snow__fall";
        // The tile is handed to the page as a plain picture, repeated twice
        // one above the other: as it slides down by one tile height the
        // picture is the same again, so the fall loops seamlessly. A picture
        // is decoded once and then only moved; a live canvas would be sent
        // to the screen again on every frame of the fall.
        tile(L, W, T).toBlob(function (blob) {
          if (!blob || built !== key) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          fall.style.backgroundImage = "url(" + url + ")";
        });
        fall.style.backgroundSize = W + "px " + T + "px";
        fall.style.height = 2 * T + "px";
        fall.style.top = -T + "px";
        fall.style.setProperty("--tile", T + "px");
        fall.style.animationDuration = (T / L.speed).toFixed(1) + "s";
        // start each layer at a different point of its fall
        fall.style.animationDelay = (-Math.random() * T / L.speed).toFixed(1) + "s";
        sway.appendChild(fall);
        host.appendChild(sway);
      });
    }
    window.addEventListener("resize", function () { if (on) build(); });
    return {
      start: function () {
        if (on || reduceMotion) return;
        on = true;
        build();
        host.classList.add("is-on");
      },
      // the sky show covers the room: the snow rests under it
      hold: function (h) { host.classList.toggle("is-held", !!h); }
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

  // The records turn at an even 5.2 s a turn while the sound is heard. They
  // come up to speed with the song's fade-in and run down with its fade-out,
  // like a real turntable, and wait while the song is still loading.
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
    rate += (target - rate) * (1 - Math.exp(-dt / (target > rate ? 0.85 : 0.24)));
    if (Math.abs(target - rate) < 0.01) rate = target;
    spins.forEach(function (a) {
      if (rate <= 0) { a.pause(); return; }
      // a smooth change of speed, without the turn jumping
      if (a.updatePlaybackRate) a.updatePlaybackRate(rate); else a.playbackRate = rate;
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
    const st = music.state, on = st === "playing", loading = st === "loading";
    mbtn.classList.toggle("is-playing", on);
    panel.classList.toggle("is-playing", on);
    panel.classList.toggle("is-loading", loading);
    panel.classList.toggle("is-muted", music.muted);
    panel.classList.toggle("is-error", st === "error");
    titleEl.textContent = music.title;
    subEl.textContent = st === "error" ? "Одоохондоо тоглуулах боломжгүй" : music.subtitle;
    playBtn.disabled = st === "error";
    playBtn.setAttribute("aria-label", on || loading ? "Түр зогсоох" : "Тоглуулах");
    playBtn.setAttribute("aria-busy", String(loading));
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

  // ───────── a snowflake where the room is touched ─────────
  // A touch on the room itself (not on a letter, the star, the watch, a
  // gift or a button) lets a little snowflake float up from that spot. Only
  // a few at a time, and none with reduced motion.
  let flakes = 0;
  home.addEventListener("pointerdown", function (e) {
    if (reduceMotion || flakes >= 6 || !e.isPrimary || !home.classList.contains("is-lit") || busy()) return;
    if (fireworks && fireworks.running) return;
    if (e.target.closest && e.target.closest("button, a, input, .hanger, .gift-hit, .star-btn, .music, .player")) return;
    const h = document.createElement("span");
    h.className = "tap-flake";
    h.setAttribute("aria-hidden", "true");
    body.appendChild(h);
    flakes++;
    const dx = (Math.random() - 0.5) * 34, s = 0.8 + Math.random() * 0.45, r = (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 60);
    const at = "translate(" + e.clientX.toFixed(0) + "px," + e.clientY.toFixed(0) + "px) ";
    const a = h.animate([
      { transform: at + "scale(.2)", opacity: 0 },
      { transform: at + "translate(0,-8px) scale(" + (s * 1.15).toFixed(2) + ")", opacity: 1, offset: 0.16 },
      { transform: at + "translate(" + (dx * 0.6).toFixed(0) + "px,-46px) rotate(" + (r / 2).toFixed(0) + "deg) scale(" + s.toFixed(2) + ")", opacity: 0.85, offset: 0.55 },
      { transform: at + "translate(" + dx.toFixed(0) + "px,-84px) rotate(" + r.toFixed(0) + "deg) scale(" + (s * 0.8).toFixed(2) + ")", opacity: 0 }
    ], { duration: 1500, easing: "cubic-bezier(.25,.6,.35,1)" });
    const done = function () { if (h.isConnected) { h.remove(); flakes--; } };
    a.onfinish = done;
    a.oncancel = done;
  });

  // ───────── fireworks from the star ─────────
  let fireworks = null;
  function startFireworks(btn, show) {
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
    if (fireworks.play(music.muted, show)) {
      body.classList.add("is-fireworks");
      music.duck(true);                    // the song steps back for the show
      snow.hold(true);
      btn.setAttribute("aria-disabled", "true");
    }
  }

  // ───────── the New Year's moment ─────────
  // At midnight on 1 January (the visitor's own clock) the sky opens by
  // itself, with the new year's number over the first bursts. Someone who
  // arrives in the first minutes of the year sees it too. A letter being
  // read is never taken away: the show waits until it is folded. The
  // countdown note, if it is open, shows the year arrive and then steps
  // aside for the sky.
  (function newYear() {
    const CATCH = 10 * 60 * 1000;          // how long after midnight it still begins
    const starBtn = document.querySelector(".star-btn");
    const watch = document.querySelector(".hanger--secret");
    let done = false, timer = 0, noteSeen = 0;
    const sinceMidnight = (now) => now.getMonth() === 0 && now.getDate() === 1
      ? now - new Date(now.getFullYear(), 0, 1) : -1;
    function check() {
      clearTimeout(timer);
      const now = new Date();
      // through January the ornament's hands rest at midnight
      if (now.getMonth() === 0) watch && watch.classList.add("is-found");
      const since = sinceMidnight(now);
      if (!done && since >= 0 && since < CATCH) return begin(now);
      // otherwise look again just after midnight, or within half a minute
      // (a sleeping phone's timers drift, so never trust one long wait)
      const left = new Date(now.getFullYear() + 1, 0, 1) - now;
      timer = setTimeout(check, Math.max(50, Math.min(left + 60, 30000)));
    }
    function begin(now) {
      const retry = () => { timer = setTimeout(check, 500); };
      if (!home.classList.contains("is-lit")) return retry();
      if (secret.isOpen) {
        // let the year be seen arriving on the card, then fold it away
        if (!noteSeen) noteSeen = Date.now();
        if (Date.now() - noteSeen > 2600) secret.close();
        return retry();
      }
      if (busy() || (fireworks && fireworks.running)) return retry();
      done = true;
      startFireworks(starBtn, { lead: String(now.getFullYear()) });
    }
    check();
    // a phone woken from sleep: look at once rather than wait for a timer
    document.addEventListener("visibilitychange", function () { if (!document.hidden && !done) check(); });
  })();

  // the photo letter's pictures are unpacked while nothing is moving much, so
  // none has to be while a card is in flight
  function warm() {
    window.GIFT_CONTENT.letters.forEach(function (L) { if (L.photos && window.Polaroids) window.Polaroids.preload(L.photos.slice(0, 8)); });
  }

  // ───────── opening → home ─────────
  window.Opening({
    onReveal: function () {
      body.classList.remove("is-opening");
      home.setAttribute("aria-hidden", "false");
      home.classList.add("is-revealed");
      // the lights come on as the room settles, and the snow is already
      // falling softly as the last flowers drift away, so the visitor is
      // in the room before the opening has quite gone
      setTimeout(() => home.classList.add("is-lit"), reduceMotion ? 0 : 900);
      setTimeout(() => snow.start(), reduceMotion ? 0 : 1600);
    },
    onDone: function () {
      snow.start();
      setTimeout(warm, 1200);
      // only move focus if it was left inside the (now hidden) opening
      const a = document.activeElement;
      if (a && a.closest && a.closest("#opening")) {
        const first = tree.buttons[0];
        first && first.focus({ preventScroll: true });
      }
    }
  });
})();

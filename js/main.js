(function () {
  "use strict";

  const C = window.GIFT_CONTENT;
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const home = $("home");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───────── personal text ─────────
  $("recipientName").textContent = C.recipient;
  const sender = $("senderName");
  sender.textContent = C.sender || "";
  sender.hidden = !C.sender;
  $("yearPrev").textContent = C.year - 1;
  $("yearNext").textContent = C.year;
  $("wishTitle").textContent = C.wish.title;

  // 2026 → 2027: the shared digits stay, the last one rolls over
  (function yearRoll() {
    const a = String(C.year - 1), b = String(C.year);
    let k = 0;
    while (k < a.length - 1 && a[k] === b[k]) k++;
    const roll = $("yearRoll");
    roll.setAttribute("aria-label", a + " – " + b);
    roll.innerHTML =
      '<span class="yearroll__fixed">' + b.slice(0, k) + "</span>" +
      '<span class="roll"><span class="roll__track">' +
        "<span>" + a.slice(k) + "</span><span>" + b.slice(k) + "</span>" +
      "</span></span>";
  })();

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
    $("treeHint").classList.add("is-faded");
    p.textContent = n + " / " + total + " захидал нээгдлээ";
    if (n >= total) {
      const s = document.querySelector(".hanger--secret");
      s && s.classList.add("is-hinting");
    }
  }

  // ───────── memories: old prints on a table ─────────
  const track = $("memTrack");
  const memories = Array.isArray(C.memories) ? C.memories : [];
  if (!memories.length) {
    $("memories").hidden = true;
    $("scrollCue").setAttribute("href", "#wish");
  }
  memories.forEach(function (m, i) {
    const esc = window.Tree.escapeHtml;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "print";
    b.style.setProperty("--tilt", [-5, 3.5, -2, 4.5, -3.5, 2][i % 6] + "deg");
    b.style.setProperty("--lift", [6, -4, 10, -2, 4, 0][i % 6] + "px");
    b.setAttribute("aria-label", "Дурсамж: " + (m.caption || "") + ". Дарж ар талыг нь хараарай.");
    b.innerHTML =
      '<span class="print__inner">' +
        '<span class="print__front">' +
          '<span class="print__photo"><img src="' + esc(m.src) + '" alt="" loading="lazy" decoding="async"></span>' +
          '<span class="print__caption">' + esc(m.caption || "") + "</span>" +
          '<span class="print__curl" aria-hidden="true"></span>' +
        "</span>" +
        '<span class="print__back"><span class="print__note">' + esc(m.note || "") + "</span></span>" +
      "</span>";
    b.addEventListener("click", () => b.classList.toggle("is-flipped"));
    track.appendChild(b);
  });

  // ───────── wish ─────────
  const lines = $("wishLines");
  C.wish.lines.forEach(function (l, i) {
    const p = document.createElement("p");
    p.textContent = l;
    p.style.setProperty("--i", i);
    lines.appendChild(p);
  });

  function countdown() {
    const now = new Date();
    const target = new Date(C.year, 0, 1, 0, 0, 0);
    const ms = target - now;
    const el = $("countdown");
    if (ms <= 0) {
      el.textContent = "Шинэ оны мэнд! " + C.year + " онд хамтдаа.";
      return;
    }
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    // Mongolian takes no plural after a number: "13 хоног", "1 хоног".
    el.textContent = d > 0
      ? "Шинэ он гартал " + d + " хоног" + (h > 0 ? " " + h + " цаг" : "") + " үлдлээ"
      : "Шөнө дунд болоход " + (h > 0 ? h + " цаг " : "") + m + " минут үлдлээ";
  }
  countdown();
  setInterval(countdown, 30000);

  // reveal sections as they scroll in
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.25 });
  document.querySelectorAll(".memories, .wish, .outro").forEach((s) => io.observe(s));

  // ───────── snow ─────────
  function Snow(canvas) {
    const ctx = canvas.getContext("2d");
    let W, H, dpr, flakes = [], raf = 0, last = 0, on = false;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      const n = Math.round(Math.min(70, (W * H) / 16000));
      flakes = [];
      for (let i = 0; i < n; i++) flakes.push(make(true));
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
  const opening = window.Opening({
    onReveal: function () {
      body.classList.remove("is-opening");
      home.setAttribute("aria-hidden", "false");
      home.classList.add("is-revealed");
      snow.start();
      // lights come on a moment after the room appears
      setTimeout(() => home.classList.add("is-lit"), reduceMotion ? 0 : 250);
    },
    onDone: function () {
      // only move focus if it was inside the (now hidden) opening, e.g. on skip
      const a = document.activeElement;
      if (a && a.closest && a.closest("#opening")) {
        const first = tree.buttons[0];
        first && first.focus({ preventScroll: true });
      }
    }
  });

  $("replay").addEventListener("click", function () {
    window.scrollTo(0, 0);
    home.classList.remove("is-revealed", "is-lit");
    home.setAttribute("aria-hidden", "true");
    body.classList.add("is-opening");
    opening.reset();
  });
})();

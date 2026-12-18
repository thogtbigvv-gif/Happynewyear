(function () {
  "use strict";

  const C = window.GIFT_CONTENT;
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const home = $("home");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───────── personal text ─────────
  $("recipientName").textContent = C.recipient;
  $("senderName").textContent = C.sender;
  $("yearPrev").textContent = C.year - 1;
  $("wishYear").textContent = C.year;
  $("wishTitle").textContent = C.wish.title;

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
    if (n < total) {
      p.textContent = n + " захидал нээгдлээ, " + (total - n) + " нь чамайг хүлээж байна";
    } else {
      p.textContent = "Бүгдийг нь уншчихлаа. Гэхдээ гацуур дээр нэг бяцхан нууц үлдсэн байгаа…";
      document.querySelector(".hanger--secret").classList.add("is-hinting");
    }
  }

  // ───────── memories ─────────
  const track = $("memTrack");
  C.memories.forEach(function (m, i) {
    const esc = window.Tree.escapeHtml;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "polaroid";
    b.style.setProperty("--tilt", [-4, 3, -2, 5, -3, 2][i % 6] + "deg");
    b.setAttribute("aria-label", "Дурсамж: " + m.caption + ". Дарж ар талыг нь хараарай.");
    b.innerHTML =
      '<span class="polaroid__peg" aria-hidden="true"></span>' +
      '<span class="polaroid__inner">' +
        '<span class="polaroid__front">' +
          '<span class="polaroid__photo"><img src="' + esc(m.src) + '" alt="" loading="lazy" decoding="async"></span>' +
          '<span class="polaroid__caption">' + esc(m.caption) + "</span>" +
        "</span>" +
        '<span class="polaroid__back"><span>' + esc(m.note) + "</span></span>" +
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
      const n = Math.round(Math.min(110, (W * H) / 11000));
      flakes = [];
      for (let i = 0; i < n; i++) flakes.push(make(true));
    }
    function make(any) {
      const z = Math.random();
      return {
        x: Math.random() * W,
        y: any ? Math.random() * H : -10,
        r: 0.6 + z * 2.2,
        v: 12 + z * 34,
        drift: Math.random() * Math.PI * 2,
        a: 0.25 + z * 0.55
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
    mbtn.setAttribute("aria-label", on ? "Хөгжмийг зогсоох" : "Хөгжим тоглуулах");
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
      setTimeout(() => home.classList.add("is-lit"), reduceMotion ? 0 : 700);
    },
    onDone: function () {
      const first = tree.buttons[0];
      first && first.focus({ preventScroll: true });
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

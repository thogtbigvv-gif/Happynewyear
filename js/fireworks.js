/*
 * Hanabi — a short, choreographed fireworks show, started from the star
 * on top of the tree.
 *
 *  • Canvas particle system: shells launch from the bottom of the screen,
 *    climb, and burst into one of seven kinds (chrysanthemum, peony,
 *    willow, ring, palm, brocade, multi-break). Sparks cool from white-hot
 *    through gold to a deep ember as they die.
 *  • One animation loop, a reused particle pool, sparks drawn in batches by
 *    colour; the amount of detail adapts to the device and to how fast it
 *    is actually drawing.
 *  • Sound is synthesised with the Web Audio API (no files to load): a
 *    rising whoosh or whistle, a deep layered boom, and crackling tails.
 *    It only starts from the tap on the star; if audio isn't available the
 *    show simply runs silently.
 *  • With "reduce motion" the shells don't fly: a few soft bursts glow
 *    and fade where they are.
 */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const rnd = Math.random;
  const R = (a, b) => a + rnd() * (b - a);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  // ───────────── colour: each spark cools from hot to ember ─────────────
  const RAMPS = {
    gold:      [[255, 248, 228], [255, 216, 146], [236, 164, 86], [150, 72, 44]],
    champagne: [[255, 252, 242], [248, 230, 196], [214, 185, 141], [120, 92, 74]],
    red:       [[255, 236, 228], [244, 150, 138], [204, 84, 88], [100, 32, 44]],
    rose:      [[255, 242, 238], [246, 198, 186], [210, 136, 128], [110, 62, 66]],
    white:     [[255, 255, 255], [248, 242, 236], [206, 196, 192], [100, 92, 96]],
    wine:      [[255, 228, 230], [222, 120, 134], [166, 62, 82], [80, 24, 38]]
  };
  const RAMP_NAMES = Object.keys(RAMPS);
  const STEPS = 20;                 // colour/alpha steps along a spark's life
  const WIDTHS = [1, 1.7, 2.6, 3.6];
  const COLORS = RAMP_NAMES.map(function (name) {
    const r = RAMPS[name], out = [];
    for (let s = 0; s < STEPS; s++) {
      const t = s / (STEPS - 1), f = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(f)), u = f - i;
      const c = [0, 1, 2].map((k) => Math.round(r[i][k] + (r[i + 1][k] - r[i][k]) * u));
      const a = Math.pow(1 - t, 0.9) * 0.95 + 0.05 * (1 - t);
      out.push("rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")");
    }
    return out;
  });
  const RAMP = {};
  RAMP_NAMES.forEach((n, i) => (RAMP[n] = i));

  // ───────────── sound ─────────────
  function Sound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, out = null, noise = null, brown = null;

    function noiseBuffer(seconds, brownish) {
      const len = Math.floor(ctx.sampleRate * seconds);
      const b = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = rnd() * 2 - 1;
        if (brownish) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
      return b;
    }

    // must run inside the tap on the star
    function start() {
      if (!AC) return false;
      try {
        ctx = new AC();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.3;
        out = ctx.createGain();
        out.gain.value = 0.6;
        out.connect(comp).connect(ctx.destination);
        noise = noiseBuffer(2.5, false);
        brown = noiseBuffer(3, true);
        if (ctx.state === "suspended") ctx.resume();
        return true;
      } catch (e) {
        ctx = null;
        return false;
      }
    }

    function chain(pan) {
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (p) { p.pan.value = Math.max(-0.9, Math.min(0.9, pan)); p.connect(out); return p; }
      return out;
    }
    function src(buf, at, rate) {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate || 1;
      s.start(at, rnd() * (buf.duration - 1.2));
      return s;
    }
    function env(g, at, peak, attack, decay) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    }

    // the shell leaving the mortar and climbing: a soft whoosh, sometimes a whistle
    function launch(dur, pan, whistle) {
      if (!ctx) return;
      try {
        const at = ctx.currentTime, dest = chain(pan);
        const n = src(noise, at, R(0.8, 1.1));
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(R(500, 700), at);
        bp.frequency.exponentialRampToValueAtTime(R(1800, 2600), at + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(R(0.05, 0.08), at + 0.08);
        g.gain.exponentialRampToValueAtTime(0.02, at + dur * 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        n.connect(bp).connect(g).connect(dest);
        n.stop(at + dur + 0.05);
        // the thump of the mortar itself
        const m = ctx.createOscillator(), mg = ctx.createGain();
        m.frequency.setValueAtTime(R(120, 150), at);
        m.frequency.exponentialRampToValueAtTime(50, at + 0.12);
        env(mg, at, 0.12, 0.004, 0.16);
        m.connect(mg).connect(dest);
        m.start(at);
        m.stop(at + 0.2);
        if (whistle) {
          const o = ctx.createOscillator(), og = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(R(900, 1200), at + 0.05);
          o.frequency.exponentialRampToValueAtTime(R(2300, 3000), at + dur);
          lfo.frequency.value = R(14, 22);
          lg.gain.value = R(18, 40);
          lfo.connect(lg).connect(o.frequency);
          og.gain.setValueAtTime(0.0001, at);
          og.gain.exponentialRampToValueAtTime(0.022, at + 0.2);
          og.gain.exponentialRampToValueAtTime(0.0001, at + dur);
          o.connect(og).connect(dest);
          o.start(at + 0.05); lfo.start(at + 0.05);
          o.stop(at + dur + 0.05); lfo.stop(at + dur + 0.05);
        }
      } catch (e) { /* sound is a bonus */ }
    }

    // the burst: a deep thump, a rolling body and a sharp crack on top;
    // bigger shells are louder and a touch further away
    function boom(size, pan, delay) {
      if (!ctx) return;
      try {
        const at = ctx.currentTime + delay, dest = chain(pan);
        const th = ctx.createOscillator(), tg = ctx.createGain();
        th.frequency.setValueAtTime(R(62, 78), at);
        th.frequency.exponentialRampToValueAtTime(R(32, 40), at + 0.35);
        env(tg, at, 0.55 * size, 0.006, R(0.8, 1.2));
        th.connect(tg).connect(dest);
        th.start(at);
        th.stop(at + 1.4);

        const b = src(brown, at, R(0.7, 1));
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(R(900, 1300), at);
        lp.frequency.exponentialRampToValueAtTime(R(140, 200), at + 1.2);
        const bg = ctx.createGain();
        env(bg, at, 0.9 * size, 0.008, R(1.6, 2.6));
        b.connect(lp).connect(bg).connect(dest);
        b.stop(at + 3);

        const c = src(noise, at, R(0.9, 1.2));
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = R(1600, 2600);
        const cg = ctx.createGain();
        env(cg, at, R(0.18, 0.3) * size, 0.002, R(0.1, 0.18));
        c.connect(hp).connect(cg).connect(dest);
        c.stop(at + 0.35);
      } catch (e) { /* ignore */ }
    }

    // a scatter of tiny pops: never the same twice
    function crackle(dur, density, pan, delay) {
      if (!ctx) return;
      try {
        const dest = chain(pan);
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2400;
        hp.connect(dest);
        const n = Math.round(dur * density);
        for (let i = 0; i < n; i++) {
          const at = ctx.currentTime + delay + Math.pow(rnd(), 1.4) * dur;
          const s = src(noise, at, R(0.8, 1.6));
          const g = ctx.createGain();
          env(g, at, R(0.03, 0.14), 0.001, R(0.008, 0.03));
          s.connect(g).connect(hp);
          s.stop(at + 0.05);
        }
      } catch (e) { /* ignore */ }
    }

    function stop() {
      if (!ctx) return;
      const c = ctx;
      ctx = null;
      try {
        out.gain.setTargetAtTime(0, c.currentTime, 0.3);
        setTimeout(function () { c.close().catch(function () {}); }, 1500);
      } catch (e) { /* ignore */ }
    }

    return { start: start, launch: launch, boom: boom, crackle: crackle, stop: stop, get on() { return !!ctx; } };
  }

  // ───────────── the show ─────────────
  // [launch time s, kind, x 0–1, burst height 0–1 from the top, size, colour]
  const SHOW = [
    // 1. one shell, alone in the dark
    [1.3, "chrysanthemum", 0.5, 0.3, 1.05, "gold"],
    // 2. large shells across the sky
    [4.6, "willow", 0.27, 0.27, 0.9, "gold"],
    [5.3, "peony", 0.74, 0.25, 0.82, "red"],
    [6.2, "ring", 0.42, 0.21, 0.72, "champagne"],
    [6.9, "palm", 0.68, 0.33, 0.9, "gold"],
    [7.8, "brocade", 0.48, 0.24, 1.0, "gold"],
    // 3. overlapping colours and shapes
    [9.6, "peony", 0.28, 0.3, 0.78, "rose"],
    [9.75, "peony", 0.72, 0.3, 0.78, "champagne"],
    [10.5, "multibreak", 0.5, 0.2, 0.85, "champagne"],
    [11.6, "ring", 0.22, 0.26, 0.62, "white"],
    [11.85, "ring", 0.78, 0.24, 0.62, "red"],
    [12.4, "chrysanthemum", 0.56, 0.32, 0.92, "gold"],
    [13.3, "palm", 0.3, 0.36, 0.8, "gold"],
    [13.5, "peony", 0.82, 0.2, 0.7, "wine"],
    [14.4, "brocade", 0.62, 0.2, 0.92, "gold"],
    [14.6, "multibreak", 0.3, 0.24, 0.72, "red"],
    // a breath before the end
    [16.3, "willow", 0.5, 0.2, 1.1, "gold"],
    // 4. finale
    [18.5, "peony", 0.2, 0.3, 0.7, "red"],
    [18.8, "peony", 0.8, 0.28, 0.7, "champagne"],
    [19.1, "ring", 0.5, 0.24, 0.72, "white"],
    [19.4, "chrysanthemum", 0.34, 0.22, 0.82, "gold"],
    [19.6, "chrysanthemum", 0.66, 0.22, 0.82, "gold"],
    [20.0, "multibreak", 0.5, 0.3, 0.8, "rose"],
    [20.2, "palm", 0.17, 0.32, 0.76, "gold"],
    [20.4, "palm", 0.83, 0.32, 0.76, "gold"],
    [21.1, "brocade", 0.24, 0.2, 1.0, "gold"],
    [21.1, "brocade", 0.76, 0.2, 1.0, "gold"],
    [21.25, "chrysanthemum", 0.5, 0.17, 1.2, "champagne"],
    [21.45, "willow", 0.5, 0.26, 1.2, "gold"]
    // 5. the willows hang, the last glitter fades, and the room returns
  ];
  const SHOW_END = 28;          // seconds: after this, fade back to the room

  function Fireworks(opts) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sky = document.getElementById("sky");
    const canvas = document.getElementById("skyCanvas");
    const ctx = canvas.getContext("2d");
    const sound = Sound();
    let W = 0, H = 0, dpr = 1, unit = 1, q = 1;
    let running = false, raf = 0, last = 0, clock = 0, next = 0, ending = false, endTimer = 0;
    let slowFrames = 0;
    const pool = [], live = [], rockets = [], timers = [], flashes = [];
    const buckets = [];

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 1.75);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      // size of a big burst: wide on a desktop, nearly the full width on a phone
      unit = Math.min(W * 0.6, H * 0.42);
      q = Math.max(0.42, Math.min(1, (W * H) / (1280 * 800)));
    }

    // ── particles ──
    function spark() {
      const p = pool.pop() || {};
      p.age = 0; p.tail = 0.04; p.w = 1; p.glitter = 0; p.emit = 0; p.emitT = 0; p.emitRamp = 0;
      p.child = 0; p.crackle = 0; p.hot = 0; p.still = 0;
      live.push(p);
      return p;
    }
    function cap() { return 2800 * q; }

    // a random direction on a sphere, seen from the side: dense in the
    // middle, crisp at the rim, like a real shell
    function sphere(p, speed) {
      const z = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - z * z);
      p.vx = Math.cos(a) * r * speed;
      p.vy = Math.sin(a) * r * speed;
    }

    // velocity with drag k (1/s) that travels about `dist` px
    function burstOf(x, y, n, dist, k, life, ramp, setup) {
      const room = Math.max(0, Math.min(n, cap() - live.length));
      for (let i = 0; i < room; i++) {
        const p = spark();
        p.x = x; p.y = y; p.k = k; p.life = life * R(0.85, 1.15); p.ramp = ramp;
        p.g = H * 0.07;
        sphere(p, dist * k * R(0.94, 1.04));
        setup && setup(p, i, room);
      }
    }

    const KINDS = {
      chrysanthemum: function (x, y, size, ramp) {
        const d = unit * size;
        burstOf(x, y, Math.round(300 * q + 40), d, 2.3, 2.3, ramp, function (p) {
          p.tail = 0.11; p.w = 1; p.g = H * 0.06;
          if (rnd() < 0.5) p.glitter = 0.7;     // the ends shimmer
        });
        burstOf(x, y, Math.round(40 * q), d * 0.35, 2.6, 1.2, RAMP.white, function (p) { p.tail = 0.05; p.w = 1; });
        return 0.4;
      },
      peony: function (x, y, size, ramp) {
        const d = unit * size * 0.95;
        burstOf(x, y, Math.round(220 * q + 30), d, 2.7, 1.6, ramp, function (p) { p.tail = 0.025; p.w = 2; p.g = H * 0.08; });
        // a small pistil of another colour in the heart
        const core = ramp === RAMP.gold ? RAMP.white : RAMP.gold;
        burstOf(x, y, Math.round(60 * q), d * 0.42, 2.9, 1.3, core, function (p) { p.tail = 0.02; p.w = 1; });
        return 0.15;
      },
      willow: function (x, y, size, ramp) {
        const d = unit * size * 0.9;
        burstOf(x, y, Math.round(150 * q + 20), d, 3.2, R(3.6, 4.4), ramp, function (p) {
          p.tail = 0.07; p.w = 1; p.g = H * 0.045;
          p.emit = 0.06; p.emitRamp = RAMP.gold;   // long golden threads
        });
        return 0.1;
      },
      ring: function (x, y, size, ramp) {
        const d = unit * size, n = Math.round(90 * q + 24);
        const tilt = R(0, TAU), squash = R(0.45, 1);
        const room = Math.max(0, Math.min(n, cap() - live.length));
        for (let i = 0; i < room; i++) {
          const p = spark(), a = (i / room) * TAU;
          const ux = Math.cos(a), uy = Math.sin(a) * squash;
          const s = d * 2.4;
          p.x = x; p.y = y; p.k = 2.4; p.life = 1.7 * R(0.95, 1.05); p.ramp = ramp; p.g = H * 0.06;
          p.vx = (ux * Math.cos(tilt) - uy * Math.sin(tilt)) * s;
          p.vy = (ux * Math.sin(tilt) + uy * Math.cos(tilt)) * s;
          p.tail = 0.035; p.w = 2;
        }
        burstOf(x, y, Math.round(24 * q), d * 0.2, 2.6, 1, RAMP.white, function (p) { p.w = 1; });
        return 0.1;
      },
      palm: function (x, y, size, ramp) {
        const d = unit * size, n = 7 + Math.floor(rnd() * 3), off = rnd() * TAU;
        for (let i = 0; i < n; i++) {
          const p = spark(), a = off + (i / n) * TAU + R(-0.12, 0.12);
          p.x = x; p.y = y; p.k = 1.5; p.life = R(1.7, 2.1); p.ramp = ramp; p.g = H * 0.12;
          const s = d * 1.5 * R(0.9, 1.05);
          p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - d * 0.25;
          p.tail = 0.06; p.w = 3; p.emit = 0.018; p.emitRamp = ramp;   // thick branches
        }
        burstOf(x, y, Math.round(30 * q), d * 0.18, 3, 0.7, RAMP.white, function (p) { p.w = 1; });
        return 0.2;
      },
      brocade: function (x, y, size, ramp) {
        const d = unit * size;
        burstOf(x, y, Math.round(200 * q + 30), d, 2.1, R(2.8, 3.3), ramp, function (p) {
          p.tail = 0.08; p.w = 1; p.g = H * 0.05; p.glitter = 1;
          p.emit = 0.09; p.emitRamp = RAMP.champagne;
        });
        return 0.9;
      },
      multibreak: function (x, y, size, ramp) {
        const d = unit * size * 0.8;
        burstOf(x, y, Math.round(140 * q + 20), d, 2.6, 1.5, ramp, function (p) { p.tail = 0.04; p.w = 2; });
        // then a handful of small shells break around it
        const n = 4 + Math.floor(rnd() * 3), small = [RAMP.white, RAMP.gold, RAMP.red, RAMP.champagne];
        for (let i = 0; i < n; i++) {
          const a = rnd() * TAU, r = d * R(0.45, 0.85);
          const bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r * 0.85 + d * 0.12;
          later(R(0.55, 0.95), function () {
            const sr = pick(small);
            burstOf(bx, by, Math.round(55 * q + 10), d * R(0.24, 0.34), 3, 1.1, sr, function (p) { p.tail = 0.03; p.w = 1; p.crackle = rnd() < 0.3 ? 1 : 0; });
            flash(bx, by, d * 0.3, 0.2);
            sound.boom(0.35, (bx / W) * 2 - 1, 0.03);
            sound.crackle(0.8, 30, (bx / W) * 2 - 1, 0.05);
          });
        }
        return 0.3;
      }
    };

    function later(sec, fn) { timers.push({ at: clock + sec, fn: fn }); }
    function flash(x, y, r, a) { flashes.push({ x: x, y: y, r: r, a: a, age: 0 }); }

    // ── shells ──
    function fire(kind, fx, fy, size, rampName) {
      const x0 = W * (fx + R(-0.03, 0.03)), y0 = H + 10;
      // a tall phone screen has more sky: let the shells climb less high
      const tall = 1 + Math.max(0, Math.min(0.45, (H / W - 1) * 0.4));
      const tx = W * fx + R(-0.04, 0.04) * W, ty = H * (fy * tall + R(-0.02, 0.02));
      const t = R(1.15, 1.6) * (reduceMotion ? 0 : 1);
      const h = y0 - ty, g = (2 * h) / (t * t);
      rockets.push({ x: x0, y: y0, vx: (tx - x0) / t, vy: -g * t, g: g, t: t, age: 0, kind: kind, size: size, ramp: RAMP[rampName], trailT: 0 });
      sound.launch(t, (x0 / W) * 2 - 1, rnd() < 0.4);
    }

    function explode(r) {
      const size = r.size * R(0.95, 1.05);
      const pan = (r.x / W) * 2 - 1;
      const crackly = KINDS[r.kind](r.x, r.y, size, r.ramp);
      flash(r.x, r.y, unit * size * 0.7, 0.26);
      // light travels faster than sound: the bigger, higher shells boom a moment later
      const delay = 0.04 + size * 0.12;
      sound.boom(Math.min(1.2, 0.6 + size * 0.5), pan, delay);
      if (crackly > 0.2) sound.crackle(R(1.2, 2), 40 * crackly, pan, delay + R(0.5, 0.9));
    }

    // reduced motion: a burst glows where it is and fades; nothing flies
    function stillBurst(fx, fy, size, rampName) {
      const x = W * fx, y = H * fy, d = unit * size * 0.8, n = Math.round(120 * q + 30), ramp = RAMP[rampName];
      // a drawn picture of a burst: rays that never move, only glow and fade
      for (let i = 0; i < n; i++) {
        const p = spark(), a = (i / n) * TAU + R(-0.02, 0.02), r = d * R(0.55, 1);
        p.x = x + Math.cos(a) * r; p.y = y + Math.sin(a) * r;
        p.vx = Math.cos(a) * r * 0.5; p.vy = Math.sin(a) * r * 0.5; p.k = 0; p.g = 0;
        p.life = R(2.6, 3.4); p.ramp = ramp; p.w = rnd() < 0.35 ? 2 : 1; p.tail = 0.45; p.still = 1;
      }
      sound.boom(0.4, (x / W) * 2 - 1, 0);
    }

    // ── one frame ──
    function frame(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
      last = ts;
      clock += dt;

      // if the device struggles, ask less of it for the rest of the show
      if (dt > 0.03) { if (++slowFrames > 20) { q = Math.max(0.3, q * 0.8); slowFrames = 0; } } else slowFrames = Math.max(0, slowFrames - 1);

      // choreography
      if (!ending) {
        while (next < SHOW.length && clock >= SHOW[next][0]) {
          const s = SHOW[next++];
          if (reduceMotion) { if (next % 4 === 1) stillBurst(s[2], s[3] + 0.06, s[4], s[5]); }
          else fire(s[1], s[2], s[3], s[4], s[5]);
        }
        if (clock >= SHOW_END || (next >= SHOW.length && !rockets.length && !live.length && clock > SHOW[SHOW.length - 1][0] + 3)) finish();
      }
      for (let i = timers.length - 1; i >= 0; i--) {
        if (clock >= timers[i].at) { const t = timers[i]; timers.splice(i, 1); t.fn(); }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      // the sky lights up for a moment around each burst
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        const a = f.a * Math.pow(Math.max(0, 1 - f.age / 0.45), 2);
        if (a <= 0.003) { flashes.splice(i, 1); continue; }
        const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        gr.addColorStop(0, "rgba(255, 226, 180," + a.toFixed(3) + ")");
        gr.addColorStop(1, "rgba(255, 226, 180, 0)");
        ctx.fillStyle = gr;
        ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }

      // rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.age += dt;
        r.vy += r.g * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        // a thin trail of falling sparks
        r.trailT -= dt;
        if (r.trailT <= 0 && live.length < cap()) {
          r.trailT = 0.016;
          const p = spark();
          p.x = r.x + R(-1, 1); p.y = r.y; p.vx = R(-12, 12); p.vy = R(10, 50); p.k = 2; p.g = H * 0.15;
          p.life = R(0.35, 0.6); p.ramp = RAMP.gold; p.w = 1; p.tail = 0.02; p.child = 1;
        }
        if (r.age >= r.t) { rockets.splice(i, 1); explode(r); }
      }

      // sparks
      for (let i = buckets.length - 1; i >= 0; i--) if (buckets[i]) buckets[i].length = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.age += dt;
        if (p.age >= p.life) {
          if (p.crackle) {
            for (let k = 0; k < 4; k++) {
              const c = spark();
              c.x = p.x + R(-8, 8); c.y = p.y + R(-8, 8); c.vx = 0; c.vy = 0; c.k = 0; c.g = 0;
              c.life = R(0.06, 0.14); c.ramp = RAMP.white; c.w = 1; c.tail = 0; c.child = 1;
            }
          }
          live[i] = live[live.length - 1];
          live.pop();
          pool.push(p);
          continue;
        }
        if (!p.still) {                       // still: reduced-motion picture
          const drag = Math.exp(-p.k * dt);
          p.vx *= drag;
          p.vy = p.vy * drag + p.g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.emit) {
            p.emitT -= dt;
            if (p.emitT <= 0 && live.length < cap()) {
              p.emitT = p.emit;
              const c = spark();
              c.x = p.x; c.y = p.y; c.vx = p.vx * 0.05; c.vy = p.vy * 0.05 + 8; c.k = 3; c.g = H * 0.02;
              c.life = R(0.5, 0.9) * (p.w >= 3 ? 0.8 : 1); c.ramp = p.emitRamp; c.w = p.w >= 3 ? 2 : 1; c.tail = 0; c.child = 1;
            }
          }
        }
        const t = p.age / p.life;
        if (p.glitter && t > 1 - p.glitter && rnd() < 0.45) continue;      // shimmer
        const step = Math.min(STEPS - 1, Math.floor(t * STEPS) + (p.child ? 3 : 0));
        const key = (p.ramp * STEPS + step) * 4 + p.w;
        (buckets[key] || (buckets[key] = [])).push(p);
      }

      ctx.lineCap = "round";
      for (let key = 0; key < buckets.length; key++) {
        const b = buckets[key];
        if (!b || !b.length) continue;
        const w = key % 4, cs = (key - w) / 4, ramp = Math.floor(cs / STEPS), step = cs % STEPS;
        ctx.strokeStyle = COLORS[ramp][step];
        ctx.lineWidth = WIDTHS[w] * (1 - step / (STEPS * 1.6));
        ctx.beginPath();
        for (let j = 0; j < b.length; j++) {
          const p = b[j];
          ctx.moveTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail);
          ctx.lineTo(p.x + 0.3, p.y);
        }
        ctx.stroke();
      }
      // rocket heads, bright and small
      if (rockets.length) {
        ctx.fillStyle = "rgba(255, 244, 222, 0.95)";
        ctx.beginPath();
        for (let i = 0; i < rockets.length; i++) { const r = rockets[i]; ctx.moveTo(r.x + 2, r.y); ctx.arc(r.x, r.y, 2, 0, TAU); }
        ctx.fill();
      }

      raf = requestAnimationFrame(frame);
    }

    function onKey(e) { if (e.key === "Escape") finish(); }

    function finish() {
      if (ending || !running) return;
      ending = true;
      sky.classList.remove("is-on");
      opts.onFading && opts.onFading();
      sound.stop();
      clearTimeout(endTimer);
      endTimer = setTimeout(cleanup, reduceMotion ? 400 : 1800);
    }

    function cleanup() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("keydown", onKey);
      live.length = 0; rockets.length = 0; timers.length = 0; flashes.length = 0; pool.length = 0;
      buckets.length = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = canvas.height = 0;        // give the memory back
      sky.hidden = true;
      opts.onEnd && opts.onEnd();
    }

    return {
      get running() { return running; },
      play: function (muted) {
        if (running) return false;           // one show at a time
        running = true; ending = false; clock = 0; next = 0; last = 0; slowFrames = 0;
        if (!muted) sound.start();           // inside the tap: sound is allowed
        resize();
        window.addEventListener("resize", resize);
        document.addEventListener("keydown", onKey);
        sky.hidden = false;
        void sky.offsetWidth;
        sky.classList.add("is-on");
        raf = requestAnimationFrame(frame);
        return true;
      },
      stop: finish
    };
  }

  window.Fireworks = Fireworks;
})();

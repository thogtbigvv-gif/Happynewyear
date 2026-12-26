/*
 * Hanabi — a short, choreographed fireworks show, started from the star
 * on top of the tree.
 *
 *  • Three canvases, like a long-exposure photograph of real fireworks:
 *      slow  — fades over about a second: willows, palms, brocade and the
 *              finale's golden kamuro leave long hanging streams here;
 *      fast  — fades in a fraction of a second: rocket trails and the
 *              crisp charcoal tails of chrysanthemums;
 *      sharp — cleared every frame: peony stars, glitter, embers, flashes.
 *    Trails are real paths, not long particle chains, so the shells can be
 *    huge without needing tens of thousands of sparks.
 *  • Physics: every star leaves the shell at its own speed (with a little
 *    irregularity so bursts are never perfect circles), slows with air
 *    resistance, falls with gravity and drifts with a light wind. Stars
 *    burn white-hot, cool through their colour and die out as embers.
 *  • One animation loop, a reused particle pool, sparks drawn in batches by
 *    colour; the particle budget follows the screen and how fast the device
 *    is actually drawing.
 *  • Sound is synthesised with the Web Audio API (no files): the mortar's
 *    thump and the rising hiss, a deep boom whose size follows the shell,
 *    echoing off the night, crackle and sizzle timed to what is seen.
 *    It only starts from the tap on the star; without audio the show runs
 *    silently.
 *  • Each show is a variation on the same score (see compose()): mirrored
 *    or not, shells shifted, swapped for related kinds and colours, some
 *    launched at a slant. Light is a soft bloom, never a hard white flash.
 *  • A close button (and Escape) ends the show at any moment.
 *  • With "reduce motion" nothing flies: a few still bursts glow and fade.
 */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const rnd = Math.random;
  const R = (a, b) => a + rnd() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ───────────── colour: white-hot → colour → ember ─────────────
  const RAMPS = {
    gold:      [[255, 250, 236], [255, 224, 156], [246, 180, 92], [196, 112, 52], [90, 40, 24]],
    champagne: [[255, 253, 246], [253, 238, 208], [228, 199, 152], [164, 124, 92], [70, 50, 44]],
    red:       [[255, 240, 232], [255, 156, 134], [226, 72, 72], [150, 32, 44], [60, 14, 22]],
    rose:      [[255, 245, 240], [252, 204, 192], [224, 144, 138], [150, 84, 88], [60, 30, 36]],
    white:     [[255, 255, 255], [255, 251, 242], [238, 230, 222], [170, 160, 160], [70, 64, 68]],
    willow:    [[255, 238, 196], [252, 200, 116], [226, 144, 64], [164, 86, 36], [72, 32, 16]],
    glitter:   [[255, 255, 252], [255, 246, 220], [252, 226, 172], [204, 162, 110], [90, 70, 50]],
    sea:       [[240, 255, 252], [178, 232, 222], [104, 184, 178], [52, 112, 112], [20, 44, 46]]
  };
  const NAMES = Object.keys(RAMPS);
  const RAMP = {};
  NAMES.forEach((n, i) => (RAMP[n] = i));
  const STEPS = 24;
  const WIDTHS = [0.9, 1.3, 1.8, 2.5, 3.4];
  const NW = WIDTHS.length;
  const COLORS = NAMES.map(function (name) {
    const r = RAMPS[name], out = [];
    for (let s = 0; s < STEPS; s++) {
      const t = s / (STEPS - 1);
      const f = Math.pow(t, 0.62) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(f)), u = f - i;
      const c = [0, 1, 2].map((k) => Math.round(r[i][k] + (r[i + 1][k] - r[i][k]) * u));
      // a star burns bright for most of its life, then dies out quickly
      const a = t < 0.55 ? 1 - 0.22 * (t / 0.55) : 0.78 * Math.pow((1 - t) / 0.45, 1.4);
      out.push("rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")");
    }
    return out;
  });

  // layers
  const SHARP = 0, FAST = 1, SLOW = 2, EMBER = 3;

  // ───────────── sound ─────────────
  function Sound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, out = null, verb = null, noise = null, brown = null;

    function buffer(seconds, brownish) {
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
    // the night's echo: a few seconds of decaying noise, a little different in each ear
    function impulse(seconds) {
      const sr = ctx.sampleRate, len = Math.floor(sr * seconds);
      const b = ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          d[i] = (rnd() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
        }
      }
      return b;
    }

    // must run inside the tap on the star
    function start() {
      if (!AC) return false;
      try {
        ctx = new AC();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 10;
        comp.ratio.value = 5;
        comp.attack.value = 0.003;
        comp.release.value = 0.35;
        out = ctx.createGain();
        out.gain.value = 0.5;
        out.connect(comp);
        comp.connect(ctx.destination);
        verb = ctx.createConvolver();
        verb.buffer = impulse(2.8);
        const vg = ctx.createGain();
        vg.gain.value = 0.55;
        verb.connect(vg);
        vg.connect(out);
        noise = buffer(2.5, false);
        brown = buffer(3, true);
        if (ctx.state === "suspended") ctx.resume();
        return true;
      } catch (e) {
        ctx = null;
        return false;
      }
    }

    function bus(pan, wet, level) {
      const g = ctx.createGain();
      if (level != null) g.gain.value = level;
      let p = out;
      if (ctx.createStereoPanner) {
        p = ctx.createStereoPanner();
        p.pan.value = clamp(pan, -0.85, 0.85);
        p.connect(out);
      }
      g.connect(p);
      if (wet > 0) {
        const s = ctx.createGain();
        s.gain.value = wet;
        g.connect(s);
        s.connect(verb);
      }
      return g;
    }
    function src(buf, at, rate, stopAt) {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate || 1;
      s.start(at, rnd() * (buf.duration - 1.3));
      s.stop(stopAt);
      return s;
    }
    function env(g, at, peak, attack, decay) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    }
    function osc(type, at, f0, f1, glide, stopAt) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + glide);
      o.start(at);
      o.stop(stopAt);
      return o;
    }
    function filter(type, f, Q) {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      if (Q) b.Q.value = Q;
      return b;
    }

    // the lift charge's dull thump, then the shell hissing as it climbs
    function launch(dur, pan, whistle, big, level) {
      if (!ctx) return;
      try {
        const at = ctx.currentTime, dest = bus(pan, 0.12, level);
        const o = osc("sine", at, R(100, 125), 38, 0.18, at + 0.3), og = ctx.createGain();
        env(og, at, (big ? 0.4 : 0.28), 0.003, 0.24);
        o.connect(og).connect(dest);
        const n = src(brown, at, 1, at + 0.2), nl = filter("lowpass", 520), ng = ctx.createGain();
        env(ng, at, 0.22, 0.002, 0.12);
        n.connect(nl).connect(ng).connect(dest);
        const h = src(noise, at, R(0.85, 1.1), at + dur + 0.05), hb = ctx.createBiquadFilter(), hg = ctx.createGain();
        hb.type = "bandpass";
        hb.Q.value = 1.1;
        hb.frequency.setValueAtTime(R(320, 420), at);
        hb.frequency.exponentialRampToValueAtTime(R(1300, 1800), at + dur);
        hg.gain.setValueAtTime(0.0001, at);
        hg.gain.exponentialRampToValueAtTime(R(0.03, 0.045), at + 0.07);
        hg.gain.exponentialRampToValueAtTime(0.01, at + dur * 0.85);
        hg.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        h.connect(hb).connect(hg).connect(dest);
        if (whistle) {
          const w = osc("triangle", at + 0.06, R(900, 1150), R(2200, 2800), dur, at + dur + 0.05);
          const lfo = ctx.createOscillator(), lg = ctx.createGain(), wg = ctx.createGain();
          lfo.frequency.value = R(14, 22);
          lg.gain.value = R(16, 36);
          lfo.connect(lg).connect(w.frequency);
          lfo.start(at + 0.06);
          lfo.stop(at + dur + 0.05);
          wg.gain.setValueAtTime(0.0001, at);
          wg.gain.exponentialRampToValueAtTime(0.016, at + 0.2);
          wg.gain.exponentialRampToValueAtTime(0.0001, at + dur);
          w.connect(wg).connect(dest);
        }
      } catch (e) { /* sound is a bonus */ }
    }

    // the burst: a sub-bass punch, a rolling body, a sharp crack on top and
    // the echo; big shells are deeper, longer and further away
    function boom(size, pan, delay, sharp) {
      if (!ctx) return;
      try {
        const s = Math.min(1.7, size), at = ctx.currentTime + delay;
        const dest = bus(pan, 0.25 + 0.2 * s);
        const sub = osc("sine", at, R(56, 70) / (0.75 + 0.3 * s), 26, 0.5, at + 2.2), sg = ctx.createGain();
        env(sg, at, 0.5 * Math.pow(s, 0.8), 0.005, 0.45 + 0.55 * s);
        sub.connect(sg).connect(dest);

        const b = src(brown, at, R(0.7, 1), at + 3.2), lp = ctx.createBiquadFilter(), bg = ctx.createGain();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(R(1300, 1700) * (0.85 + 0.25 * sharp), at);
        lp.frequency.exponentialRampToValueAtTime(R(100, 140), at + 1 + 0.8 * s);
        env(bg, at, 0.72 * s, 0.004, 0.8 + 1.2 * s);
        b.connect(lp).connect(bg).connect(dest);

        const c = src(noise, at, R(0.9, 1.25), at + 0.4), hp = filter("highpass", R(1400, 2200)), cg = ctx.createGain();
        env(cg, at, (0.1 + 0.24 * sharp) * Math.min(1, s), 0.0015, 0.05 + 0.06 * s);
        c.connect(hp).connect(cg).connect(dest);

        if (s > 1.1) {           // the long roll of a very big shell
          const r = src(brown, at + 0.12, 0.6, at + 3.5), rl = filter("lowpass", 220), rg = ctx.createGain();
          env(rg, at + 0.12, 0.22 * s, 0.25, 2.6);
          r.connect(rl).connect(rg).connect(dest);
        }
      } catch (e) { /* ignore */ }
    }

    // the small break of a multi-break shell
    function pop(pan, delay) {
      if (!ctx) return;
      try {
        const at = ctx.currentTime + delay, dest = bus(pan, 0.3);
        const o = osc("sine", at, R(150, 190), 55, 0.12, at + 0.25), og = ctx.createGain();
        env(og, at, 0.18, 0.003, 0.16);
        o.connect(og).connect(dest);
        const n = src(noise, at, 1, at + 0.2), nb = filter("bandpass", R(900, 1400), 0.9), ng = ctx.createGain();
        env(ng, at, 0.14, 0.002, 0.09);
        n.connect(nb).connect(ng).connect(dest);
      } catch (e) { /* ignore */ }
    }

    // crackle: tiny pops in clusters, never the same twice
    function crackle(dur, density, pan, delay) {
      if (!ctx) return;
      try {
        const dest = bus(pan, 0.2), hp = filter("highpass", 2200);
        hp.connect(dest);
        const n = Math.min(70, Math.round(dur * density));
        let at = ctx.currentTime + delay;
        for (let i = 0; i < n; i++) {
          at += (rnd() < 0.3 ? R(0.06, 0.16) : R(0.004, 0.03)) * (dur / (n * 0.04));
          const s = src(noise, at, R(0.8, 1.7), at + 0.05), g = ctx.createGain();
          env(g, at, R(0.025, 0.11), 0.001, R(0.008, 0.028));
          s.connect(g).connect(hp);
        }
      } catch (e) { /* ignore */ }
    }

    // the soft sizzle of a willow or glitter falling
    function hiss(dur, pan, delay, level) {
      if (!ctx) return;
      try {
        const at = ctx.currentTime + delay, dest = bus(pan, 0.15);
        const n = src(noise, at, R(0.9, 1.1), at + dur + 0.1), hp = filter("highpass", 3600), g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(level, at + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        n.connect(hp).connect(g).connect(dest);
      } catch (e) { /* ignore */ }
    }

    function stop() {
      if (!ctx) return;
      const c = ctx;
      ctx = null;
      try {
        out.gain.setTargetAtTime(0, c.currentTime, 0.7);
        setTimeout(function () { c.close().catch(function () {}); }, 3200);
      } catch (e) { /* ignore */ }
    }

    return { start: start, launch: launch, boom: boom, pop: pop, crackle: crackle, hiss: hiss, stop: stop };
  }

  // ───────────── the show (about 13 seconds) ─────────────
  // [launch time s, kind, x 0–1, burst height 0–1 from the top, size, colour, second colour]
  const SHOW = [
    // 1. straight in: a big gold chrysanthemum, flanked at once
    [0.05, "chrysanthemum", 0.5, 0.34, 1.05, "gold", "white"],
    [0.35, "peony", 0.2, 0.42, 0.8, "red", "champagne"],
    [0.5, "peony", 0.8, 0.38, 0.8, "champagne", "red"],
    [1.15, "ring", 0.34, 0.3, 0.78, "white", "gold"],
    [1.35, "palm", 0.66, 0.44, 0.95, "gold"],
    [1.9, "brocade", 0.5, 0.26, 1.05, "gold"],
    // 2. building: shells overlap, shapes and colours answer each other
    [2.55, "doublebreak", 0.24, 0.32, 0.88, "rose", "gold"],
    [2.85, "peony", 0.78, 0.3, 0.85, "white", "sea"],
    [3.25, "chrysanthemum", 0.6, 0.42, 0.92, "champagne", "red"],
    [3.6, "willow", 0.36, 0.24, 1.0, "willow"],
    [4.0, "ring", 0.76, 0.34, 0.8, "red", "white"],
    [4.3, "multibreak", 0.5, 0.3, 0.9, "champagne"],
    [4.75, "palm", 0.2, 0.4, 0.95, "gold"],
    [4.95, "peony", 0.62, 0.24, 0.85, "rose", "white"],
    [5.3, "chrysanthemum", 0.84, 0.42, 0.85, "gold", "rose"],
    [5.6, "brocade", 0.4, 0.3, 1.0, "gold"],
    [6.0, "doublebreak", 0.66, 0.36, 0.85, "white", "red"],
    [6.2, "peony", 0.14, 0.3, 0.75, "red", "gold"],
    [6.55, "willow", 0.6, 0.26, 0.95, "willow"],
    [6.9, "ring", 0.3, 0.38, 0.75, "champagne", "red"],
    // 3. the finale: a barrage across the whole sky…
    [7.6, "peony", 0.1, 0.38, 0.95, "red", "gold"],
    [7.7, "peony", 0.9, 0.38, 0.95, "red", "gold"],
    [7.85, "chrysanthemum", 0.3, 0.3, 1.0, "gold", "white"],
    [7.95, "chrysanthemum", 0.7, 0.3, 1.0, "gold", "white"],
    [8.15, "palm", 0.5, 0.42, 1.05, "gold"],
    [8.35, "ring", 0.18, 0.26, 0.85, "red", "gold"],
    [8.4, "ring", 0.82, 0.26, 0.85, "red", "gold"],
    [8.6, "brocade", 0.36, 0.32, 1.1, "gold"],
    [8.65, "brocade", 0.64, 0.32, 1.1, "gold"],
    [8.9, "peony", 0.06, 0.46, 0.8, "rose", "red"],
    [8.9, "peony", 0.94, 0.46, 0.8, "rose", "red"],
    [9.05, "multibreak", 0.5, 0.24, 0.95, "rose"],
    [9.2, "willow", 0.2, 0.28, 1.05, "willow"],
    [9.25, "willow", 0.8, 0.28, 1.05, "willow"],
    // …then one enormous golden kamuro over everything, its willows hanging
    [9.45, "grand", 0.5, 0.3, 1.6, "willow", "champagne"]
  ];
  const SHOW_END = 13.2;        // seconds: the sky fades back to the room from here
  // With words to show, they are written as the golden streams of the last
  // burst hang over the sky, and the sky stays a while longer for them.
  const WORDS_AT = 10.9, WORDS_END = 16.2;

  // ── no two shows alike ──
  // Every run takes the score above and varies it: the whole show may be
  // mirrored, shells drift a little in time and place, some swap for a
  // related kind or a neighbouring colour, a few launch at a slant, and a
  // couple of small extra shells fill the gaps. Shells that answer each
  // other across the sky (same kind, height and size) stay a matching pair.
  const VARIANT = {
    peony: ["peony", "peony", "split", "chrysanthemum"],
    chrysanthemum: ["chrysanthemum", "chrysanthemum", "crossette", "split"],
    ring: ["ring", "ring", "crossette"],
    doublebreak: ["doublebreak", "doublebreak", "multibreak"],
    multibreak: ["multibreak", "multibreak", "doublebreak", "crossette"]
  };
  const NEAR = {
    gold: ["champagne"], champagne: ["gold", "white"], red: ["rose"], rose: ["red", "champagne"],
    white: ["champagne", "sea"], sea: ["white"]
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function compose() {
    const mirror = rnd() < 0.5, pairs = {}, out = [];
    SHOW.forEach(function (e, n) {
      const finale = e[0] >= 7.5;
      let kind = e[1], c1 = e[5], c2 = e[6], dist = 0;
      if (kind !== "grand") {
        const key = kind + e[3] + e[4];
        if (!pairs[key]) {
          pairs[key] = {
            // some shells burst far behind the others: smaller, higher, softer
            // and heard a moment later. A matching pair stays at one depth.
            dist: !finale && rnd() < 0.32 ? R(0.45, 0.85) : R(0, 0.18),
            kind: VARIANT[kind] && rnd() < 0.45 ? pick(VARIANT[kind]) : kind,
            c1: NEAR[c1] && rnd() < 0.3 ? pick(NEAR[c1]) : c1,
            c2: NEAR[c2] && rnd() < 0.4 ? pick(NEAR[c2]) : c2
          };
        }
        kind = pairs[key].kind; c1 = pairs[key].c1; c2 = pairs[key].c2; dist = pairs[key].dist;
      }
      let x = clamp(e[2] + R(-0.04, 0.04), 0.06, 0.94);
      if (mirror) x = 1 - x;
      // launch point: mostly straight up; some at a slant; the finale fans out
      let lx = 0;
      if (finale) lx = (0.5 - x) * R(0.18, 0.3);
      else if (rnd() < 0.35) lx = R(0.05, 0.12) * (x < 0.5 ? 1 : -1) * (rnd() < 0.7 ? 1 : -1);
      // sizes and heights vary more from shell to shell; a far one is
      // smaller and higher in the sky
      out.push([
        Math.max(0, e[0] + (n ? R(-0.08, 0.08) : 0)), kind, x,
        clamp(e[3] + R(-0.05, 0.05) - dist * 0.08, 0.12, 0.52), e[4] * R(0.86, 1.12) * (1 - 0.42 * dist), c1, c2, lx, dist
      ]);
    });
    // a couple of small shells in the quieter moments
    const extra = 1 + Math.floor(rnd() * 2), small = ["peony", "split", "crossette", "chrysanthemum"];
    const cols = ["gold", "champagne", "red", "rose", "white", "sea"];
    for (let k = 0; k < extra; k++) {
      out.push([R(1.6, 6.8), pick(small), R(0.12, 0.88), R(0.16, 0.42), R(0.5, 0.7), pick(cols), pick(cols), 0, R(0.3, 0.7)]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }

  function Fireworks(opts) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sky = document.getElementById("sky");
    const canvases = [document.getElementById("skyCanvas"), document.getElementById("skyFast"), document.getElementById("skySlow")];
    const ctxs = canvases.map((c) => c.getContext("2d"));
    const sctx = ctxs[SHARP], fctx = ctxs[FAST], lctx = ctxs[SLOW];
    const sound = Sound();
    let W = 0, H = 0, dpr = 1, unit = 1, q = 1, adapt = 1, budget = 4000, wind = 0;
    let running = false, raf = 0, last = 0, clock = 0, next = 0, ending = false, endTimer = 0, slowFrames = 0;
    let lit = 0, wash = 0, fastKeep = 1, slowKeep = 1, fastSeen = -9, slowSeen = -9, show = SHOW;
    const closeBtn = document.getElementById("skyClose");
    const wordsEl = document.getElementById("skyWords");
    const yearEl = document.getElementById("skyYear");
    let words = "", wordsShown = false, lead = "", leadState = 0;
    const pool = [], live = [], rockets = [], timers = [], flashes = [], smoke = [];
    const NB = NAMES.length * STEPS * NW;
    const buckets = [0, 1, 2, 3].map(function () { const a = []; for (let i = 0; i < NB; i++) a.push([]); return a; });
    let glow = null, puff = null;

    function sprite(size, stops) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d"), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach((s) => gr.addColorStop(s[0], s[1]));
      g.fillStyle = gr;
      g.fillRect(0, 0, size, size);
      return c;
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      // three full-screen canvases: phones get a slightly lighter resolution
      dpr = Math.min(window.devicePixelRatio || 1, Math.min(W, H) < 600 ? 1.25 : 1.5);
      canvases.forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      // a size-1 shell is about as wide as a phone screen and two thirds of a laptop's
      unit = Math.min(W * 0.47, H * 0.5);
      q = clamp((W * H) / (1280 * 800), 0.55, 1);
      budget = Math.round(2600 + 4400 * clamp((W * H) / (1440 * 900), 0, 1));
    }

    // ── particles ──
    function room(n) { return Math.max(0, Math.min(Math.round(n), Math.floor(budget * adapt) - live.length)); }
    function count(n) { return n * q * adapt; }
    function spark(layer) {
      const p = pool.pop() || {};
      p.layer = layer; p.age = 0; p.tail = 0; p.w = 1; p.emit = 0; p.emitT = 0; p.emitRamp = 0; p.emitLife = 0;
      p.strobe = 0; p.ph = rnd(); p.crackle = 0; p.split = 0; p.still = 0; p.k = 2; p.g = 0;
      live.push(p);
      return p;
    }

    // a burst is never a perfect circle: a gentle wobble in speed around it
    function shaper() {
      const a1 = R(0, TAU), a2 = R(0, TAU), m1 = R(0.03, 0.07), m2 = R(0.015, 0.04);
      return (a) => 1 + m1 * Math.sin(3 * a + a1) + m2 * Math.sin(5 * a + a2);
    }

    // stars thrown out on a sphere, seen from the side (dense in the middle,
    // crisp at the rim like a real shell). They travel about `d` px.
    function sphere(x, y, o) {
      const n = room(o.n), sh = o.shape || shaper(), sp = o.spread || 0.12;
      const k = o.k, ramp = RAMP[o.ramp], g = (o.g || 0.55) * unit, vx0 = o.vx0 || 0, vy0 = o.vy0 || 0;
      for (let i = 0; i < n; i++) {
        const p = spark(o.layer), z = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - z * z);
        const s = o.d * k * R(1 - sp, 1) * sh(a);
        p.x = p.px = x; p.y = p.py = y;
        p.vx = Math.cos(a) * r * s + vx0; p.vy = Math.sin(a) * r * s + vy0;
        p.k = k; p.g = g; p.life = o.life * R(0.82, 1.12); p.ramp = ramp; p.w = o.w || 1; p.tail = o.tail || 0;
        if (o.strobe) p.strobe = o.strobe;
        if (o.setup) o.setup(p, i);
      }
    }

    // embers falling off a star (palm fronds, brocade glitter)
    function emit(p) {
      if (live.length >= budget * adapt) return;
      const c = spark(EMBER);
      c.x = c.px = p.x; c.y = c.py = p.y;
      c.vx = p.vx * 0.08 + R(-6, 6); c.vy = p.vy * 0.08 + R(4, 16);
      c.k = 2.5; c.g = unit * 0.35; c.life = p.emitLife * R(0.7, 1.2); c.ramp = p.emitRamp; c.w = p.w > 2 ? 1 : 0;
      if (p.emitRamp === RAMP.glitter) c.strobe = 1;
    }

    // The light of a big burst falls on the sky around it and on the ground
    // below: soft pools of colour on their own layers, faded by the GPU.
    const lights = Array.prototype.slice.call(sky.querySelectorAll(".sky__light"));
    const ground = sky.querySelector(".sky__ground");
    let lightN = 0;
    function light(x, y, ramp, a) {
      if (!lights.length || reduceMotion) return;
      const col = RAMPS[ramp] ? RAMPS[ramp][1] : RAMPS.gold[1];
      const rgb = col[0] + "," + col[1] + "," + col[2];
      const el = lights[lightN++ % lights.length];
      el.getAnimations().forEach(function (an) { an.cancel(); });
      el.style.background = "radial-gradient(closest-side, rgba(" + rgb + ",.34), rgba(" + rgb + ",.1) 45%, transparent)";
      el.style.transform = "translate(" + x.toFixed(0) + "px," + y.toFixed(0) + "px) scale(" + (Math.max(W, H) * 1.2 / 96).toFixed(2) + ")";
      el.animate([{ opacity: 0 }, { opacity: a, offset: 0.06 }, { opacity: a * 0.35, offset: 0.35 }, { opacity: 0 }], { duration: 1900, easing: "ease-out" });
      if (ground) {
        ground.style.background = "radial-gradient(ellipse 70% 100% at " + ((x / W) * 100).toFixed(0) + "% 100%, rgba(" + rgb + ",.3), transparent 70%)";
        ground.getAnimations().forEach(function (an) { an.cancel(); });
        ground.animate([{ opacity: 0 }, { opacity: a, offset: 0.08 }, { opacity: 0 }], { duration: 2100, easing: "ease-out" });
      }
    }

    function later(sec, fn) { timers.push({ at: clock + sec, fn: fn }); }
    function flash(x, y, r, a, dur) { flashes.push({ x: x, y: y, r: r, a: a, age: 0, dur: dur || 0.22 }); }
    const panOf = (x) => (x / W) * 2 - 1;

    // ── the kinds of shell ──
    const KINDS = {
      // a sphere of gold stars with crisp charcoal tails; a white pistil
      chrysanthemum: function (x, y, d, c1, c2, r) {
        sphere(x, y, { n: count(320), d: d, k: 2.1, life: R(2.3, 2.8), layer: FAST, w: 2, ramp: c1, g: 0.5, spread: 0.14, strobe: 0.72, vx0: r.vx * 0.2 });
        sphere(x, y, { n: count(80), d: d * 0.42, k: 2.5, life: 1.4, layer: SHARP, w: 2, ramp: c2 || "white", tail: 0.035, vx0: r.vx * 0.2 });
        sound.crackle(1.4, 30, panOf(x), 0.2 + 2.1);
        return { flash: 1, sharp: 0.6 };
      },
      // a wide, two-layer ball of bright stars without tails
      peony: function (x, y, d, c1, c2, r) {
        sphere(x, y, { n: count(c1 === "white" ? 200 : 250), d: d * 0.95, k: 2.7, life: R(1.7, 2.1), layer: SHARP, w: c1 === "white" ? 2 : 3, ramp: c1, tail: 0.05, g: 0.55, spread: 0.1, vx0: r.vx * 0.2 });
        sphere(x, y, { n: count(120), d: d * 0.55, k: 2.9, life: 1.45, layer: SHARP, w: 2, ramp: c2 || "white", tail: 0.03, vx0: r.vx * 0.2 });
        return { flash: 0.9, sharp: 1 };
      },
      // long golden streams that droop and hang before they fade
      willow: function (x, y, d) {
        sphere(x, y, {
          n: count(130), d: d * 0.85, k: 2.5, life: R(4.2, 4.9), layer: SLOW, w: 1, ramp: "willow", g: 0.85, spread: 0.2, strobe: 0.78,
          setup: function (p) { if (rnd() < 0.2) { p.emit = 0.12; p.emitRamp = RAMP.glitter; p.emitLife = 0.7; } }
        });
        sphere(x, y, { n: count(36), d: d * 0.2, k: 3, life: 0.8, layer: SHARP, w: 1, ramp: "white", tail: 0.03 });
        sound.hiss(3.6, panOf(x), 0.3, 0.012);
        return { flash: 0.7, sharp: 0.3 };
      },
      // a few thick comets that rise, arc over and fall like palm fronds
      palm: function (x, y, d, c1) {
        const n = 7 + Math.floor(rnd() * 3), off = rnd() * TAU, ramp = RAMP[c1];
        for (let i = 0; i < n && room(1); i++) {
          const p = spark(SLOW), a = off + (i / n) * TAU + R(-0.15, 0.15), s = d * 1.45 * R(0.88, 1.05);
          p.x = p.px = x; p.y = p.py = y;
          p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - d * 0.45;
          p.k = 1.45; p.g = unit * 1.15; p.life = R(2.1, 2.5); p.ramp = ramp; p.w = 4;
          p.emit = 0.022; p.emitRamp = RAMP.gold; p.emitLife = 0.9;
        }
        sphere(x, y, { n: count(50), d: d * 0.22, k: 3, life: 0.8, layer: SHARP, w: 1, ramp: "white", tail: 0.03 });
        sound.hiss(2.2, panOf(x), 0.4, 0.008);
        return { flash: 1, sharp: 0.5 };
      },
      // a crown of gold streams shedding dense, twinkling glitter
      brocade: function (x, y, d, c1) {
        sphere(x, y, {
          n: count(210), d: d * 1.05, k: 1.9, life: R(2.9, 3.4), layer: SLOW, w: 1, ramp: c1, g: 0.6, spread: 0.12, strobe: 0.75,
          setup: function (p) { if (rnd() < 0.5) { p.emit = 0.07; p.emitRamp = RAMP.glitter; p.emitLife = 0.8; } }
        });
        sound.crackle(1.8, 34, panOf(x), 0.9);
        return { flash: 1, sharp: 0.5 };
      },
      // a clean tilted ring; a moment later a burst of another colour inside it
      ring: function (x, y, d, c1, c2, r) {
        const n = room(count(110)), tilt = R(0, TAU), squash = R(0.42, 0.95), ramp = RAMP[c1];
        for (let i = 0; i < n; i++) {
          const p = spark(SHARP), a = (i / n) * TAU, ux = Math.cos(a), uy = Math.sin(a) * squash, s = d * 0.95 * 2.5 * R(0.98, 1.02);
          p.x = p.px = x; p.y = p.py = y;
          p.vx = (ux * Math.cos(tilt) - uy * Math.sin(tilt)) * s + r.vx * 0.2;
          p.vy = (ux * Math.sin(tilt) + uy * Math.cos(tilt)) * s;
          p.k = 2.5; p.g = unit * 0.5; p.life = R(1.8, 2); p.ramp = ramp; p.w = 3; p.tail = 0.03;
        }
        later(0.38, function () {
          sphere(x, y + 6, { n: count(90), d: d * 0.42, k: 2.4, life: 1.6, layer: FAST, w: 1, ramp: c2 || "gold", strobe: 0.7 });
          flash(x, y, d * 0.4, 0.32, 0.18);
          sound.pop(panOf(x), 0.08);
        });
        return { flash: 0.8, sharp: 0.9 };
      },
      // two shells in one: a small burst, then a large one of another colour
      doublebreak: function (x, y, d, c1, c2) {
        sphere(x, y, { n: count(110), d: d * 0.5, k: 2.8, life: 1.3, layer: SHARP, w: 2, ramp: c1, tail: 0.03 });
        later(0.34, function () {
          sphere(x, y, { n: count(260), d: d * 1.05, k: 2.2, life: R(2.1, 2.5), layer: FAST, w: 1, ramp: c2 || "gold", g: 0.5, strobe: 0.72 });
          flash(x, y, d * 0.7, 0.5, 0.24);
          wash = Math.max(wash, 0.018);
          sound.boom(0.95, panOf(x), 0.12, 0.7);
        });
        return { flash: 0.6, sharp: 0.8 };
      },
      // a burst, then a ring of small delayed breaks that crackle
      multibreak: function (x, y, d, c1) {
        sphere(x, y, { n: count(150), d: d * 0.72, k: 2.6, life: 1.35, layer: SHARP, w: 2, ramp: c1, tail: 0.03 });
        const n = 5 + Math.floor(rnd() * 3), small = ["white", "gold", "red", "champagne", "rose"], off = rnd() * TAU;
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * TAU + R(-0.2, 0.2), rr = d * R(0.5, 0.78);
          const bx = x + Math.cos(a) * rr, by = y + Math.sin(a) * rr * 0.85 + d * 0.1;
          later(R(0.5, 0.85), function () {
            sphere(bx, by, {
              n: count(60), d: d * R(0.26, 0.34), k: 3, life: 1.05, layer: SHARP, w: 1, ramp: small[(i + 1) % small.length], tail: 0.03,
              setup: function (p) { if (rnd() < 0.35) p.crackle = 1; }
            });
            flash(bx, by, d * 0.3, 0.3, 0.16);
            sound.pop(panOf(bx), 0.06);
            sound.crackle(0.7, 40, panOf(bx), 0.06 + 0.9);
          });
        }
        return { flash: 0.8, sharp: 0.7 };
      },
      // stars that fly out, then each split into a small cross of four
      crossette: function (x, y, d, c1, c2, r) {
        const s2 = d * 0.75, ramp2 = RAMP[c2 || c1];
        sphere(x, y, {
          n: count(44), d: d * 0.66, k: 2.2, life: R(0.72, 0.86), layer: FAST, w: 2, ramp: c1, g: 0.35, spread: 0.08, vx0: r.vx * 0.2,
          setup: function (p) { p.split = s2; p.splitRamp = ramp2; }
        });
        sphere(x, y, { n: count(36), d: d * 0.2, k: 3, life: 0.7, layer: SHARP, w: 1, ramp: "white", tail: 0.03 });
        sound.crackle(0.6, 26, panOf(x), 0.8);
        return { flash: 0.7, sharp: 0.7 };
      },
      // a peony split down a tilted line: one colour each side
      split: function (x, y, d, c1, c2, r) {
        const axis = R(0, TAU), a1 = RAMP[c1], a2 = RAMP[c2 && c2 !== c1 ? c2 : c1 === "white" ? "gold" : "white"];
        sphere(x, y, {
          n: count(300), d: d * 0.95, k: 2.6, life: R(1.8, 2.2), layer: SHARP, w: 3, ramp: c1, tail: 0.05, g: 0.55, spread: 0.1, vx0: r.vx * 0.2,
          setup: function (p) { p.ramp = Math.cos(Math.atan2(p.vy, p.vx - r.vx * 0.2) - axis) > 0 ? a1 : a2; }
        });
        return { flash: 0.8, sharp: 0.9 };
      },
      // the finale: an enormous golden kamuro whose streams hang over the sky
      grand: function (x, y, d, c1, c2) {
        sphere(x, y, {
          n: count(430), d: d, k: 1.7, life: R(4.4, 5), layer: SLOW, w: 2, ramp: c1, g: 0.62, spread: 0.16, strobe: 0.7,
          setup: function (p) { if (rnd() < 0.25) { p.emit = 0.1; p.emitRamp = RAMP.glitter; p.emitLife = 0.9; } }
        });
        sphere(x, y, { n: count(200), d: d * 0.58, k: 2.2, life: 2.4, layer: FAST, w: 1, ramp: c2 || "champagne", strobe: 0.7 });
        sphere(x, y, { n: count(60), d: d * 0.22, k: 2.6, life: 1.2, layer: SHARP, w: 2, ramp: "white", tail: 0.03 });
        wash = Math.max(wash, 0.05);
        sound.crackle(2.6, 30, panOf(x), 1.6);
        sound.hiss(4.2, panOf(x), 0.5, 0.016);
        return { flash: 1.6, sharp: 0.8 };
      }
    };

    // ── shells ──
    function fire(entry) {
      const kind = entry[1], size = entry[4];
      // keep the shells nearer the middle on a narrow screen
      const fx = 0.5 + (entry[2] - 0.5) * (W < 600 ? 0.8 : 1);
      // a tall phone screen has more sky below: let the shells climb less high
      const tall = 1 + clamp((H / W - 1) * 0.4, 0, 0.45);
      const fy = entry[3] * tall;
      const x0 = W * (fx + (entry[7] || 0) + R(-0.025, 0.025)), y0 = H + 8;
      const tx = W * fx + R(-0.03, 0.03) * W, ty = H * (fy + R(-0.015, 0.015));
      // higher bursts take a little longer to get there
      const t = (0.72 + (1 - fy) * 0.6) * R(0.93, 1.07);
      const h = y0 - ty, g = (2 * h) / (t * t);
      rockets.push({
        x: x0, y: y0, px: x0, py: y0, bx: x0, vx: (tx - x0) / t, vy: -g * t, g: g, t: t, age: 0,
        // some shells wobble a little on the way up, as real ones do
        wob: rnd() < 0.4 ? R(1.5, 4) : 0, wf: R(9, 15),
        kind: kind, size: size, c1: entry[5], c2: entry[6], trailT: 0, smokeT: 0,
        dist: entry[8] || 0, w: (kind === "palm" || kind === "grand" ? 3.2 : 2) * (1 - 0.4 * (entry[8] || 0))
      });
      sound.launch(t, panOf(x0), rnd() < 0.3, size > 1.2, 1 - 0.55 * (entry[8] || 0));
    }

    function explode(r) {
      const size = r.size * R(0.96, 1.04), d = unit * size, far = r.dist || 0;
      const n0 = live.length;
      const fx = KINDS[r.kind](r.x, r.y, d, r.c1, r.c2, r);
      // A shell is a sphere, but seen a little from below or at a slant it
      // reads as a tilted oval; no two bursts keep quite the same shape.
      if (r.kind !== "ring" && r.kind !== "split" && rnd() < 0.7) {
        const th = R(-0.6, 0.6), sq = R(0.8, 0.97), c = Math.cos(th), sn = Math.sin(th);
        const bx = r.vx * 0.2;
        for (let i = n0; i < live.length; i++) {
          const p = live[i], vx = p.vx - bx;
          const u = vx * c + p.vy * sn, v = (-vx * sn + p.vy * c) * sq;
          p.vx = u * c - v * sn + bx; p.vy = u * sn + v * c;
        }
      }
      // far shells: finer stars
      if (far > 0.3) for (let i = n0; i < live.length; i++) if (live[i].w > 0) live[i].w--;
      // a soft bloom of light rather than a hard white flash
      flash(r.x, r.y, d * 0.55 * fx.flash, 0.55 * (1 - 0.4 * far), 0.24 + 0.08 * fx.flash);
      if (size >= 0.95 && far < 0.3) wash = Math.max(wash, 0.016 + 0.02 * (size - 0.95));
      // the smoke the burst leaves hangs in the sky, lit by the bursts after it
      for (let k = 0, m = 3 + Math.round(size * 3); k < m && smoke.length < 160; k++) {
        const a = R(0, TAU), rr = d * R(0.1, 0.55);
        smoke.push({ x: r.x + Math.cos(a) * rr, y: r.y + Math.sin(a) * rr * 0.8, r: d * R(0.14, 0.26), age: 0, life: R(3.2, 4.8), cloud: 1 });
      }
      if (size >= 0.85 && far < 0.4) light(r.x, r.y, r.c1, Math.min(1, 0.45 + (size - 0.85) * 0.9));
      // light outruns sound, and the burst is heard as the light peaks: near
      // shells at once, far ones a beat later and softer
      sound.boom(Math.min(1.7, 0.55 + size * 0.5) * (1 - 0.35 * far), panOf(r.x), 0.015 + far * 0.16 + (size > 1.3 ? 0.04 : 0), fx.sharp * (1 - 0.5 * far));
    }

    // reduced motion: a burst glows where it is and fades; nothing flies
    function stillBurst(entry) {
      const x = W * entry[2], y = H * (entry[3] + 0.06), d = unit * Math.min(1, entry[4]) * 0.8;
      const n = Math.round(140 * q), ramp = RAMP[entry[5] === "willow" ? "gold" : entry[5]];
      for (let i = 0; i < n; i++) {
        const p = spark(SHARP), a = (i / n) * TAU + R(-0.02, 0.02), r = d * R(0.55, 1);
        p.x = x + Math.cos(a) * r; p.y = y + Math.sin(a) * r;
        p.vx = Math.cos(a) * r * 0.5; p.vy = Math.sin(a) * r * 0.5;
        p.life = R(3.6, 4.4); p.ramp = ramp; p.w = rnd() < 0.4 ? 3 : 2; p.tail = 0.45; p.still = 1;
      }
      sound.boom(0.5, panOf(x), 0.05, 0.3);
    }

    // multiply a trail canvas toward transparent; small fades are saved up
    // and applied together so faint trails really do disappear
    function fade(c, keep) {
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "rgba(0,0,0," + (1 - keep).toFixed(3) + ")";
      c.fillRect(0, 0, W, H);
    }

    // ── one frame ──
    function frame(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
      last = ts;
      clock += dt;

      // if the device struggles, ask less of it for the rest of the show
      if (dt > 0.028) { if (++slowFrames > 12) { adapt = Math.max(0.4, adapt * 0.85); slowFrames = 0; } }
      else slowFrames = Math.max(0, slowFrames - 1);

      // choreography
      if (!ending) {
        while (next < show.length && clock >= show[next][0]) {
          const s = show[next++];
          if (reduceMotion) { if (s[4] >= 1 && next % 2) stillBurst(s); }
          else fire(s);
        }
        // the New Year's show opens with the year itself over the first bursts
        if (lead && leadState === 0 && clock >= 0.8) { leadState = 1; yearEl.textContent = lead; yearEl.classList.add("is-shown"); }
        if (leadState === 1 && clock >= (reduceMotion ? 5 : 7)) { leadState = 2; yearEl.classList.remove("is-shown"); }
        if (words && !wordsShown && clock >= (reduceMotion ? 6 : WORDS_AT)) {
          wordsShown = true;
          wordsEl.textContent = words;
          wordsEl.classList.add("is-shown");
        }
        if (clock >= (reduceMotion ? (words ? 12.5 : 11) : (words ? WORDS_END : SHOW_END))) finish();
      }
      for (let i = timers.length - 1; i >= 0; i--) {
        if (clock >= timers[i].at) { const t = timers[i]; timers.splice(i, 1); t.fn(); }
      }

      for (let i = 0; i < 3; i++) ctxs[i].setTransform(dpr, 0, 0, dpr, 0, 0);
      // fast trails: about a tenth of a second; slow trails: about a second
      fastKeep *= Math.exp(-dt / 0.11);
      slowKeep *= Math.exp(-dt / 0.95);
      if (fastKeep < 0.9) { fade(fctx, fastKeep); fastKeep = 1; }
      if (slowKeep < 0.8) { fade(lctx, slowKeep); slowKeep = 1; }
      // once a layer has been empty for a while, wipe the last faint traces
      if (clock - fastSeen > 1) fctx.clearRect(0, 0, W, H);
      if (clock - slowSeen > 3) lctx.clearRect(0, 0, W, H);
      fctx.globalCompositeOperation = lctx.globalCompositeOperation = "lighter";
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(0, 0, W, H);
      sctx.globalCompositeOperation = "lighter";

      // the whole sky brightens for an instant after a big burst
      wash *= Math.exp(-dt / 0.22);
      // how lit the sky is right now, for the smoke
      lit = lit * Math.exp(-dt / 0.35);
      for (let i = 0; i < flashes.length; i++) lit = Math.max(lit, flashes[i].a * 0.06 * (1 - flashes[i].age / flashes[i].dur));
      lit = Math.max(lit, wash);
      if (wash > 0.003) {
        sctx.fillStyle = "rgba(255, 214, 170," + wash.toFixed(3) + ")";
        sctx.fillRect(0, 0, W, H);
      }
      // the burst's own white-hot flash
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        const u = f.age / f.dur;
        if (u >= 1) { flashes.splice(i, 1); continue; }
        const rr = f.r * (0.6 + 0.4 * u);
        sctx.globalAlpha = f.a * Math.pow(1 - u, 2);
        sctx.drawImage(glow, f.x - rr, f.y - rr, rr * 2, rr * 2);
      }
      // smoke left by the rockets, faintly lit
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.age += dt;
        const u = s.age / s.life;
        if (u >= 1) { smoke[i] = smoke[smoke.length - 1]; smoke.pop(); continue; }
        s.x += wind * dt; s.y -= (s.cloud ? 3 : 6) * dt;
        const rr = s.r * (1 + (s.cloud ? 0.9 : 2.2) * u);
        // clouds of smoke: barely there in the dark, lit up by each new burst
        sctx.globalAlpha = s.cloud ? Math.sin(Math.PI * Math.min(1, u * 3)) * (1 - u) * (0.018 + Math.min(0.07, lit * 1.6)) : 0.05 * (1 - u);
        sctx.drawImage(puff, s.x - rr, s.y - rr, rr * 2, rr * 2);
      }
      sctx.globalAlpha = 1;

      // rockets: a bright head, a continuous trail, sparks and smoke behind
      if (rockets.length) fastSeen = clock;
      fctx.lineCap = "round";
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.px = r.x; r.py = r.y;
        r.age += dt;
        r.vy += r.g * dt;
        r.bx += r.vx * dt;
        r.x = r.bx + (r.wob ? Math.sin(r.age * r.wf) * r.wob * (1 - r.age / r.t) : 0);
        r.y += r.vy * dt;
        fctx.strokeStyle = "rgba(255, 222, 168, 0.9)";
        fctx.lineWidth = r.w;
        fctx.beginPath(); fctx.moveTo(r.px, r.py); fctx.lineTo(r.x, r.y); fctx.stroke();
        r.trailT -= dt;
        while (r.trailT <= 0) {
          r.trailT += 0.018;
          if (live.length < budget * adapt) {
            const p = spark(EMBER);
            p.x = p.px = r.x + R(-1.5, 1.5); p.y = p.py = r.y + R(0, 6);
            p.vx = R(-14, 14); p.vy = R(10, 40); p.k = 3; p.g = unit * 0.5;
            p.life = R(0.3, 0.65); p.ramp = RAMP.gold; p.w = 0;
          }
        }
        r.smokeT -= dt;
        if (r.smokeT <= 0 && smoke.length < 160) { r.smokeT = 0.06; smoke.push({ x: r.x, y: r.y, r: R(3, 5), age: 0, life: R(1.2, 1.8) }); }
        if (r.age >= r.t) { rockets.splice(i, 1); explode(r); }
      }

      // sparks
      const B0 = buckets[0], B1 = buckets[1], B2 = buckets[2], B3 = buckets[3];
      for (let i = 0; i < NB; i++) { B0[i].length = 0; B1[i].length = 0; B2[i].length = 0; B3[i].length = 0; }
      const wdx = wind * dt;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.age += dt;
        if (p.age >= p.life) {
          if (p.split) {
            const a0 = Math.atan2(p.vy, p.vx) + R(0.5, 1.1);
            for (let k = 0; k < 4 && live.length < budget * adapt; k++) {
              const c = spark(SHARP), a = a0 + k * (TAU / 4);
              c.x = c.px = p.x; c.y = c.py = p.y;
              c.vx = Math.cos(a) * p.split + p.vx * 0.4; c.vy = Math.sin(a) * p.split + p.vy * 0.4;
              c.k = 2.4; c.g = unit * 0.5; c.life = R(0.85, 1.15); c.ramp = p.splitRamp; c.w = 2; c.tail = 0.045;
            }
          }
          if (p.crackle) {
            for (let k = 0; k < 4 && live.length < budget * adapt; k++) {
              const c = spark(EMBER);
              c.x = c.px = p.x + R(-9, 9); c.y = c.py = p.y + R(-9, 9); c.vx = 0; c.vy = 0; c.k = 0; c.g = 0;
              c.life = R(0.05, 0.13); c.ramp = RAMP.white; c.w = 1;
            }
          }
          live[i] = live[live.length - 1];
          live.pop();
          pool.push(p);
          continue;
        }
        if (!p.still) {
          p.px = p.x; p.py = p.y;
          const drag = Math.exp(-p.k * dt);
          p.vx *= drag;
          p.vy = p.vy * drag + p.g * dt;
          p.x += p.vx * dt + wdx;
          p.y += p.vy * dt;
          if (p.emit) {
            p.emitT -= dt;
            if (p.emitT <= 0) { p.emitT = p.emit * R(0.7, 1.3); emit(p); }
          }
        }
        // trails catch a moment after the burst, as real stars ignite,
        // so hundreds of them don't pile up into a grey knot at the centre
        if (p.layer === SLOW ? p.age < 0.12 : p.layer === FAST && p.age < 0.05) { p.px = p.x; p.py = p.y; continue; }
        const t = p.age / p.life;
        // glitter twinkles; dying stars flicker out
        if (p.strobe && t > (p.strobe === 1 ? 0 : p.strobe) && ((p.age * 12 + p.ph) % 1) > 0.5) continue;
        const step = Math.min(STEPS - 1, Math.floor(t * STEPS) + (p.layer === SLOW ? 3 : p.layer === FAST ? 1 : 0));
        (buckets[p.layer][(p.ramp * STEPS + step) * NW + p.w]).push(p);
        if (p.layer === FAST) fastSeen = clock; else if (p.layer === SLOW) slowSeen = clock;
      }

      // trails: the path since the last frame, added onto a fading canvas
      drawTrails(fctx, B1);
      drawTrails(lctx, B2);
      // stars: short streaks along their motion, with a soft glow while hot
      sctx.lineCap = "round";
      for (let key = 0; key < NB; key++) {
        const b = B0[key];
        if (!b.length) continue;
        const w = key % NW, cs = (key - w) / NW, ramp = Math.floor(cs / STEPS), step = cs % STEPS;
        sctx.beginPath();
        for (let j = 0; j < b.length; j++) {
          const p = b[j];
          sctx.moveTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail);
          sctx.lineTo(p.x + 0.3, p.y);
        }
        sctx.strokeStyle = COLORS[ramp][step];
        if (step < 6 && adapt > 0.7) {
          sctx.globalAlpha = 0.12;
          sctx.lineWidth = WIDTHS[w] * 3;
          sctx.stroke();
          sctx.globalAlpha = 1;
        }
        sctx.lineWidth = WIDTHS[w] * (1 - step / (STEPS * 1.8));
        sctx.stroke();
      }
      // embers: tiny squares
      for (let key = 0; key < NB; key++) {
        const b = B3[key];
        if (!b.length) continue;
        const w = key % NW, cs = (key - w) / NW, ramp = Math.floor(cs / STEPS), step = cs % STEPS;
        const s = WIDTHS[w] * 1.15, h = s / 2;
        sctx.fillStyle = COLORS[ramp][step];
        sctx.beginPath();
        for (let j = 0; j < b.length; j++) sctx.rect(b[j].x - h, b[j].y - h, s, s);
        sctx.fill();
      }
      // rocket heads
      for (let i = 0; i < rockets.length; i++) {
        const r = rockets[i], rr = 9;
        sctx.globalAlpha = 0.55;
        sctx.drawImage(glow, r.x - rr, r.y - rr, rr * 2, rr * 2);
      }
      sctx.globalAlpha = 1;
      if (rockets.length) {
        sctx.fillStyle = "rgba(255, 248, 232, 1)";
        sctx.beginPath();
        for (let i = 0; i < rockets.length; i++) { const r = rockets[i]; sctx.moveTo(r.x + 1.8, r.y); sctx.arc(r.x, r.y, 1.8, 0, TAU); }
        sctx.fill();
      }

      raf = requestAnimationFrame(frame);
    }

    function drawTrails(c, B) {
      c.lineCap = "round";
      for (let key = 0; key < NB; key++) {
        const b = B[key];
        if (!b.length) continue;
        const w = key % NW, cs = (key - w) / NW, ramp = Math.floor(cs / STEPS), step = cs % STEPS;
        c.strokeStyle = COLORS[ramp][step];
        c.lineWidth = WIDTHS[w] * (1 - step / (STEPS * 1.6));
        c.beginPath();
        for (let j = 0; j < b.length; j++) {
          const p = b[j];
          c.moveTo(p.px, p.py);
          c.lineTo(p.x + 0.2, p.y);
        }
        c.stroke();
      }
    }

    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); finish(); }
      // the sky covers the page: keep keyboard focus on its close button
      else if (e.key === "Tab" && !ending) { e.preventDefault(); closeBtn && closeBtn.focus({ preventScroll: true }); }
    }
    if (closeBtn) closeBtn.addEventListener("click", function () { finish(); });

    function finish() {
      if (ending || !running) return;
      ending = true;
      sky.classList.remove("is-on");
      opts.onFading && opts.onFading();
      sound.stop();
      clearTimeout(endTimer);
      // the last trails go on fading while the sky slowly gives the room back
      endTimer = setTimeout(cleanup, reduceMotion ? 400 : 2900);
    }

    function cleanup() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("keydown", onKey);
      live.length = 0; rockets.length = 0; timers.length = 0; flashes.length = 0; smoke.length = 0; pool.length = 0;
      buckets.forEach(function (layer) { for (let i = 0; i < NB; i++) layer[i].length = 0; });
      canvases.forEach(function (c) { c.width = c.height = 0; });   // give the memory back
      if (wordsEl) { wordsEl.classList.remove("is-shown"); wordsEl.textContent = ""; }
      if (yearEl) { yearEl.classList.remove("is-shown"); yearEl.textContent = ""; }
      sky.hidden = true;
      opts.onEnd && opts.onEnd();
    }

    return {
      get running() { return running; },
      // the show itself, not counting the last moments of fading back
      get showing() { return running && !ending; },
      // opts.lead: words shown at the start of the show (the New Year's number)
      play: function (muted, opts) {
        if (running) return false;           // one show at a time
        running = true; ending = false; clock = 0; next = 0; last = 0; slowFrames = 0; adapt = 1;
        wash = 0; fastKeep = slowKeep = 1; fastSeen = slowSeen = -9;
        const c = window.GIFT_CONTENT;
        words = wordsEl && c && c.fireworksText ? String(c.fireworksText).trim() : "";
        wordsShown = false;
        lead = yearEl && opts && opts.lead ? String(opts.lead) : ""; leadState = 0;
        show = compose();
        wind = R(-0.04, 0.04) * Math.min(window.innerWidth, window.innerHeight);
        if (!muted) sound.start();           // inside the tap: sound is allowed
        if (!glow) {
          glow = sprite(64, [[0, "rgba(255,246,228,1)"], [0.18, "rgba(255,226,180,.6)"], [0.5, "rgba(255,200,140,.16)"], [1, "rgba(255,190,130,0)"]]);
          puff = sprite(32, [[0, "rgba(160,128,122,1)"], [1, "rgba(160,128,122,0)"]]);
        }
        resize();
        window.addEventListener("resize", resize);
        document.addEventListener("keydown", onKey);
        sky.hidden = false;
        void sky.offsetWidth;
        sky.classList.add("is-on");
        closeBtn && closeBtn.focus({ preventScroll: true });
        raf = requestAnimationFrame(frame);
        return true;
      },
      stop: finish
    };
  }

  window.Fireworks = Fireworks;
})();

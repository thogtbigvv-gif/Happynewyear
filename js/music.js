/*
 * Music
 *  By default: a small music box, synthesised with the Web Audio API (no
 *  audio files). It plays "Silent Night" (Franz Gruber, 1818, public
 *  domain) slowly, with a soft room reverb and a faint record crackle.
 *
 *  Your own song instead: put the file in assets/ and set, in content.js,
 *    window.GIFT_MUSIC_SRC = "assets/your-song.mp3";
 *    window.GIFT_MUSIC_TITLE = "…";      // optional, shown in the player
 *    window.GIFT_MUSIC_SUBTITLE = "…";   // optional, the line under it
 *  If the file can't be loaded or played, the music box takes over.
 *
 *  Nothing ever plays until the visitor presses play.
 *
 *  Every player has the same small interface:
 *    play(), pause(), setMuted(bool)
 *    state: "idle" | "loading" | "playing" | "paused" | "error"
 *    muted, title, subtitle
 *    onchange: called whenever any of the above changes
 */
(function () {
  "use strict";

  const N = { C3: 130.81, D3: 146.83, E3: 164.81, F2: 87.31, G2: 98.0, A2: 110.0, F3: 174.61, G3: 196.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46 };

  // melody: [note, length in eighth notes] — 6/8 time
  const MELODY = [
    ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["D5", 4], ["D5", 2], ["B4", 6],
    ["C5", 4], ["C5", 2], ["G4", 6],
    ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2],
    ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2],
    ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["D5", 4], ["D5", 2], ["F5", 3], ["D5", 1], ["B4", 2],
    ["C5", 6], ["E5", 6],
    ["C5", 3], ["G4", 1], ["E4", 2], ["G4", 3], ["F4", 1], ["D4", 2],
    ["C4", 12]
  ];
  // one chord root per bar: [bass, fifth]
  const BASS = [
    ["C3", "G3"], ["C3", "G3"], ["C3", "G3"], ["C3", "G3"],
    ["G2", "D3"], ["G2", "D3"], ["C3", "G3"], ["C3", "G3"],
    ["F2", "C3"], ["F2", "C3"], ["C3", "G3"], ["C3", "G3"],
    ["F2", "C3"], ["F2", "C3"], ["C3", "G3"], ["C3", "G3"],
    ["G2", "D3"], ["G2", "D3"], ["C3", "G3"], ["C3", "E3"],
    ["C3", "G3"], ["G2", "D3"], ["C3", "G3"], ["C3", "G3"]
  ];
  const EIGHTH = 0.3;     // seconds
  const GAP = 2.4;        // pause before the loop repeats

  // the browser should treat this as music (iOS then plays it even with
  // the ring/silent switch on)
  function musicSession() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* ignore */ }
  }

  function MusicBox() {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, master = null, muteGain = null, crackle = null, timer = 0, stopTimer = 0;
    let nextTime = 0, step = 0;
    const events = [];
    const api = {
      state: AC ? "idle" : "error",
      muted: false,
      title: "Нам гүм шөнө",
      subtitle: "хөгжмийн хайрцаг",
      onchange: null,
      play: play,
      pause: pause,
      setMuted: setMuted,
      prime: prime,
      duck: duck
    };
    let ducked = false;
    const level = () => (ducked ? 0.16 : 0.5);
    function set(state) {
      if (api.state === state) return;
      api.state = state;
      api.onchange && api.onchange(api);
    }

    function impulse(seconds) {
      const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      return buf;
    }

    // a faint, warm record crackle: soft hiss with the odd tiny pop
    function crackleBuffer() {
      const rate = ctx.sampleRate, len = rate * 5;
      const buf = ctx.createBuffer(1, len, rate);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += ((Math.random() * 2 - 1) - lp) * 0.08;
        d[i] = lp * 0.12;
      }
      for (let k = 0; k < 60; k++) {
        const at = Math.floor(Math.random() * (len - 200)), amp = 0.15 + Math.random() * 0.5;
        for (let j = 0; j < 120; j++) d[at + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 18);
      }
      return buf;
    }

    function init() {
      ctx = new AC();
      // a system interruption (a call, another app) can stop the sound
      // without us asking; keep the controls honest when it does
      ctx.onstatechange = function () {
        if (ctx.state !== "running" && api.state === "playing") { stopScheduling(); set("paused"); }
      };
      muteGain = ctx.createGain();
      muteGain.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 4200;
      const rev = ctx.createConvolver();
      rev.buffer = impulse(3.2);
      const wet = ctx.createGain();
      wet.gain.value = 0.55;
      const dry = ctx.createGain();
      dry.gain.value = 0.8;
      master.connect(lp);
      lp.connect(dry).connect(muteGain);
      lp.connect(rev).connect(wet).connect(muteGain);

      const src = ctx.createBufferSource();
      src.buffer = crackleBuffer();
      src.loop = true;
      const cf = ctx.createBiquadFilter();
      cf.type = "bandpass";
      cf.frequency.value = 2600;
      cf.Q.value = 0.6;
      crackle = ctx.createGain();
      crackle.gain.value = 0;
      src.connect(cf).connect(crackle).connect(muteGain);
      src.start();

      // flatten the score into timed events
      let t = 0;
      MELODY.forEach(function (m) { events.push({ t: t, f: N[m[0]], v: 0.32, dur: 2.6 }); t += m[1]; });
      BASS.forEach(function (b, bar) {
        events.push({ t: bar * 6, f: N[b[0]], v: 0.16, dur: 3.2 });
        events.push({ t: bar * 6 + 3, f: N[b[1]], v: 0.09, dur: 2.4 });
      });
      events.sort((a, b) => a.t - b.t);
      events.total = t;
    }

    // a music-box tine: bright attack, bell-like partials, long decay
    function tine(time, f, v, dur) {
      const out = ctx.createGain();
      out.gain.setValueAtTime(0, time);
      out.gain.linearRampToValueAtTime(v, time + 0.006);
      out.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      out.connect(master);
      [[1, 1], [2.0, 0.28], [3.01, 0.10], [4.17, 0.05]].forEach(function (p) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f * p[0];
        g.gain.value = p[1];
        o.connect(g).connect(out);
        o.start(time);
        o.stop(time + dur + 0.05);
      });
    }

    function schedule() {
      const ahead = ctx.currentTime + 0.4;
      while (nextTime < ahead) {
        const ev = events[step];
        tine(nextTime, ev.f, ev.v, ev.dur);
        step++;
        if (step >= events.length) {
          const loopLen = events.total * EIGHTH + GAP;
          const start = nextTime - ev.t * EIGHTH;
          step = 0;
          nextTime = start + loopLen + events[0].t * EIGHTH;
        } else {
          nextTime += (events[step].t - ev.t) * EIGHTH;
        }
      }
    }

    function fade(param, to, seconds) {
      const now = ctx.currentTime;
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(to, now + seconds);
    }

    function stopScheduling() {
      clearInterval(timer);
      timer = 0;
    }

    // called inside a tap while a song file is starting: wakes the audio
    // (silently) so the music box can take over at once if the file fails
    function prime() {
      if (api.state === "error") return;
      try {
        if (!ctx) init();
        if (ctx.state !== "running") ctx.resume();
      } catch (e) { /* the file may still play */ }
    }

    function play() {
      if (api.state === "playing" || api.state === "error") return;
      try {
        if (!ctx) init();
      } catch (e) {
        set("error");
        return;
      }
      musicSession();
      clearTimeout(stopTimer);
      set("loading");
      // resume must be asked for inside the tap itself
      Promise.resolve(ctx.state === "running" ? null : ctx.resume()).then(function () {
        if (api.state !== "loading") return;          // paused meanwhile
        if (ctx.state !== "running") { set("paused"); return; }
        // carry on from where the tune was paused
        nextTime = ctx.currentTime + 0.12;
        fade(master.gain, level(), 2.2);
        fade(crackle.gain, 0.05, 1.4);
        stopScheduling();
        timer = setInterval(schedule, 120);
        schedule();
        set("playing");
      }, function () { set("paused"); });
    }

    function pause() {
      if (!ctx || (api.state !== "playing" && api.state !== "loading")) return;
      set("paused");
      fade(master.gain, 0, 0.8);
      fade(crackle.gain, 0, 0.6);
      clearTimeout(stopTimer);
      // once it has faded out, stop scheduling and let the device rest
      stopTimer = setTimeout(function () {
        if (api.state === "playing" || api.state === "loading") return;
        stopScheduling();
        if (ctx.state === "running") ctx.suspend().catch(function () {});
      }, 850);
    }

    function setMuted(m) {
      api.muted = !!m;
      if (ctx) fade(muteGain.gain, api.muted ? 0 : 1, 0.25);
      api.onchange && api.onchange(api);
    }

    // softer while something else (the fireworks) has the stage
    function duck(on) {
      ducked = !!on;
      if (ctx && api.state === "playing") fade(master.gain, level(), on ? 0.8 : 2.2);
    }

    return api;
  }

  // Optional: a real audio file instead of the music box
  function FilePlayer(src, title, subtitle) {
    const a = new Audio();
    a.loop = true;
    a.preload = "none";              // nothing is downloaded until play
    // iOS keeps the volume at the device's own level and ignores this;
    // elsewhere the song fades in and out and steps aside for the fireworks
    a.volume = 0.6;
    const canFade = Math.abs(a.volume - 0.6) < 0.01;
    const FULL = 0.6, LOW = 0.2;
    let wanted = false, ducked = false, ramp = 0, stopTimer = 0, fadeIn = false;
    const api = {
      state: "idle",
      muted: false,
      title: title || "Хөгжим",
      subtitle: subtitle || "",
      onchange: null,
      play: play,
      pause: pause,
      setMuted: setMuted,
      warm: warm,
      duck: duck,
      onfail: null
    };
    function set(state) {
      if (api.state === state) return;
      api.state = state;
      api.onchange && api.onchange(api);
    }
    // the element's own events decide what the controls show
    a.addEventListener("playing", function () {
      // the fade begins when the sound really does, not when play was
      // pressed: a slow download never eats the fade-in
      if (fadeIn && wanted) { fadeIn = false; glide(target(), 2.6, null, true); }
      set("playing");
    });
    a.addEventListener("waiting", function () { if (wanted) set("loading"); });
    a.addEventListener("pause", function () { if (!a.ended) set("paused"); });
    a.addEventListener("error", function () {
      const was = wanted;
      wanted = false;
      set("error");
      api.onfail && api.onfail(was);
    });

    // move the volume smoothly to `to` over `seconds`, then call done
    function glide(to, seconds, done, rise) {
      cancelAnimationFrame(ramp);
      if (!canFade) { done && done(); return; }
      const from = a.volume, t0 = performance.now();
      (function step(now) {
        const u = Math.min(1, (now - t0) / (seconds * 1000));
        // rising from silence the ear hears a squared curve as an even swell
        const e = rise ? u * u : u * u * (3 - 2 * u);
        a.volume = from + (to - from) * e;
        if (u < 1) ramp = requestAnimationFrame(step); else done && done();
      })(t0);
    }
    const target = () => (ducked ? LOW : FULL);

    function play() {
      if (api.state === "playing") return;
      wanted = true;
      musicSession();
      if (!a.src) a.src = src;
      clearTimeout(stopTimer);
      set("loading");
      if (canFade && a.paused) { cancelAnimationFrame(ramp); a.volume = 0; fadeIn = true; }
      const p = a.play();
      // resumed while still fading out: simply come back up from here
      if (!fadeIn) glide(target(), 1.2);
      if (p && p.catch) p.catch(function (e) {
        // Pausing while the song is still loading interrupts this start
        // (AbortError): that is the visitor's own choice, not a broken file.
        // A file that really can't be played is reported by "error" below.
        if (!wanted || (e && e.name === "AbortError")) return;
        wanted = false;
        // a blocked or failed start: back to rest, or to the music box
        if (e && e.name === "NotAllowedError") set("paused");
        else { set("error"); api.onfail && api.onfail(true); }
      });
    }
    function pause() {
      wanted = false;
      fadeIn = false;
      if (api.state === "loading" || api.state === "playing") set("paused");
      // a short fade, then really pause (unless play was pressed again)
      glide(0, 0.7, function () { if (!wanted) a.pause(); });
    }
    // start loading as soon as the player is opened, so play is instant
    function warm() {
      if (a.src) return;
      a.preload = "auto";
      a.src = src;
    }
    function duck(on) {
      ducked = !!on;
      if (wanted) glide(target(), on ? 0.8 : 2.2);
    }
    function setMuted(m) {
      api.muted = !!m;
      a.muted = api.muted;
      api.onchange && api.onchange(api);
    }
    return api;
  }

  // One player for the whole page. If a custom file fails, the music box
  // steps in, keeping the same controls and the visitor's mute choice.
  window.Music = function () {
    let player = null, listener = null;
    const box = MusicBox();
    const outer = {
      get state() { return player.state; },
      get muted() { return player.muted; },
      get title() { return player.title; },
      get subtitle() { return player.subtitle; },
      set onchange(fn) { listener = fn; },
      play: function () {
        if (player !== box) box.prime();   // a fallback ready inside the tap
        player.play();
      },
      pause: function () { player.pause(); },
      setMuted: function (m) { player.setMuted(m); },
      warm: function () { player.warm && player.warm(); },
      duck: function (on) { ducked = on; player.duck && player.duck(on); }
    };
    let ducked = false;
    function use(p) {
      player = p;
      p.onchange = function () { listener && listener(outer); };
    }
    if (window.GIFT_MUSIC_SRC) {
      const file = FilePlayer(window.GIFT_MUSIC_SRC, window.GIFT_MUSIC_TITLE, window.GIFT_MUSIC_SUBTITLE);
      file.onfail = function (wasPlaying) {
        if (box.state === "error") return;
        // the song couldn't be loaded: the music box takes over, and if the
        // visitor had pressed play it starts at once (its audio was already
        // woken by that same tap)
        box.setMuted(file.muted);
        box.duck(ducked);
        use(box);
        listener && listener(outer);
        if (wasPlaying) box.play();
      };
      use(file);
    } else {
      use(box);
    }
    return outer;
  };
})();

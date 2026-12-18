/*
 * A small music box, synthesised with the Web Audio API — no audio files.
 * Plays "Silent Night" (Franz Gruber, 1818 — public domain) slowly,
 * with a soft room reverb. Starts only when the visitor asks for it.
 *
 * Want your own song instead? Drop an mp3 in assets/ and set
 * window.GIFT_MUSIC_SRC = "assets/your-song.mp3" in content.js.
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

  function MusicBox() {
    let ctx = null, master = null, wet = null, playing = false, timer = 0;
    let nextTime = 0, step = 0, events = [];

    function impulse(seconds) {
      const rate = ctx.sampleRate, len = rate * seconds;
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      return buf;
    }

    function init() {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 4200;
      const rev = ctx.createConvolver();
      rev.buffer = impulse(3.2);
      wet = ctx.createGain();
      wet.gain.value = 0.55;
      const dry = ctx.createGain();
      dry.gain.value = 0.8;
      master.connect(lp);
      lp.connect(dry).connect(ctx.destination);
      lp.connect(rev).connect(wet).connect(ctx.destination);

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

    return {
      get playing() { return playing; },
      play: function () {
        if (!ctx) init();
        if (ctx.state === "suspended") ctx.resume();
        playing = true;
        step = 0;
        nextTime = ctx.currentTime + 0.15;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
        clearInterval(timer);
        timer = setInterval(schedule, 120);
        schedule();
      },
      pause: function () {
        if (!ctx) return;
        playing = false;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
        setTimeout(function () { if (!playing) clearInterval(timer); }, 820);
      }
    };
  }

  // Optional: a real audio file instead of the music box
  function FilePlayer(src) {
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0.6;
    let playing = false;
    return {
      get playing() { return playing; },
      play: function () { playing = true; a.play().catch(function () { playing = false; }); },
      pause: function () { playing = false; a.pause(); }
    };
  }

  window.Music = function () {
    return window.GIFT_MUSIC_SRC ? FilePlayer(window.GIFT_MUSIC_SRC) : MusicBox();
  };
})();

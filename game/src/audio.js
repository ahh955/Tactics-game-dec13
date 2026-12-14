// WebAudio synth sfx — no audio files.
'use strict';
var Sfx = (function () {
  var ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900;
    var g = c.createGain(); g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
  }
  return {
    select: function () { tone(660, 0.07, 'triangle', 0.08); },
    move: function () { noise(0.12, 0.05, 500); },
    sword: function () { noise(0.16, 0.18, 2400); tone(180, 0.12, 'square', 0.05, 70); },
    bow: function () { tone(900, 0.14, 'sawtooth', 0.05, 300); noise(0.1, 0.08, 1800); },
    magic: function () { tone(520, 0.3, 'sine', 0.12, 1240); tone(780, 0.35, 'triangle', 0.08, 1560, 0.05); },
    heal: function () { tone(523, 0.25, 'sine', 0.1); tone(659, 0.25, 'sine', 0.1, null, 0.1); tone(784, 0.4, 'sine', 0.1, null, 0.2); },
    hurt: function () { tone(140, 0.15, 'square', 0.09, 80); },
    crit: function () { noise(0.25, 0.22, 3000); tone(1046, 0.3, 'triangle', 0.14, 1568); },
    miss: function () { noise(0.14, 0.07, 1200); },
    die: function () { tone(220, 0.5, 'triangle', 0.12, 55); },
    banner: function () { tone(392, 0.18, 'triangle', 0.12); tone(523, 0.28, 'triangle', 0.12, null, 0.12); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.13, null, i * 0.14); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.4, 'triangle', 0.12, null, i * 0.16); }); }
  };
})();

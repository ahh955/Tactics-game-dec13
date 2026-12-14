// WebAudio synth SFX, no assets
"use strict";
let AC = null;
function audioInit() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === "suspended") AC.resume();
}
function tone(f, d, type, vol, slide) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
  g.gain.setValueAtTime(vol || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
function noiseBurst(d, vol, freq) {
  if (!AC) return;
  const n = AC.createBufferSource(), buf = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  n.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 800;
  const g = AC.createGain(); g.gain.value = vol || 0.15;
  n.connect(f).connect(g).connect(AC.destination); n.start();
}
const SFX = {
  select() { tone(660, 0.08, "triangle", 0.08); },
  move() { noiseBurst(0.18, 0.06, 500); tone(180, 0.15, "sine", 0.05, 120); },
  hit() { noiseBurst(0.2, 0.2, 900); tone(140, 0.2, "square", 0.08, 60); },
  crit() { noiseBurst(0.3, 0.25, 1600); tone(880, 0.25, "sawtooth", 0.1, 220); },
  miss() { noiseBurst(0.15, 0.08, 2400); },
  heal() { tone(523, 0.2, "sine", 0.1); setTimeout(() => tone(784, 0.3, "sine", 0.1), 120); },
  rage() { tone(98, 0.5, "sawtooth", 0.16, 392); noiseBurst(0.4, 0.18, 600); },
  roar() { tone(82, 0.6, "sawtooth", 0.18, 55); tone(123, 0.5, "square", 0.08, 70); },
  banner() { tone(392, 0.18, "triangle", 0.12); setTimeout(() => tone(587, 0.28, "triangle", 0.12), 140); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.12), i * 160)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.12), i * 200)); }
};

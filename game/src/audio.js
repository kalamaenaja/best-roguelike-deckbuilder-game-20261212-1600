// Tiny WebAudio blips: no audio files, everything synthesized.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'triangle', gain = 0.12, slideTo = null) {
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.1, 760); },
  burn() { tone(180, 0.35, 'sawtooth', 0.07, 60); tone(900, 0.2, 'square', 0.03, 1400); },
  hit() { tone(140, 0.14, 'square', 0.09, 70); },
  block() { tone(300, 0.1, 'sine', 0.12, 420); },
  draft() { tone(660, 0.12); setTimeout(() => tone(880, 0.16), 90); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 120)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sine', 0.13), i * 150)); },
  click() { tone(700, 0.05, 'sine', 0.06); },
};

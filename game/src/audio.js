// Petal Post — tiny synthesized sound effects and a music-box loop.
// Everything is WebAudio oscillators; no audio files, no network.
let ctx = null, master = null, musicTimer = null, step = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startMusic();
}

function tone(freq, dur=0.14, type='sine', vol=0.2, slideTo=null, delay=0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play:   () => { tone(660, .1, 'triangle', .18, 990); },
  hit:    () => { tone(180, .12, 'square', .12, 90); tone(520, .07, 'triangle', .1, 300); },
  block:  () => { tone(340, .1, 'sine', .16, 420); },
  hurt:   () => { tone(240, .18, 'sawtooth', .1, 140); },
  heal:   () => { [523, 659, 784].forEach((f, i) => tone(f, .16, 'sine', .13, null, i * .07)); },
  coin:   () => { tone(1320, .08, 'square', .07); tone(1760, .14, 'square', .07, null, .06); },
  draw:   () => { tone(880, .06, 'triangle', .08, 1180); },
  turn:   () => { tone(440, .1, 'triangle', .12, 587); },
  win:    () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .16, null, i * .13)); },
  lose:   () => { [392, 330, 262].forEach((f, i) => tone(f, .34, 'triangle', .15, null, i * .18)); },
  click:  () => { tone(740, .05, 'triangle', .09); },
  potion: () => { tone(500, .16, 'sine', .14, 900); },
};

// A gentle music-box arpeggio in C major pentatonic, quiet under the game.
const MELODY = [523, 659, 784, 659, 587, 784, 880, 784, 523, 659, 784, 1047, 880, 784, 659, 587];
function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || document.hidden) return;
    const f = MELODY[step % MELODY.length];
    tone(f, 0.5, 'sine', 0.045);
    if (step % 4 === 0) tone(f / 2, 0.9, 'triangle', 0.05);
    step++;
  }, 420);
}

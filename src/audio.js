// All sound is synthesised: a soft music-box carol, a crackling fire inside, small bells.
let ctx, master, music, fire, crackleGain, on = false, scene = 'ext', timer;

function noiseBuffer(seconds = 3) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 6 + w * 0.15; }
  return b;
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const buf = noiseBuffer();
  const loop = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };

  // music bus: gentle low-pass and a long, quiet echo so the notes hang in the air
  music = ctx.createGain(); music.gain.value = 0;
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3600;
  const echo = ctx.createDelay(1); echo.delayTime.value = 0.37;
  const fb = ctx.createGain(); fb.gain.value = 0.34;
  const wet = ctx.createGain(); wet.gain.value = 0.3;
  music.connect(tone).connect(master);
  tone.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(master);
  nextBeat = ctx.currentTime + 0.6; step = 0;
  setInterval(schedule, 180);

  // fire bed
  fire = ctx.createGain(); fire.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
  loop().connect(lp).connect(fire).connect(master);
  crackleGain = ctx.createGain(); crackleGain.gain.value = 0; crackleGain.connect(master);
  crackle();
}

/* ---- the carol: 'Silent Night' (1818, public domain) as a slow music box ---- */
const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.26, F5: 698.46 };
const TUNE = 'G4 1.5,A4 .5,G4 1,E4 3,G4 1.5,A4 .5,G4 1,E4 3,D5 2,D5 1,B4 3,C5 2,C5 1,G4 3,A4 2,A4 1,C5 1.5,B4 .5,A4 1,G4 1.5,A4 .5,G4 1,E4 3,A4 2,A4 1,C5 1.5,B4 .5,A4 1,G4 1.5,A4 .5,G4 1,E4 3,D5 2,D5 1,F5 1.5,D5 .5,B4 1,C5 3,E5 3,C5 1.5,G4 .5,E4 1,G4 1.5,F4 .5,D4 1,C4 6'
  .split(',').map((x) => { const [n, d] = x.split(' '); return [N[n], +d]; });
const CH = { C: [130.81, 164.81, 196], G: [98, 146.83, 174.61, 246.94], F: [87.31, 130.81, 174.61, 220] };
const BARS = 'CCCCGGCCFFCCFFCCGGCCCGCC'.split('');
const BEAT = 0.66, REST_BARS = 4;
// flatten the melody onto a half-beat grid
const GRID = []; { let p = 0; for (const [f, d] of TUNE) { GRID[Math.round(p * 2)] = [f, d]; p += d; } }
const TOTAL = (BARS.length + REST_BARS) * 6; // half-beats per loop
let nextBeat = 0, step = 0;

function pluck(f, t, dur, vol) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 3.01; const g2 = ctx.createGain(); g2.gain.value = 0.16;
  o.connect(g); o2.connect(g2).connect(g); g.connect(music);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
function pad(freqs, t, dur) {
  for (const f of freqs) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.028, t + 0.9); g.gain.setValueAtTime(0.028, t + dur - 0.6); g.gain.linearRampToValueAtTime(0, t + dur + 0.5);
    o.connect(g).connect(music); o.start(t); o.stop(t + dur + 0.6);
  }
}
function schedule() {
  if (!ctx || !on) { if (ctx) nextBeat = Math.max(nextBeat, ctx.currentTime + 0.3); return; }
  if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.1; // tab was asleep
  while (nextBeat < ctx.currentTime + 0.7) {
    const t = nextBeat, bar = Math.floor(step / 6), inBar = step % 6;
    if (bar < BARS.length) {
      const note = GRID[step];
      if (note) pluck(note[0] * 2, t, Math.min(4.5, 1.6 + note[1] * BEAT), 0.11);        // music box, an octave up
      const ch = CH[BARS[bar]];
      if (inBar === 0) { pad(ch, t, BEAT * 3); pluck(ch[0] * 2, t, 2.4, 0.05); }       // soft chord + bass note
      if (inBar === 2 || inBar === 4) pluck(ch[inBar === 2 ? 1 : 2] * 2, t, 1.8, 0.03); // quiet waltz arpeggio
    } else if (inBar === 0 && (bar - BARS.length) % 2 === 0) {
      [1046.5, 1568, 2093].forEach((f, i) => pluck(f, t + i * 0.22, 3, 0.028));         // a few high bells in the pause
    }
    step = (step + 1) % TOTAL; nextBeat += BEAT / 2;
  }
}

function crackle() {
  timer = setTimeout(() => {
    if (ctx && on && scene === 'int') {
      const n = 1 + ((Math.random() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const t = ctx.currentTime + k * (0.02 + Math.random() * 0.05);
        const s = ctx.createBufferSource();
        const b = ctx.createBuffer(1, 600, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
        s.buffer = b;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900 + Math.random() * 2500;
        const g = ctx.createGain(); g.gain.value = 0.15 + Math.random() * 0.4;
        s.connect(hp).connect(g).connect(crackleGain); s.start(t);
      }
    }
    crackle();
  }, 60 + Math.random() * 420);
}

function apply() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(on ? 1 : 0, t, 0.25);
  music.gain.setTargetAtTime(scene === 'ext' ? 0.9 : 0.6, t, 0.8); // a little quieter by the fire
  fire.gain.setTargetAtTime(scene === 'int' ? 0.2 : 0, t, 0.6);
  crackleGain.gain.setTargetAtTime(scene === 'int' ? 0.55 : 0, t, 0.6);
}

export const audio = {
  get on() { return on; },
  toggle(v = !on) {
    on = v;
    if (on && !ctx) build();
    if (ctx && on) ctx.resume();
    apply();
    return on;
  },
  setScene(s) { scene = s; apply(); },
  chime(notes = [880, 1318.5, 1760]) {
    if (!ctx || !on) return;
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.09;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g).connect(master); o.start(t); o.stop(t + 1.3);
    });
  },
};

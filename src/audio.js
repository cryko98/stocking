// All sound is synthesised: wind outside, a crackling fire inside, small bells.
let ctx, master, wind, fire, crackleGain, on = false, scene = 'ext', timer;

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

  // wind
  wind = ctx.createGain(); wind.gain.value = 0;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 230;
  lfo.connect(lg).connect(bp.frequency); lfo.start();
  loop().connect(bp).connect(wind).connect(master);

  // fire bed
  fire = ctx.createGain(); fire.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
  loop().connect(lp).connect(fire).connect(master);
  crackleGain = ctx.createGain(); crackleGain.gain.value = 0; crackleGain.connect(master);
  crackle();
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
  wind.gain.setTargetAtTime(scene === 'ext' ? 0.11 : 0.012, t, 0.6);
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

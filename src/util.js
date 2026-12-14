import * as THREE from 'three';

/* ---------- seeded random + noise ---------- */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function h2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) {
  let f = 0, amp = 0.5;
  for (let i = 0; i < oct; i++) {
    f += amp * noise2(x, y);
    x *= 2.03; y *= 2.03; amp *= 0.5;
  }
  return f;
}
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---------- tweens ---------- */
const tweens = new Set();
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  back: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  linear: (t) => t,
};
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function tween(dur, fn, e = ease.inOut) {
  if (reducedMotion) dur = Math.min(dur, 0.01);
  return new Promise((res) => {
    const tw = { t: 0, dur, fn, e, res };
    tweens.add(tw);
  });
}
export function updateTweens(dt) {
  for (const tw of tweens) {
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.e(k), k);
    if (k >= 1) {
      tweens.delete(tw);
      tw.res();
    }
  }
}

/* ---------- canvas textures ---------- */
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

export function woodTex(base = '#6b4226', dark = '#3a2114', seed = 1, planks = 0) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = r() * h;
      g.strokeStyle = r() > 0.5 ? dark : '#8a5a36';
      g.globalAlpha = 0.08 + r() * 0.22;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      g.moveTo(0, y);
      const wob = (r() - 0.5) * 14;
      g.bezierCurveTo(w * 0.3, y + wob, w * 0.6, y - wob, w, y + (r() - 0.5) * 8);
      g.stroke();
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const x = r() * w, y = r() * h;
      g.strokeStyle = dark;
      g.lineWidth = 1.2;
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        g.ellipse(x, y, k * 5, k * 2.2, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    if (planks) {
      g.globalAlpha = 0.85;
      g.fillStyle = '#1a0e08';
      for (let i = 0; i < planks; i++) g.fillRect(0, (i * h) / planks - 2, w, 4);
      g.globalAlpha = 0.25;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = i % 2 ? '#000' : '#fff';
        g.fillRect(0, (i * h) / planks, w, h / planks);
      }
    }
    g.globalAlpha = 1;
  });
}

export function labelTex(text, { w = 512, h = 128, font = '600 64px Fraunces, Georgia, serif', color = '#f4e6c8', bg = null, align = 'center' } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(text, align === 'center' ? w / 2 : 24, h / 2 + 4);
  });
}

/* ---------- small geometry helpers ---------- */
export function setColor(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function shadow(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; }
  });
  return obj;
}

/* ---------- spark bursts ---------- */
export class Sparks {
  constructor(scene, max = 400) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.head = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.geo = g;
    const tex = canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,240,200,.6)');
      gr.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 64);
    });
    this.points = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.09, map: tex, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    this.points.frustumCulled = false;
    this.base = [];
    for (let i = 0; i < max; i++) { this.pos[i * 3 + 1] = -999; this.base.push(new THREE.Color()); }
    scene.add(this.points);
  }
  burst(p, n = 40, colors = [0xffd27a, 0xffffff, 0xff6a4a], speed = 1.6, up = 1.2) {
    for (let k = 0; k < n; k++) {
      const i = this.head; this.head = (this.head + 1) % this.max;
      this.pos.set([p.x, p.y, p.z], i * 3);
      const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, s = speed * (0.3 + Math.random());
      this.vel.set([Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + up, Math.sin(a) * Math.cos(e) * s], i * 3);
      this.life[i] = 0.8 + Math.random() * 0.9;
      this.base[i].set(colors[(Math.random() * colors.length) | 0]);
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      this.vel[j + 1] -= 2.2 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const f = Math.max(0, Math.min(1, this.life[i]));
      this.col[j] = this.base[i].r * f; this.col[j + 1] = this.base[i].g * f; this.col[j + 2] = this.base[i].b * f;
      if (this.life[i] <= 0) this.pos[j + 1] = -999;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

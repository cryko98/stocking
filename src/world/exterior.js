import * as THREE from 'three';
import { rng, fbm, smooth, canvasTex, woodTex, labelTex, shadow, Sparks } from '../util.js';
import { pineGeometry, pineMaterial, bulbString, makeGift, RoundedBoxGeometry } from './props.js';
import { STEPS } from '../content.js';
import { decorateExterior } from './details.js';

export const MOON_DIR = new THREE.Vector3(-0.42, 0.4, -0.82).normalize();

export function groundH(x, z) {
  const d = Math.hypot(x, z + 1);
  const amp = smooth(12, 48, d);
  let h = (fbm(x * 0.045 + 10, z * 0.045 + 3, 4) - 0.38) * 15 * amp;
  h += (fbm(x * 0.22, z * 0.22, 2) - 0.5) * 0.4 * smooth(4, 10, d);
  // trodden path to the door
  if (z > -1 && z < 20) h -= 0.1 * Math.exp(-Math.pow(x / 0.8, 2)) * smooth(20, 15, z);
  return h;
}

/* ---------------- sky ---------------- */
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uTime: { value: 0 }, uMoon: { value: MOON_DIR } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform float uTime; uniform vec3 uMoon;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.02; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(vec3(0.045,0.105,0.2), vec3(0.006,0.012,0.045), smoothstep(-0.05,0.65,h));
        col += vec3(0.07,0.13,0.2) * pow(1.-clamp(h,0.,1.), 7.);
        // stars
        vec3 p = d * 150.; vec3 ip = floor(p); vec3 fp = fract(p) - .5;
        float r = hash3(ip);
        float tw = .65 + .35 * sin(uTime * (1. + r * 3.) + r * 50.);
        float star = smoothstep(.16, .0, length(fp)) * step(.975, r) * tw;
        col += star * mix(vec3(.8,.9,1.), vec3(1.,.9,.7), fract(r*13.)) * smoothstep(0., .15, h) * 1.4;
        // aurora
        vec2 q = d.xz / (h + 0.32);
        float au = 0.;
        for(int i=0;i<3;i++){
          float fi = float(i);
          vec2 s = q * (1. + fi*.4) + vec2(uTime*.012*(fi+1.), fi*3.7);
          float n = fbm(vec2(s.x*1.1, s.y*.32));
          float band = smoothstep(.48,.74,n);
          float rays = .55 + .45 * sin(s.x*17. + n*11. + uTime*.5);
          au += band * rays * (1. - fi*.25);
        }
        float mask = smoothstep(0.03,.22,h) * smoothstep(.95,.35,h) * smoothstep(.5,-.6,d.z);
        vec3 ac = mix(vec3(.1,1.,.55), vec3(.55,.25,.95), smoothstep(.15,.75,h));
        col += ac * au * mask * .42;
        // a shooting star every so often
        float slot = floor(uTime / 9.); float pr = fract(uTime / 9.) * 6.;
        if (pr < 1.) {
          vec3 sa = normalize(vec3(hash(vec2(slot, 1.)) * 1.6 - .8, .45 + hash(vec2(slot, 2.)) * .35, -.8));
          vec3 sb = normalize(vec3(hash(vec2(slot, 3.)) - .5, -.35, hash(vec2(slot, 4.)) * .4 - .2));
          vec3 hd = normalize(sa + sb * pr * .45);
          vec3 pa = d - hd; float along = clamp(dot(pa, -sb) / .16, 0., 1.);
          float dist = length(pa + sb * along * .16);
          col += vec3(1., .95, .8) * smoothstep(.006, .0, dist) * (1. - along) * sin(pr * 3.14159) * 2.5;
        }
        // moon
        float md = dot(d, normalize(uMoon));
        col += vec3(1.,.97,.88) * smoothstep(.99935,.9995,md) * 3.;
        col += vec3(.45,.6,.9) * pow(max(md,0.), 220.) * .7;
        col += vec3(.2,.3,.5) * pow(max(md,0.), 14.) * .28;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  m.frustumCulled = false;
  return m;
}

/* ---------------- falling snow ---------------- */
export function makeSnow(count = 7000, box = new THREE.Vector3(46, 26, 46)) {
  const r = rng(7);
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = r() * box.x; pos[i * 3 + 1] = r() * box.y; pos[i * 3 + 2] = r() * box.z;
    seed[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uBox: { value: box }, uCam: { value: new THREE.Vector3() }, uScale: { value: 1 }, uSpeed: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; uniform vec3 uBox; uniform vec3 uCam; uniform float uScale; uniform float uSpeed;
      varying float vA;
      void main(){
        vec3 p = position;
        float sp = 1.1 + aSeed * 1.5;
        p.y -= uTime * sp * uSpeed;
        p.x += (sin(uTime*.6 + aSeed*40.) * .5 + uTime * .55) * uSpeed;
        p.z += cos(uTime*.45 + aSeed*23.) * .5 * uSpeed;
        p = mod(p - uCam + uBox*.5, uBox) - uBox*.5 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float size = mix(1.2, 3.6, aSeed*aSeed);
        gl_PointSize = size * uScale * 16. / max(-mv.z, .5);
        vA = smoothstep(26., 12., -mv.z) * (.45 + .55*aSeed) * smoothstep(.0, .25, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5,.08,d) * vA; if(a<.01) discard; gl_FragColor = vec4(vec3(.92,.96,1.), a); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

/* ---------------- cabin ---------------- */
function buildCabin(lights) {
  const cabin = new THREE.Group();
  const logTex = woodTex('#6a4429', '#2c170c', 3);
  logTex.wrapS = logTex.wrapT = THREE.RepeatWrapping;
  logTex.center.set(0.5, 0.5); logTex.rotation = Math.PI / 2; logTex.repeat.set(3, 1);
  const logMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.9, color: 0xb89a80 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTex('#3d2616', '#170b05', 5), roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6ff, roughness: 0.8 });
  const R = 0.2, W = 7, D = 5.5, N = 8;
  const log = (len, x, y, z, alongX) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 10), logMat);
    m.rotation.z = Math.PI / 2;
    if (!alongX) m.rotation.y = Math.PI / 2;
    m.position.set(x, y, z);
    cabin.add(m);
  };
  for (let i = 0; i < N; i++) {
    const y = R + i * R * 2;
    // back
    log(W + 0.9, 0, y, -D / 2, true);
    // front, split around the doorway
    if (y < 2.3) {
      const seg = (W + 0.9) / 2 - 0.68;
      log(seg, -(0.68 + seg / 2), y, D / 2, true);
      log(seg, 0.68 + seg / 2, y, D / 2, true);
    } else log(W + 0.9, 0, y, D / 2, true);
    // sides, offset half a log for the notched-corner look
    log(D + 0.9, -W / 2, y + R, 0, false);
    log(D + 0.9, W / 2, y + R, 0, false);
  }
  const wallTop = N * R * 2;

  // gables
  const pitch = THREE.MathUtils.degToRad(36), half = D / 2 + 0.75, rise = half * Math.tan(pitch);
  const plankTex = woodTex('#5a3922', '#20110a', 9, 0);
  const gShape = new THREE.Shape();
  gShape.moveTo(-D / 2 - 0.1, 0); gShape.lineTo(D / 2 + 0.1, 0); gShape.lineTo(0, (D / 2 + 0.1) * Math.tan(pitch)); gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.16, bevelEnabled: false });
  const gMat = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(gGeo, gMat);
    g.rotation.y = Math.PI / 2;
    g.position.set(s * (W / 2) - 0.08, wallTop + 0.15, 0);
    cabin.add(g);
  }
  // little round attic window, glowing
  const attic = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
  attic.position.set(0, 0, 0);

  // roof slabs + snow
  const slabLen = half / Math.cos(pitch) + 0.1;
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(0, wallTop + 0.12 + rise, 0);
    piv.rotation.x = s * pitch;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 0.16, slabLen), darkWood);
    roof.position.set(0, 0, (s * slabLen) / 2);
    const snow = new THREE.Mesh(new RoundedBoxGeometry(W + 1.75, 0.36, slabLen + 0.12, 4, 0.17), snowMat);
    snow.position.set(0, 0.24, (s * slabLen) / 2 + s * 0.04);
    piv.add(roof, snow);
    // a few icicles on the eave
    const r = rng(s + 5);
    for (let i = 0; i < 16; i++) {
      const len = 0.15 + r() * 0.35;
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.03, len, 5), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.15, transparent: true, opacity: 0.75 }));
      ic.rotation.x = Math.PI - s * pitch;
      ic.position.set(-W / 2 - 0.6 + r() * (W + 1.2), 0.0, s * (slabLen + 0.02));
      ic.translateY(len / 2);
      piv.add(ic);
    }
    cabin.add(piv);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, W + 1.8, 10), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, wallTop + 0.42 + rise, 0);
  cabin.add(ridge);

  // chimney
  const stoneT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a3a40'; g.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) {
      const v = 70 + r() * 50;
      g.fillStyle = `rgb(${v},${v * 0.97},${v * 1.05})`;
      const ox = (y % 2) * 26;
      g.beginPath(); g.roundRect(x * 52 - ox + 3, y * 32 + 3, 46, 26, 7); g.fill();
    }
  }, { repeat: [1, 3] });
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.6, 0.95), new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.95 }));
  chim.position.set(2.0, wallTop + 1.9, -0.9);
  const chimSnow = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.3, 1.15, 3, 0.14), snowMat);
  chimSnow.position.set(2.0, wallTop + 3.8, -0.9);
  cabin.add(chim, chimSnow);
  cabin.userData.chimneyTop = new THREE.Vector3(2.0, wallTop + 4.0, -0.9);

  // windows
  const winTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.7, 10, w / 2, h / 2, w * 0.8);
    gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.5, '#ffb44d'); gr.addColorStop(1, '#c75a12');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,30,10,.55)';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(70, 90, 0, 256); g.fill();
    g.beginPath(); g.moveTo(256, 0); g.quadraticCurveTo(186, 90, 256, 256); g.fill();
    // frost in the corners
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (const [x, y] of [[0, 256], [256, 256]]) { g.beginPath(); g.arc(x, y, 60, 0, Math.PI * 2); g.fill(); }
  });
  const winMat = new THREE.MeshBasicMaterial({ map: winTex, color: new THREE.Color(1.25, 1.0, 0.75) });
  for (const x of [-2.25, 2.25]) {
    const w = new THREE.Group();
    w.position.set(x, 1.65, D / 2 + 0.16);
    w.add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 0.14), darkWood));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), winMat);
    pane.position.z = 0.075;
    w.add(pane);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.05), darkWood); b1.position.z = 0.09;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.05), darkWood); b2.position.z = 0.09;
    const sill = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.2, 0.34, 3, 0.09), snowMat); sill.position.set(0, -0.72, 0.1);
    w.add(b1, b2, sill);
    cabin.add(w);
    const pl = new THREE.PointLight(0xffa64d, 9, 9, 1.8);
    pl.position.set(x, 1.5, D / 2 + 1.2);
    cabin.add(pl);
  }

  // door
  const frame = new THREE.Group();
  frame.position.set(0, 0, D / 2);
  const fm = darkWood;
  const jl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.5), fm); jl.position.set(-0.7, 1.2, 0);
  const jr = jl.clone(); jr.position.x = 0.7;
  const jt = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.55), fm); jt.position.set(0, 2.4, 0);
  const lintelSnow = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.2, 0.6, 3, 0.09), snowMat); lintelSnow.position.set(0, 2.56, 0.03);
  frame.add(jl, jr, jt, lintelSnow);
  cabin.add(frame);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.62, 0.05, D / 2 + 0.05);
  const doorTex = woodTex('#7a2a1c', '#3a0f08', 11);
  doorTex.center.set(0.5, 0.5); doorTex.rotation = Math.PI / 2;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.26, 0.1), new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.7 }));
  door.position.set(0.62, 1.13, 0);
  doorPivot.add(door);
  for (const x of [0.22, 0.62, 1.02]) {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.2, 0.11), new THREE.MeshStandardMaterial({ color: 0x2a0a06 }));
    groove.position.set(x, 1.13, 0.005);
    doorPivot.add(groove);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.9, roughness: 0.25 }));
  knob.position.set(1.08, 1.05, 0.1);
  doorPivot.add(knob);
  // wreath
  const wreath = new THREE.Group();
  wreath.position.set(0.62, 1.62, 0.09);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 22), new THREE.MeshStandardMaterial({ color: 0x1d5a35, roughness: 1, flatShading: true }));
  wreath.add(ring);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd4241b, emissive: 0xd4241b, emissiveIntensity: 0.6 }));
    b.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.08);
    wreath.add(b);
  }
  const bow = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.12, 0.06, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.5, roughness: 0.4 }));
  bow.position.set(0, -0.3, 0.1);
  wreath.add(bow);
  doorPivot.add(wreath);
  cabin.add(doorPivot);

  // warm glow you walk into
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.7, 0.7) }));
  glow.position.set(0, 1.2, D / 2 - 0.45);
  cabin.add(glow);
  const blocker = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, wallTop, D - 0.5), new THREE.MeshBasicMaterial({ color: 0x120904 }));
  blocker.position.y = wallTop / 2;
  blocker.scale.z = 0.8; blocker.position.z = -0.35;
  cabin.add(blocker);

  // porch step + lantern
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.2), darkWood);
  step.position.set(0, 0.04, D / 2 + 0.75);
  cabin.add(step);
  const lantern = new THREE.Group();
  lantern.position.set(1.15, 2.05, D / 2 + 0.36);
  lantern.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.3, 0.55) })));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 4), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6, roughness: 0.5 }));
  cap.position.y = 0.21; cap.rotation.y = Math.PI / 4;
  lantern.add(cap);
  const ll = new THREE.PointLight(0xffb25e, 16, 10, 1.7);
  ll.position.set(0, 0, 0.5);
  lantern.add(ll);
  lights.flicker.push(ll);
  cabin.add(lantern);

  // string lights along the front eave
  const eaveY = wallTop + 0.05, eaveZ = half + 0.05;
  const pts = [];
  const spans = 4, per = 9;
  for (let s = 0; s < spans; s++) for (let i = 0; i < per; i++) {
    const t = i / per;
    const x = -W / 2 - 0.7 + ((s + t) / spans) * (W + 1.4);
    pts.push(new THREE.Vector3(x, eaveY - Math.sin(t * Math.PI) * 0.22, eaveZ));
  }
  const str = bulbString(pts, { size: 0.065, power: 4 });
  cabin.add(str.group);
  cabin.userData.bulbs = str;
  cabin.userData.doorPivot = doorPivot;
  cabin.userData.doorObjects = [door, frame, wreath, glow];
  return cabin;
}

/* ---------------- sign post ---------------- */
function buildSignpost() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#6f4a2c', '#2e190d', 31), roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6ff, roughness: 0.8 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.5, 8), wood);
  post.position.y = 1.75;
  g.add(post);
  const head = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.5, 0.09, 2, 0.03), wood);
  head.position.set(0, 3.1, 0.12);
  const headTxt = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: labelTex('How it works', { font: 'italic 600 74px Fraunces, Georgia, serif', color: '#ffe2a6' }), transparent: true }));
  headTxt.position.set(0, 3.1, 0.17);
  const hs = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.16, 0.2, 3, 0.07), snowMat);
  hs.position.set(0, 3.39, 0.12);
  g.add(head, headTxt, hs);
  STEPS.forEach(([name], i) => {
    const dir = i % 2 ? -1 : 1;
    const s = new THREE.Shape();
    s.moveTo(-0.7, -0.17); s.lineTo(0.55, -0.17); s.lineTo(0.8, 0); s.lineTo(0.55, 0.17); s.lineTo(-0.7, 0.17); s.closePath();
    const plank = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), wood);
    const grp = new THREE.Group();
    grp.position.set(dir * 0.22, 2.55 - i * 0.44, 0.1);
    plank.scale.x = dir;
    grp.rotation.z = (i % 2 ? 1 : -1) * 0.05 * (i + 1) * 0.5;
    const txt = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.3), new THREE.MeshBasicMaterial({ map: labelTex(`0${i + 1}  ${name}`, { font: '600 70px Fraunces, Georgia, serif', color: '#f6ead2' }), transparent: true }));
    txt.position.set(-dir * 0.06, 0, 0.08);
    const sn = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.1, 0.14, 2, 0.045), snowMat);
    sn.position.set(-dir * 0.08, 0.2, 0.035);
    grp.add(plank, txt, sn);
    g.add(grp);
  });
  return shadow(g);
}

/* ---------------- sleigh ---------------- */
function buildSleigh() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xa3181a, roughness: 0.4, metalness: 0.1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b04a, roughness: 0.3, metalness: 0.85 });
  const s = new THREE.Shape();
  s.moveTo(-1.1, 0.3); s.lineTo(0.9, 0.3);
  s.bezierCurveTo(1.45, 0.3, 1.7, 0.8, 1.38, 1.25);
  s.lineTo(1.22, 1.16);
  s.bezierCurveTo(1.34, 0.86, 1.15, 0.68, 0.8, 0.68);
  s.lineTo(-0.45, 0.68); s.lineTo(-0.78, 1.32);
  s.bezierCurveTo(-0.98, 1.5, -1.26, 1.38, -1.2, 1.1);
  s.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 }), red);
  body.position.z = -0.55;
  g.add(body);
  for (const z of [-0.52, 0.52]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 0.04, z), new THREE.Vector3(0.9, 0.04, z), new THREE.Vector3(1.6, 0.16, z),
      new THREE.Vector3(1.92, 0.6, z), new THREE.Vector3(1.72, 0.98, z), new THREE.Vector3(1.48, 0.86, z),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 8), gold));
    for (const x of [-0.8, 0.5]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), gold);
      st.position.set(x, 0.18, z);
      g.add(st);
    }
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.03), gold);
    trim.position.set(-0.1, 0.5, z * 1.14);
    g.add(trim);
  }
  // sack + presents
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 }));
  sack.scale.set(1, 1.1, 0.95); sack.position.set(-0.35, 1.12, 0);
  g.add(sack);
  const colors = [[0x1f6b46, 0xf3d27a], [0xf2ead8, 0xb3261e], [0x1d3f7a, 0xf2ead8], [0xd9a520, 0xb3261e]];
  [[0.35, 0.68, -0.2, 0.42], [0.42, 0.68, 0.28, 0.34], [0.78, 0.68, 0.02, 0.3], [0.05, 1.0, 0.3, 0.28]].forEach(([x, y, z, sz], i) => {
    const gift = makeGift({ w: sz, h: sz * 0.8, d: sz, color: colors[i][0], ribbon: colors[i][1] });
    gift.position.set(x, y, z); gift.rotation.y = i * 0.7;
    g.add(gift);
  });
  return shadow(g);
}

function buildSnowman() {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85 });
  const coal = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.6 });
  [[0.55, 0.5], [0.4, 1.22], [0.28, 1.78]].forEach(([r, y]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), snow);
    m.position.y = y; m.scale.y = 0.92; g.add(m);
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.78, 0.4); g.add(nose);
  for (const x of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), coal); e.position.set(x, 1.87, 0.24); g.add(e); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), coal); b.position.set(0, 1.05 + i * 0.17, 0.39 - Math.abs(i - 1) * 0.03); g.add(b); }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.9 }));
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.52; g.add(scarf);
  const tail = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.42, 0.06, 2, 0.02), scarf.material);
  tail.position.set(0.2, 1.3, 0.24); tail.rotation.z = 0.2; g.add(tail);
  const hatM = new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: 0.7 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18), hatM); brim.position.y = 2.0;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.3, 18), hatM); top.position.y = 2.16;
  g.add(brim, top);
  const stick = new THREE.MeshStandardMaterial({ color: 0x3b2416 });
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.7, 5), stick); a.position.set(s * 0.6, 1.4, 0); a.rotation.z = -s * 1.0; g.add(a); }
  return shadow(g);
}

/* ---------------- the whole outdoors ---------------- */
export function buildExterior() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1a30, 0.017);
  const lights = { flicker: [] };
  const updaters = [];

  const sky = makeSky();
  scene.add(sky);

  scene.add(new THREE.HemisphereLight(0x4a6ea8, 0x0b1020, 1.15));
  const moon = new THREE.DirectionalLight(0xa9c4ff, 2.2);
  moon.position.copy(MOON_DIR).multiplyScalar(60);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 140 });
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04;
  scene.add(moon);

  // ground
  const gg = new THREE.PlaneGeometry(240, 240, 200, 200);
  gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, groundH(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0xdfe8fb, roughness: 0.82 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // far ridge
  const mg = new THREE.CylinderGeometry(120, 120, 1, 160, 1, true);
  const mp = mg.attributes.position;
  const mcol = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) {
    const a = Math.atan2(mp.getZ(i), mp.getX(i));
    const top = mp.getY(i) > 0;
    const hgt = 3 + Math.pow(fbm(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5, 5), 1.6) * 62 + Math.abs(Math.sin(a * 9)) * 3;
    mp.setY(i, top ? hgt : -6);
    const c = top ? new THREE.Color(0x5f7fb5) : new THREE.Color(0x0a1830);
    mcol.set([c.r, c.g, c.b], i * 3);
  }
  mg.setAttribute('color', new THREE.BufferAttribute(mcol, 3));
  const ridge = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, transparent: true, opacity: 0.5 }));
  scene.add(ridge);

  // forest
  const r = rng(99);
  const variants = [pineGeometry({ height: 6, radius: 1.7, layers: 5, seed: 1 }), pineGeometry({ height: 7.5, radius: 1.6, layers: 6, seed: 2 }), pineGeometry({ height: 4.6, radius: 1.5, layers: 4, seed: 3 })];
  const pm = pineMaterial();
  const lists = [[], [], []];
  let tries = 0;
  while (lists.flat().length < 330 && tries++ < 5000) {
    const a = r() * Math.PI * 2, d = 12.5 + Math.pow(r(), 0.8) * 75;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 3;
    if (Math.abs(x) < 4.2 + Math.max(0, z) * 0.16 && z > 0) continue; // keep the approach open
    if (Math.hypot(x - 5.5, z - 3.5) < 5 || Math.hypot(x + 9, z - 2.5) < 4.5) continue;
    lists[(r() * 3) | 0].push([x, z, 0.75 + r() * 0.9, r() * 6.28]);
  }
  const dummy = new THREE.Object3D();
  lists.forEach((list, vi) => {
    const im = new THREE.InstancedMesh(variants[vi], pm, list.length);
    list.forEach(([x, z, s, rot], i) => {
      dummy.position.set(x, groundH(x, z) - 0.15, z);
      dummy.scale.setScalar(s); dummy.rotation.set((r() - 0.5) * 0.06, rot, (r() - 0.5) * 0.06);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im);
  });

  // cabin
  const cabin = shadow(buildCabin(lights));
  cabin.position.set(0, 0, -4);
  scene.add(cabin);
  cabin.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial) { o.castShadow = false; o.receiveShadow = false; } });

  // chimney smoke
  const smokeTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(230,236,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const chimTop = cabin.userData.chimneyTop.clone().add(cabin.position);
  const puffs = [];
  for (let i = 0; i < 22; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, color: 0xb8c6e6, fog: false }));
    sp.userData.o = i / 22;
    scene.add(sp); puffs.push(sp);
  }
  updaters.push((t) => {
    for (const p of puffs) {
      const k = (t * 0.07 + p.userData.o) % 1;
      p.position.set(chimTop.x + k * k * 5 + Math.sin(k * 9 + p.userData.o * 20) * 0.25, chimTop.y + k * 7, chimTop.z + Math.cos(k * 7 + p.userData.o * 9) * 0.3);
      const s = 0.5 + k * 3.4; p.scale.set(s, s, s);
      p.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.5;
    }
  });

  // lantern posts lining the path
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.8 });
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.25, 0.5) });
  [[-1.5, 9, true], [1.9, 6.5, true], [-1.9, 2.5, false]].forEach(([x, z, real]) => {
    const g = new THREE.Group();
    g.position.set(x, groundH(x, z), z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.7, 6), postMat); post.position.y = 0.85;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), lampMat); lamp.position.y = 1.8;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), postMat); hat.position.y = 2.0; hat.rotation.y = Math.PI / 4;
    const sn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf1f6ff })); sn.position.y = 2.06; sn.scale.y = 0.5;
    g.add(post, lamp, hat, sn);
    post.castShadow = true;
    if (real) { const pl = new THREE.PointLight(0xffb25e, 9, 9, 1.8); pl.position.y = 1.8; g.add(pl); lights.flicker.push(pl); }
    scene.add(g);
  });

  // sign post
  const sign = buildSignpost();
  sign.position.set(-3.5, groundH(-3.5, 6.5) - 0.1, 6.5);
  sign.rotation.y = 0.44;
  scene.add(sign);

  // sleigh + snowman
  const sleigh = buildSleigh();
  sleigh.position.set(-9, groundH(-9, 2.5) + 0.02, 2.5);
  sleigh.rotation.y = 0.54;
  scene.add(sleigh);
  const sleighLight = new THREE.PointLight(0xffc27a, 6, 7, 1.8);
  sleighLight.position.set(-6.2, 1.7, 6.4); sleighLight.intensity = 9;
  scene.add(sleighLight);

  const snowman = buildSnowman();
  snowman.position.set(3.4, groundH(3.4, 1.7) - 0.05, 1.7);
  snowman.rotation.y = -0.15;
  scene.add(snowman);

  /* ---- the tree you decorate ---- */
  const TREE_H = 6.2, TREE_R = 2.15;
  const treeGeo = pineGeometry({ height: TREE_H, radius: TREE_R, layers: 6, seg: 14, seed: 44 });
  const tree = new THREE.Mesh(treeGeo, pineMaterial());
  tree.position.set(5.5, groundH(5.5, 3.5) - 0.1, 3.5);
  tree.castShadow = true; tree.receiveShadow = true;
  scene.add(tree);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshStandardMaterial({ color: 0x3a2a08, emissive: 0xffc94a, emissiveIntensity: 0.6 }));
  star.position.y = TREE_H + 0.2; star.scale.set(1, 1.5, 0.45);
  tree.add(star);
  const tpts = [];
  for (let i = 0; i < 90; i++) {
    const k = i / 90, y = TREE_H * (0.13 + k * 0.8), rad = TREE_R * (1 - y / TREE_H) * 0.86 + 0.12, a = k * Math.PI * 2 * 6.5;
    tpts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  const treeBulbs = bulbString(tpts, { size: 0.055, power: 0.5 });
  tree.add(treeBulbs.group);
  const treeLight = new THREE.PointLight(0xffc27a, 0, 14, 1.6);
  treeLight.position.set(0, 2.6, 2.4);
  tree.add(treeLight);
  const ornaments = new THREE.Group();
  tree.add(ornaments);
  const ornGeo = new THREE.SphereGeometry(0.12, 14, 10);
  const ornColors = [0xd4241b, 0xe8b84a, 0x2c7be0, 0xf4f1e8, 0x1e9a5a, 0xc13f9a];
  const ornMats = ornColors.map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.2, emissive: c, emissiveIntensity: 0.35 }));
  const sparks = new Sparks(scene);
  const treeApi = {
    lit: false,
    list: [],
    add(worldPoint, silent) {
      if (this.list.length >= 80) return false;
      const p = tree.worldToLocal(worldPoint.clone());
      p.y -= 0.1;
      const ci = this.list.length % ornMats.length;
      const m = new THREE.Mesh(ornGeo, ornMats[ci]);
      m.position.copy(p);
      ornaments.add(m);
      this.list.push([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]);
      if (!silent) sparks.burst(worldPoint, 18, [ornColors[ci], 0xffffff], 0.9, 0.6);
      return true;
    },
    restore(list) { for (const [x, y, z] of list) this.add(tree.localToWorld(new THREE.Vector3(x, y + 0.1, z)), true); },
    clear() { ornaments.clear(); this.list = []; },
    setLit(on) {
      this.lit = on;
      treeBulbs.power = on ? 4.5 : 0.5;
      star.material.emissiveIntensity = on ? 5 : 0.6;
      treeLight.intensity = on ? 22 : 0;
      if (on) sparks.burst(tree.localToWorld(new THREE.Vector3(0, TREE_H + 0.2, 0)), 80, [0xffd27a, 0xffffff], 2.4, 1.5);
    },
  };

  const extra = decorateExterior({ scene, cabin, sleigh, tree, sparks, groundH });

  // snow
  const snow = makeSnow();
  scene.add(snow);

  const doorPivot = cabin.userData.doorPivot;
  scene.updateMatrixWorld(true);

  return {
    scene,
    sparks,
    tree: treeApi,
    eggs: extra.eggs,
    treeMesh: tree,
    doorPivot,
    bloom: { strength: 0.5, radius: 0.7, threshold: 0.9 },
    hotspots: [
      { id: 'signpost', label: 'How it works', objects: [sign], anchor: new THREE.Vector3(-3.5, 3.9, 6.5) },
      { id: 'tree', label: 'Deck the tree', objects: [tree], anchor: new THREE.Vector3(5.5, 4.4, 3.5) },
      { id: 'sleigh', label: 'Sal’s Sleigh Ride', objects: [sleigh, ...extra.sleighObjects], anchor: new THREE.Vector3(-9, 2.2, 2.5) },
      { id: 'door', label: 'Step inside', objects: cabin.userData.doorObjects, anchor: new THREE.Vector3(0, 1.5, -1.1) },
    ],
    update(t, dt, camera, look = 0) {
      sky.material.uniforms.uTime.value = t;
      sky.position.copy(camera.position);
      snow.material.uniforms.uTime.value = t;
      snow.material.uniforms.uCam.value.copy(camera.position);
      cabin.userData.bulbs.update(t);
      treeBulbs.update(t);
      star.rotation.y = t * 0.6;
      lights.flicker.forEach((l, i) => {
        if (l.userData.base === undefined) l.userData.base = l.intensity;
        l.intensity = l.userData.base * (0.86 + 0.14 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i));
      });
      for (const u of updaters) u(t, dt);
      extra.update(t, dt, look);
      sparks.update(dt);
    },
  };
}

import * as THREE from 'three';
import { rng, canvasTex, woodTex, labelTex, shadow, Sparks } from '../util.js';
import { pineGeometry, pineMaterial, bulbString, makeGift, RoundedBoxGeometry } from './props.js';
import { makeSnow } from './exterior.js';
import { DONATION } from '../content.js';
import { decorateInterior } from './details.js';

const RW = 8.4, RD = 6.4, RH = 3.5; // room

function fireMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSeed: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime; uniform float uSeed;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.1; a*=.5; } return s; }
      void main(){
        vec2 uv = vUv;
        float t = uTime * 1.7 + uSeed * 10.;
        float n = fbm(vec2(uv.x * 3.2 + uSeed * 5., uv.y * 2.4 - t));
        float n2 = fbm(vec2(uv.x * 7. - uSeed, uv.y * 5. - t * 1.6));
        float x = uv.x - .5 + (n - .5) * .34 * uv.y;
        float width = mix(.42, .02, pow(uv.y, .8));
        float body = smoothstep(width, width * .25, abs(x));
        float tip = smoothstep(1., .15, uv.y + (n2 - .5) * .7);
        float f = body * tip * (.55 + n * .9);
        f *= smoothstep(0., .08, uv.y);
        vec3 col = mix(vec3(.9,.12,.02), vec3(1.,.5,.06), smoothstep(.1,.5,f));
        col = mix(col, vec3(1.,.9,.55), smoothstep(.55,1.,f));
        gl_FragColor = vec4(col * f * 1.25, f);
      }`,
  });
}

function knitTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a5161a'; g.fillRect(0, 0, w, h);
    // knit ribs
    g.globalAlpha = 0.16;
    for (let x = 0; x < w; x += 10) { g.fillStyle = x % 20 ? '#000' : '#fff'; g.fillRect(x, 0, 4, h); }
    g.globalAlpha = 1;
    const white = '#f6efe2';
    const band = (y, bh) => { g.fillStyle = white; g.fillRect(0, y, w, bh); };
    band(60, 6); band(150, 6); band(300, 6); band(392, 6);
    // zigzags
    g.strokeStyle = white; g.lineWidth = 7;
    for (const y0 of [36, 276]) { g.beginPath(); for (let x = 0; x <= w; x += 32) { g.lineTo(x, y0 + ((x / 32) % 2 ? 0 : 18)); } g.stroke(); }
    // snowflakes
    const flake = (x, y, s) => {
      g.save(); g.translate(x, y); g.strokeStyle = white; g.lineWidth = 5;
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); }
      g.restore();
    };
    for (let x = 40; x < w; x += 104) { flake(x, 106, 26); flake(x + 52, 346, 26); }
    // diamonds
    g.fillStyle = white;
    for (let x = 16; x < w; x += 44) { for (const y of [205, 250, 440, 480]) { g.save(); g.translate(x + (y % 90 ? 22 : 0), y); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); } }
  });
}

function buildStocking() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 1); s.lineTo(0.38, 1); s.lineTo(0.4, 0.44);
  s.bezierCurveTo(0.44, 0.35, 0.64, 0.31, 0.76, 0.23);
  s.bezierCurveTo(0.92, 0.12, 0.86, -0.05, 0.68, -0.05);
  s.lineTo(0.22, -0.05);
  s.bezierCurveTo(0.02, -0.05, -0.07, 0.1, -0.02, 0.32);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 6, curveSegments: 20 });
  const tex = knitTexture();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.05, 1);
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, emissive: 0x5a0a06, emissiveIntensity: 0.25 }));
  body.position.set(-0.19, -1, -0.05);
  const fluff = new THREE.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 1 });
  const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.36, 5, 0.11), fluff);
  cuff.position.set(0, -0.06, 0);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), fluff);
  toe.scale.set(1, 0.9, 0.8); toe.position.set(0.56, -0.93, 0);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 16), new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.8, roughness: 0.3 }));
  loop.position.set(-0.2, 0.1, 0);
  // gifts peeking out of the top
  const peek = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.22, 0.14, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x1f6b46, roughness: 0.5 }));
  peek.position.set(0.08, 0.12, 0); peek.rotation.z = 0.25;
  const cane = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf6efe2, emissive: 0xb3261e, emissiveIntensity: 0.3 }));
  cane.position.set(-0.08, 0.24, 0.02);
  const caneStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), cane.material);
  caneStem.position.set(-0.01, 0.12, 0.02);
  g.add(body, cuff, toe, loop, peek, cane, caneStem);
  return g;
}

export function buildInterior() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070403);
  const updaters = [];
  const R = rng(5);

  /* ---- shell ---- */
  const floorTex = woodTex('#5b3a22', '#1f1009', 41, 9);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ map: woodTex('#3b2415', '#150a05', 42, 7), roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = RH;
  scene.add(ceil);
  const logTex = woodTex('#70482b', '#2c170c', 43);
  logTex.wrapS = logTex.wrapT = THREE.RepeatWrapping; logTex.center.set(0.5, 0.5); logTex.rotation = Math.PI / 2; logTex.repeat.set(3, 1);
  const logMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.82, color: 0xc7a98d });
  const LR = 0.2, n = Math.ceil(RH / (LR * 2));
  for (let i = 0; i < n; i++) {
    const y = LR + i * LR * 2;
    for (const [len, x, z, alongX] of [[RW, 0, -RD / 2, true], [RW, 0, RD / 2, true], [RD, -RW / 2, 0, false], [RD, RW / 2, 0, false]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, len + 0.4, 10), logMat);
      m.rotation.z = Math.PI / 2; if (!alongX) m.rotation.y = Math.PI / 2;
      m.position.set(x, y, z); m.receiveShadow = true;
      scene.add(m);
    }
  }
  const beamMat = new THREE.MeshStandardMaterial({ map: woodTex('#3a2313', '#120803', 44), roughness: 0.9 });
  for (const z of [-1.6, 0.4, 2.4]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.26, 0.26), beamMat);
    b.position.set(0, RH - 0.14, z); scene.add(b);
  }

  /* ---- fireplace ---- */
  const fp = new THREE.Group();
  fp.position.set(0, 0, -RD / 2 + 0.15);
  scene.add(fp);
  const stoneMats = [0x5c5a5e, 0x6b6763, 0x4c4b52, 0x77716a, 0x5a5550].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  const stone = (x, y, z, w, h, d) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22), stoneMats[(R() * stoneMats.length) | 0]);
    m.position.set(x + (R() - 0.5) * 0.02, y, z + (R() - 0.5) * 0.05);
    m.castShadow = true; m.receiveShadow = true;
    fp.add(m);
  };
  // courses of stone: pillars, lintel, chimney breast
  const course = (x0, x1, y, h, z, d) => {
    let x = x0;
    while (x < x1 - 0.02) {
      const w = Math.min(x1 - x, 0.28 + R() * 0.26);
      stone(x + w / 2, y + h / 2, z, w - 0.02, h - 0.02, d);
      x += w;
    }
  };
  const OW = 0.78, OH = 1.12; // opening half-width, height
  for (let y = 0; y < OH; y += 0.224) { course(-1.5, -OW, y, 0.224, 0.4, 0.8); course(OW, 1.5, y, 0.224, 0.4, 0.8); }
  for (let y = OH; y < 1.5; y += 0.19) course(-1.5, 1.5, y, 0.19, 0.4, 0.8);
  for (let y = 1.62; y < RH; y += 0.235) course(-1.05, 1.05, y, 0.235, 0.22, 0.5);
  const hearth = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.14, 1.5, 2, 0.04), stoneMats[2]);
  hearth.position.set(0, 0.07, 0.55); hearth.receiveShadow = true; fp.add(hearth);
  const back = new THREE.Mesh(new THREE.BoxGeometry(OW * 2 + 0.1, OH + 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 1 }));
  back.position.set(0, OH / 2, 0.02); fp.add(back);
  // mantel
  const mantel = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.15, 0.6, 2, 0.03), new THREE.MeshStandardMaterial({ map: woodTex('#5a3620', '#1d0e06', 45), roughness: 0.6 }));
  mantel.position.set(0, 1.57, 0.62); mantel.castShadow = true; mantel.receiveShadow = true; fp.add(mantel);
  const MANTEL_TOP = 1.645, MANTEL_FRONT = 0.92;

  // logs + embers
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x1a0c06, emissive: 0xff4a0a, emissiveIntensity: 1.0, roughness: 1 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x24140b, roughness: 1 });
  [[-0.18, 0.24, 0.5, 0.4], [0.2, 0.24, 0.52, -0.5], [0, 0.4, 0.5, 0.1]].forEach(([x, y, z, ry], i) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.95, 8), i === 2 ? barkMat : emberMat);
    l.rotation.z = Math.PI / 2; l.rotation.y = ry; l.position.set(x, y, z);
    fp.add(l);
  });
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), emberMat);
  coals.scale.set(1.2, 0.16, 0.7); coals.position.set(0, 0.17, 0.5); fp.add(coals);
  const grate = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, metalness: 0.8, roughness: 0.5 });
  for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.03), grate); b.position.set(i * 0.2, 0.28, 0.86); fp.add(b); }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.03), grate); rail.position.set(0, 0.42, 0.86); fp.add(rail);

  const fires = [];
  [[0, 0, 1.25, 1.15, 0], [-0.22, 0.5, 0.85, 0.85, 1], [0.24, -0.4, 0.9, 0.9, 2], [0.02, 1.2, 0.7, 1.0, 3]].forEach(([x, ry, w, h, seed]) => {
    const mat = fireMaterial(); mat.uniforms.uSeed.value = seed;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    f.position.set(x, 0.22 + h / 2, 0.5); f.rotation.y = ry;
    fp.add(f); fires.push(mat);
  });
  const fireLight = new THREE.PointLight(0xff8a3c, 15, 14, 1.7);
  fireLight.position.set(0, 0.75, -RD / 2 + 1.25);
  fireLight.castShadow = true; fireLight.shadow.mapSize.set(1024, 1024); fireLight.shadow.bias = -0.004; fireLight.shadow.normalBias = 0.03;
  scene.add(fireLight);
  const fireFill = new THREE.PointLight(0xff6a2a, 3.5, 6, 2);
  fireFill.position.set(0, 0.5, -RD / 2 + 0.75);
  scene.add(fireFill);
  const sparks = new Sparks(scene, 300);
  const emberOrigin = new THREE.Vector3(0, 0.45, -RD / 2 + 0.7);
  let emberClock = 0;
  updaters.push((t, dt) => {
    for (const m of fires) m.uniforms.uTime.value = t;
    const fl = 0.82 + 0.18 * Math.sin(t * 11.3) * Math.sin(t * 7.1 + 1.3) + 0.06 * Math.sin(t * 23.7);
    fireLight.intensity = 15 * fl; fireFill.intensity = 3.5 * fl;
    fireLight.position.x = Math.sin(t * 6.3) * 0.06;
    emberMat.emissiveIntensity = 0.9 + 0.35 * Math.sin(t * 3.1);
    emberClock -= dt;
    if (emberClock < 0) { emberClock = 0.25 + Math.random() * 0.6; sparks.burst(emberOrigin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0, 0)), 2, [0xff7a2a, 0xffb347], 0.3, 1.5); }
  });

  // garland with lights along the mantel
  const gpts = [], garland = new THREE.Group();
  const gMat = new THREE.MeshStandardMaterial({ color: 0x1b5a35, roughness: 1, flatShading: true });
  for (let i = 0; i <= 28; i++) {
    const k = i / 28, x = -1.7 + k * 3.4, sag = Math.sin(((k * 3) % 1) * Math.PI) * 0.16;
    const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085 + R() * 0.03, 0), gMat);
    tuft.position.set(x, 1.5 - sag, MANTEL_FRONT + 0.02); tuft.rotation.set(R() * 3, R() * 3, 0);
    garland.add(tuft);
    if (i % 2 === 0) gpts.push(new THREE.Vector3(x, 1.5 - sag - 0.02, MANTEL_FRONT + 0.1));
  }
  fp.add(garland);
  const garlandBulbs = bulbString(gpts, { size: 0.03, power: 1.7 });
  fp.add(garlandBulbs.group);

  /* ---- the stocking ---- */
  const stocking = buildStocking();
  const stockingPivot = new THREE.Group();
  stockingPivot.position.set(-1.12, 1.44, MANTEL_FRONT + 0.14);
  stockingPivot.add(stocking);
  stocking.scale.setScalar(0.92);
  fp.add(stockingPivot);
  shadow(stockingPivot, true, false);
  const stockingGlow = new THREE.PointLight(0xffc56a, 0.9, 2.2, 2);
  stockingGlow.position.set(0.1, -0.4, 0.6);
  stockingPivot.add(stockingGlow);
  updaters.push((t) => { stockingPivot.rotation.z = Math.sin(t * 0.9) * 0.025 + (stockingPivot.userData.kick || 0); });

  /* ---- donation jar on the mantel ---- */
  const jar = new THREE.Group();
  jar.position.set(1.05, MANTEL_TOP, 0.64);
  fp.add(jar);
  const JR = 0.2, JH = 0.52;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(JR, JR, JH, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = JH / 2; glass.renderOrder = 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(JR, 0.014, 8, 28), new THREE.MeshStandardMaterial({ color: 0xbfd8ee, roughness: 0.2, transparent: true, opacity: 0.7 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = JH;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(JR, JR, 0.02, 28), rim.material); base.position.y = 0.01;
  jar.add(glass, rim, base);
  const fill = Math.min(1, (DONATION.totalSol % DONATION.milestoneSol) / DONATION.milestoneSol);
  const coinGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.008, 12);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xf0bd4f, metalness: 0.95, roughness: 0.25, emissive: 0xffa41a, emissiveIntensity: 0.18 });
  const nCoins = Math.max(8, Math.round(360 * fill));
  const coins = new THREE.InstancedMesh(coinGeo, coinMat, nCoins);
  const d = new THREE.Object3D();
  const fillH = Math.max(0.03, (JH - 0.06) * fill);
  for (let i = 0; i < nCoins; i++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * (JR - 0.045);
    d.position.set(Math.cos(a) * rr, 0.03 + (i / nCoins) * fillH, Math.sin(a) * rr);
    d.rotation.set((R() - 0.5) * 0.9, R() * 3, (R() - 0.5) * 0.9);
    d.updateMatrix(); coins.setMatrixAt(i, d.matrix);
  }
  jar.add(coins);
  // milestone mark
  const mark = new THREE.Mesh(new THREE.TorusGeometry(JR + 0.004, 0.006, 6, 28), new THREE.MeshBasicMaterial({ color: 0xb3261e }));
  mark.rotation.x = Math.PI / 2; mark.position.y = JH - 0.03; jar.add(mark);
  // engraved wooden plaque standing beside the jar
  const plaqueTex = canvasTex(768, 400, (g, w, h) => {
    g.fillStyle = '#2b170c'; g.fillRect(0, 0, w, h);
    const rr = rng(61);
    for (let i = 0; i < 90; i++) { g.strokeStyle = rr() > 0.5 ? '#1a0c05' : '#4a2a16'; g.globalAlpha = 0.25; g.lineWidth = 1 + rr() * 3; const y = rr() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 8, w * 0.7, y - 8, w, y); g.stroke(); }
    g.globalAlpha = 1;
    g.strokeStyle = '#e8b84a'; g.lineWidth = 5; g.strokeRect(22, 22, w - 44, h - 44);
    g.lineWidth = 1.5; g.strokeRect(34, 34, w - 68, h - 68);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd98a'; g.font = '700 168px Fraunces, Georgia, serif';
    g.fillText(String(DONATION.totalSol), w / 2, h * 0.43);
    g.fillStyle = '#e8b84a'; g.font = '500 40px "IBM Plex Mono", monospace';
    try { g.letterSpacing = '12px'; } catch {}
    g.fillText('SOL DONATED', w / 2 + 6, h * 0.78);
  });
  const plaque = new THREE.Group();
  plaque.position.set(-0.42, 0, 0.1); plaque.rotation.y = 0.22;
  const board = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.21, 0.03, 2, 0.008), [0, 1, 2, 3, 4, 5].map((i) => i === 4
    ? new THREE.MeshStandardMaterial({ map: plaqueTex, emissiveMap: plaqueTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.6 })
    : new THREE.MeshStandardMaterial({ color: 0x2b170c, roughness: 0.7 })));
  board.position.set(0, 0.115, 0); board.rotation.x = -0.2;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: 0x1f1008, roughness: 0.7 }));
  foot.position.set(0, 0.01, -0.01);
  plaque.add(board, foot);
  jar.add(plaque);
  const jarLight = new THREE.PointLight(0xffc04a, 0.5, 1.6, 2); jarLight.position.set(0, 0.25, 0.3); jar.add(jarLight);

  // candles on the mantel
  const candleLights = [];
  for (const x of [-0.35, -0.15, 0.3]) {
    const hgt = 0.16 + R() * 0.14;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, hgt, 10), new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.6, emissive: 0xff9a3a, emissiveIntensity: 0.15 }));
    c.position.set(x, MANTEL_TOP + hgt / 2, 0.62);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.2, 0.5) }));
    fl.scale.y = 2; fl.position.set(x, MANTEL_TOP + hgt + 0.035, 0.62);
    fp.add(c, fl); candleLights.push(fl);
  }
  updaters.push((t) => candleLights.forEach((f, i) => { f.scale.y = 2 + Math.sin(t * 12 + i * 3) * 0.3; f.position.x += Math.sin(t * 9 + i) * 0.00008; }));

  /* ---- clock above the mantel ---- */
  const clock = new THREE.Group();
  clock.position.set(0, 2.5, -RD / 2 + 0.68);
  scene.add(clock);
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.3 });
  const faceTex = canvasTex(512, 512, (g) => {
    g.fillStyle = '#f3e8d2'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
    g.fillStyle = '#2a1a12'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 54px Fraunces, Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = (i / 12) * Math.PI * 2; g.fillText(s, 256 + Math.sin(a) * 196, 258 - Math.cos(a) * 196); });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillRect(256 + Math.sin(a) * 238 - 2, 256 - Math.cos(a) * 238 - 2, 4, 4); }
    g.font = 'italic 500 30px Fraunces, Georgia, serif'; g.fillStyle = '#a3181a'; g.fillText('until Christmas', 256, 350);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7, emissive: 0xffe2b0, emissiveIntensity: 0.02 }));
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 12, 48), brass);
  const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 40), beamMat); backPlate.rotation.x = Math.PI / 2; backPlate.position.z = -0.035;
  const hand = (len, w) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.012), new THREE.MeshStandardMaterial({ color: 0x1a0f0a })); m.geometry.translate(0, len / 2 - 0.03, 0); m.position.z = 0.02; return m; };
  const hH = hand(0.24, 0.03), mH = hand(0.34, 0.02), sH = hand(0.37, 0.008);
  sH.material = new THREE.MeshStandardMaterial({ color: 0xb3261e }); sH.position.z = 0.03;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), brass); pin.position.z = 0.035;
  clock.add(backPlate, face, bezel, hH, mH, sH, pin);
  updaters.push(() => {
    const n = new Date(), s = n.getSeconds() + n.getMilliseconds() / 1000, m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60;
    sH.rotation.z = -(Math.floor(s) / 60) * Math.PI * 2; mH.rotation.z = -(m / 60) * Math.PI * 2; hH.rotation.z = -(h / 12) * Math.PI * 2;
  });

  /* ---- tree + roadmap gifts ---- */
  const TH = 2.85;
  const tree = new THREE.Mesh(pineGeometry({ height: TH, radius: 1.05, layers: 6, seg: 14, snow: false, seed: 77 }), pineMaterial());
  tree.position.set(3.05, 0, -2.05); tree.castShadow = true;
  scene.add(tree);
  const tpts = [];
  for (let i = 0; i < 70; i++) { const k = i / 70, y = TH * (0.15 + k * 0.8), rad = 1.05 * (1 - y / TH) * 0.84 + 0.06, a = k * Math.PI * 2 * 6; tpts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad)); }
  const treeBulbs = bulbString(tpts, { size: 0.032, power: 2.2 });
  tree.add(treeBulbs.group);
  const baubleMats = [0xd4241b, 0xe8b84a, 0xf4f1e8].map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.2 }));
  for (let i = 0; i < 26; i++) { const k = R(), y = TH * (0.16 + k * 0.7), rad = 1.05 * (1 - y / TH) * 0.8 + 0.04, a = R() * 6.28; const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), baubleMats[i % 3]); b.position.set(Math.cos(a) * rad, y - 0.08, Math.sin(a) * rad); tree.add(b); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0x3a2a08, emissive: 0xffc94a, emissiveIntensity: 2 }));
  star.scale.set(1, 1.5, 0.45); star.position.y = TH + 0.1; tree.add(star);
  const treeLight = new THREE.PointLight(0xffb86a, 3, 5, 1.8); treeLight.position.set(2.5, 1.5, -1.3); scene.add(treeLight);

  const giftDefs = [
    { p: [1.75, -1.35], w: 0.5, h: 0.42, d: 0.5, color: 0xb3261e, ribbon: 0xf3d27a, ry: 0.3 },
    { p: [2.4, -0.95], w: 0.44, h: 0.32, d: 0.44, color: 0x1f6b46, ribbon: 0xf2ead8, ry: -0.4 },
    { p: [3.05, -0.8], w: 0.56, h: 0.5, d: 0.5, color: 0xe2b04a, ribbon: 0xb3261e, ry: 0.15 },
    { p: [3.65, -1.15], w: 0.4, h: 0.36, d: 0.4, color: 0x1d3f7a, ribbon: 0xe2b04a, ry: 0.7 },
    { p: [2.35, -1.75], w: 0.42, h: 0.58, d: 0.42, color: 0xf2ead8, ribbon: 0x1f6b46, ry: -0.1 },
  ];
  const gifts = giftDefs.map((gd) => {
    const g = makeGift(gd);
    g.position.set(gd.p[0], 0, gd.p[1]); g.rotation.y = gd.ry;
    shadow(g); g.userData.glow.castShadow = false;
    scene.add(g);
    return g;
  });

  /* ---- desk + ledger ---- */
  const desk = new THREE.Group();
  desk.position.set(-2.95, 0, -2.45);
  scene.add(desk);
  const deskMat = new THREE.MeshStandardMaterial({ map: woodTex('#4f2f1b', '#1a0c05', 46), roughness: 0.55 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.07, 0.8, 2, 0.02), deskMat); top.position.y = 0.82;
  desk.add(top);
  for (const [x, z] of [[-0.75, -0.32], [0.75, -0.32], [-0.75, 0.32], [0.75, 0.32]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), deskMat); leg.position.set(x, 0.4, z); desk.add(leg); }
  const ledger = new THREE.Group();
  ledger.position.set(0, 0.86, 0.02); ledger.rotation.y = 0.08;
  const pageTex = (seed, title) => canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = '#f1e6cc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a1612'; g.font = 'italic 600 24px Fraunces, Georgia, serif'; g.fillText(title, 18, 34);
    g.strokeStyle = 'rgba(60,40,30,.35)'; g.lineWidth = 1;
    const rr = rng(seed);
    for (let y = 58; y < h - 14; y += 20) {
      g.beginPath(); g.moveTo(14, y + 6); g.lineTo(w - 14, y + 6); g.stroke();
      g.fillStyle = 'rgba(30,20,60,.7)'; g.fillRect(18, y - 4, 40 + rr() * 90, 3); g.fillRect(w - 70, y - 4, 20 + rr() * 34, 3);
    }
    g.strokeStyle = 'rgba(160,30,20,.5)'; g.beginPath(); g.moveTo(w - 80, 48); g.lineTo(w - 80, h - 10); g.stroke();
  });
  const cover = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.03, 0.5, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x5a1612, roughness: 0.7 }));
  ledger.add(cover);
  [[-0.18, 'Receipts', 1], [0.18, 'Creator fees', 2]].forEach(([x, title, seed]) => {
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 0.46), [null, null, new THREE.MeshStandardMaterial({ map: pageTex(seed, title), roughness: 0.9 }), null, null, null].map((m) => m || new THREE.MeshStandardMaterial({ color: 0xe6dcc4 })));
    pg.position.set(x, 0.026, 0); pg.rotation.z = x < 0 ? 0.05 : -0.05;
    ledger.add(pg);
  });
  desk.add(ledger);
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x0c1020, roughness: 0.2, metalness: 0.4 })); ink.position.set(0.55, 0.9, -0.2);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.42, 4), new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.9 })); quill.scale.z = 0.2; quill.position.set(0.57, 1.1, -0.2); quill.rotation.z = -0.35;
  const dc = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0xf3e6c8, emissive: 0xff9a3a, emissiveIntensity: 0.2 })); dc.position.set(-0.62, 0.97, -0.18);
  const dfl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.2, 0.5) })); dfl.scale.y = 2; dfl.position.set(-0.62, 1.12, -0.18);
  const deskLight = new THREE.PointLight(0xffa85a, 1.6, 3.2, 1.9); deskLight.position.set(-0.5, 1.3, 0.1);
  desk.add(ink, quill, dc, dfl, deskLight);
  shadow(desk); dfl.castShadow = false;
  // shelf with books on the left wall
  const shelfG = new THREE.Group();
  shelfG.position.set(-RW / 2 + 0.36, 2.0, -0.6); shelfG.rotation.y = Math.PI / 2;
  scene.add(shelfG);
  shelfG.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.26), deskMat));
  let bx = -0.68;
  const bookCols = [0x7a1612, 0x1f4a36, 0x1d2f5a, 0xb8862e, 0x4a2a1a, 0xe6dcc4];
  while (bx < 0.5) { const bw = 0.05 + R() * 0.07, bh = 0.26 + R() * 0.14; const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.2), new THREE.MeshStandardMaterial({ color: bookCols[(R() * bookCols.length) | 0], roughness: 0.8 })); bk.position.set(bx + bw / 2, 0.025 + bh / 2, 0); bk.rotation.z = R() > 0.85 ? 0.15 : 0; shelfG.add(bk); bx += bw + 0.008; }

  /* ---- window on the left wall ---- */
  const win = new THREE.Group();
  win.position.set(-2.95, 2.0, -RD / 2 + 0.24);
  scene.add(win);
  const viewTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#061430'); gr.addColorStop(0.55, '#123a66'); gr.addColorStop(0.72, '#2a5d8f'); gr.addColorStop(0.73, '#b9cff0'); gr.addColorStop(1, '#7f9cd0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rr = rng(8);
    g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = rr(); g.fillRect(rr() * w, rr() * h * 0.5, 2, 2); }
    g.globalAlpha = 0.55; g.strokeStyle = '#3df2a0'; g.lineWidth = 26; g.filter = 'blur(16px)';
    g.beginPath(); g.moveTo(-20, 150); g.bezierCurveTo(140, 60, 300, 210, 540, 90); g.stroke(); g.filter = 'none'; g.globalAlpha = 1;
    g.fillStyle = '#081b2e';
    for (let i = 0; i < 9; i++) { const x = rr() * w, s = 50 + rr() * 90, y = h * 0.74; g.beginPath(); g.moveTo(x, y - s * 2.1); g.lineTo(x - s * 0.5, y); g.lineTo(x + s * 0.5, y); g.fill(); }
    // frost
    const fr = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
    fr.addColorStop(0, 'rgba(255,255,255,0)'); fr.addColorStop(1, 'rgba(235,245,255,.75)');
    g.fillStyle = fr; g.fillRect(0, 0, w, h);
  });
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: viewTex, color: new THREE.Color(0.9, 0.95, 1.1) }));
  view.position.z = -0.02;
  win.add(view);
  const fMat = beamMat;
  for (const [w, h, x, y] of [[1.5, 0.11, 0, 0.7], [1.5, 0.11, 0, -0.7], [0.11, 1.5, 0.7, 0], [0.11, 1.5, -0.7, 0], [0.045, 1.3, 0, 0], [1.3, 0.045, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), fMat); b.position.set(x, y, 0.04); win.add(b); }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 0.3), fMat); sill.position.set(0, -0.78, 0.14); win.add(sill);
  const winSnow = makeSnow(500, new THREE.Vector3(3, 3, 1.2));
  winSnow.material.uniforms.uScale.value = 0.22; winSnow.material.uniforms.uSpeed.value = 0.22; winSnow.material.uniforms.uBox.value.set(1.3, 1.3, 0.02); winSnow.position.z = 0.0;
  win.add(winSnow);
  updaters.push((t) => (winSnow.material.uniforms.uTime.value = t));
  const winLight = new THREE.PointLight(0x6f9cff, 5, 5, 1.8); winLight.position.set(-2.95, 2.0, -RD / 2 + 1.0); scene.add(winLight);

  /* ---- armchair + rug ---- */
  const rugTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6e1414'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e9d9b6'; g.lineWidth = 10; g.strokeRect(26, 26, w - 52, h - 52);
    g.lineWidth = 4; g.strokeRect(48, 48, w - 96, h - 96);
    g.fillStyle = '#1f4a36'; for (let i = 0; i < 12; i++) { const x = 80 + (i % 4) * 118, y = 120 + Math.floor(i / 4) * 136; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-30, -30, 60, 60); g.restore(); }
    g.fillStyle = '#e9d9b6'; for (let i = 0; i < 12; i++) { const x = 80 + (i % 4) * 118, y = 120 + Math.floor(i / 4) * 136; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.3), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -0.5); rug.receiveShadow = true; scene.add(rug);
  const chair = new THREE.Group();
  const velvet = new THREE.MeshStandardMaterial({ color: 0x21412f, roughness: 0.95 });
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.34, 0.85, 4, 0.12), velvet); seat.position.y = 0.42;
  const backC = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.0, 0.26, 4, 0.12), velvet); backC.position.set(0, 0.92, -0.36); backC.rotation.x = -0.12;
  chair.add(seat, backC);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.56, 0.85, 4, 0.1), velvet); arm.position.set(s * 0.5, 0.56, 0); chair.add(arm); }
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.06, 0.7, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 1 })); blanket.position.set(0.5, 0.86, 0.05); blanket.rotation.z = -0.05; chair.add(blanket);
  chair.position.set(-2.25, 0, -0.35); chair.rotation.y = 2.3;
  shadow(chair); scene.add(chair);

  const extra = decorateInterior({ scene, fp, win, stocking, sparks, RW, RD, RH, MANTEL_TOP });
  updaters.push(extra.update);

  // a soft fill so the dark corners still read
  scene.add(new THREE.HemisphereLight(0xffc89a, 0x2a140a, 0.3));
  const back2 = new THREE.PointLight(0xffb070, 2.2, 9, 1.6); back2.position.set(0.5, 2.6, 2.2); scene.add(back2);

  scene.updateMatrixWorld(true);
  const wp = (o, v = new THREE.Vector3()) => o.localToWorld(v);

  return {
    scene, sparks, gifts, stockingPivot, eggs: extra.eggs,
    bloom: { strength: 0.36, radius: 0.55, threshold: 0.88 },
    hotspots: [
      { id: 'stocking', label: 'The mission', objects: [stockingPivot], anchor: wp(stockingPivot, new THREE.Vector3(0.15, -0.5, 0.1)) },
      { id: 'meter', label: 'Donation jar', objects: [jar], anchor: wp(jar, new THREE.Vector3(0, 0.62, 0)) },
      { id: 'clock', label: 'Countdown', objects: [clock], anchor: wp(clock, new THREE.Vector3(0, 0.1, 0.1)) },
      { id: 'gifts', label: 'Roadmap gifts', objects: gifts, anchor: new THREE.Vector3(2.7, 0.9, -1.1) },
      { id: 'ledger', label: 'The ledger', objects: [desk], anchor: wp(ledger, new THREE.Vector3(0, 0.3, 0)) },
      { id: 'window', label: 'Fill the stocking', objects: [win], anchor: wp(win, new THREE.Vector3(0, 0, 0.2)) },
    ],
    update(t, dt) {
      garlandBulbs.update(t); treeBulbs.update(t);
      star.rotation.y = t * 0.8;
      for (const u of updaters) u(t, dt);
      sparks.update(dt);
    },
  };
}

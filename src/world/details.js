// Second pass: the small things that make the place feel lived in.
import * as THREE from 'three';
import { rng, canvasTex, woodTex, labelTex, shadow } from '../util.js';
import { makeGift, bulbString, RoundedBoxGeometry } from './props.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const Y = new THREE.Vector3(0, 1, 0);
/** cylinder stretched between two points */
function cyl(a, b, r, mat, r2 = r) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(Y, d.clone().normalize());
  return m;
}
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const softTex = () => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const ringsTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#c9a476'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,55,25,.55)';
  for (let r = 6; r < 62; r += 7) { g.lineWidth = 1 + (r % 3); g.beginPath(); g.arc(64 + (r % 5) - 2, 64, r, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(60,35,15,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(108, 30); g.stroke();
});

/* =====================================================================
   OUTDOORS
   ===================================================================== */
function buildReindeer() {
  const g = new THREE.Group();
  const fur = std(0x7a4e2c), light = std(0xd9c3a0), dark = std(0x2a1a10), antler = std(0xcbb38c, { roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), fur);
  body.scale.set(1.55, 0.95, 0.85); body.position.set(0, 1.05, 0);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), light); chest.position.set(0.48, 0.98, 0); chest.scale.set(0.9, 1.1, 0.85);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), light); rump.position.set(-0.66, 1.22, 0);
  g.add(body, chest, rump, cyl(v(0.5, 1.2, 0), v(0.84, 1.72, 0), 0.2, fur, 0.14));
  for (const [x, z] of [[0.42, 0.2], [0.42, -0.2], [-0.42, 0.2], [-0.42, -0.2]]) {
    g.add(cyl(v(x, 0.9, z), v(x + 0.03, 0.08, z), 0.065, fur, 0.04));
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 8), dark); hoof.position.set(x + 0.03, 0.045, z); g.add(hoof);
  }
  const head = new THREE.Group(); head.position.set(0.88, 1.8, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), fur); skull.scale.set(1.15, 0.9, 0.85);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), light); snout.scale.set(1.5, 0.85, 0.9); snout.position.set(0.24, -0.06, 0);
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x7a0d0d, emissive: 0xff2a1a, emissiveIntensity: 0.5, roughness: 0.3 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), noseMat); nose.position.set(0.42, -0.04, 0);
  head.add(skull, snout, nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), std(0x0a0806, { roughness: 0.2 })); eye.position.set(0.13, 0.06, s * 0.14);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), fur); ear.position.set(-0.08, 0.14, s * 0.2); ear.rotation.set(s * 1.0, 0, 0.3);
    head.add(eye, ear);
    const base = v(-0.03, 0.15, s * 0.09), tip = v(-0.2, 0.68, s * 0.34);
    head.add(cyl(base, tip, 0.028, antler, 0.014));
    const mid = base.clone().lerp(tip, 0.45), mid2 = base.clone().lerp(tip, 0.75);
    head.add(cyl(mid, mid.clone().add(v(0.2, 0.18, s * 0.06)), 0.02, antler, 0.01), cyl(mid2, mid2.clone().add(v(0.16, 0.16, s * 0.1)), 0.017, antler, 0.008), cyl(mid, mid.clone().add(v(-0.14, 0.1, s * 0.1)), 0.017, antler, 0.008));
  }
  g.add(head);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 20), std(0xa3181a)); collar.position.set(0.6, 1.36, 0); collar.rotation.set(0, Math.PI / 2, 0); collar.rotateX(-0.55);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xe8b84a, { metalness: 0.9, roughness: 0.25 })); bell.position.set(0.72, 1.17, 0);
  g.add(collar, bell);
  const noseLight = new THREE.PointLight(0xff3020, 0, 5, 2); noseLight.position.set(0.5, -0.04, 0); head.add(noseLight);
  g.userData = { head, noseMat, noseLight };
  return g;
}

export function decorateExterior({ scene, cabin, sleigh, tree, sparks, groundH }) {
  const ups = [], eggs = [];
  const R = rng(321);
  const snowMat = std(0xf1f6ff, { roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#5c3b22', '#24130a', 71), roughness: 0.9 });
  const rings = new THREE.MeshStandardMaterial({ map: ringsTex(), roughness: 0.9 });
  const W = 7, D = 5.5, LR = 0.2;

  /* ---- cabin dressing (cabin-local coordinates) ---- */
  const add = new THREE.Group();
  cabin.add(add);
  // log ends
  const endGeo = new THREE.CircleGeometry(LR * 0.98, 14);
  for (let i = 0; i < 8; i++) {
    const y = LR + i * LR * 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = new THREE.Mesh(endGeo, rings); a.position.set(sx * ((W + 0.9) / 2 + 0.002), y, sz * D / 2); a.rotation.y = sx * Math.PI / 2; add.add(a);
      const b = new THREE.Mesh(endGeo, rings); b.position.set(sx * W / 2, y + LR, sz * ((D + 0.9) / 2 + 0.002)); b.rotation.y = sz > 0 ? 0 : Math.PI; add.add(b);
    }
  }
  // fieldstone footing
  const stoneMats = [0x55565c, 0x6a6864, 0x47474e].map((c) => std(c, { roughness: 0.95 }));
  const footing = (x0, x1, z, alongX) => {
    let p = x0;
    while (p < x1) {
      const w = 0.3 + R() * 0.3;
      const s = new THREE.Mesh(new RoundedBoxGeometry(w, 0.26 + R() * 0.08, 0.3, 2, 0.08), stoneMats[(R() * 3) | 0]);
      if (alongX) s.position.set(p + w / 2, 0.1, z); else { s.position.set(z, 0.1, p + w / 2); s.rotation.y = Math.PI / 2; }
      add.add(s); p += w + 0.02;
    }
  };
  footing(-W / 2 - 0.3, -1.25, D / 2 + 0.22, true); footing(1.25, W / 2 + 0.3, D / 2 + 0.22, true);
  footing(-D / 2, D / 2, -W / 2 - 0.22, false); footing(-D / 2, D / 2, W / 2 + 0.22, false);
  // shutters
  const shutterMat = std(0x1d4a33, { roughness: 0.75 });
  for (const wx of [-2.25, 2.25]) for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(wx + s * 0.93, 1.65, D / 2 + 0.2);
    sh.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.3, 0.05), shutterMat));
    for (const y of [-0.42, 0.42]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.07), std(0x143524)); br.position.y = y; sh.add(br); }
    const heart = new THREE.Mesh(new THREE.CircleGeometry(0.05, 3), std(0x0c1f15)); heart.position.z = 0.03; heart.rotation.z = Math.PI / 2 * 3; sh.add(heart);
    add.add(sh);
  }
  // carved sign over the door
  const plaque = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.4, 0.07, 2, 0.02), wood); plaque.position.set(0, 2.93, D / 2 + 0.27); plaque.rotation.x = 0.12;
  const ptxt = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.34), new THREE.MeshBasicMaterial({ map: labelTex('$STOCKING', { font: '700 84px Fraunces, Georgia, serif', color: '#ffd98a' }), transparent: true }));
  ptxt.position.set(0, 2.93, D / 2 + 0.312); ptxt.rotation.x = 0.12;
  const psnow = new THREE.Mesh(new RoundedBoxGeometry(1.76, 0.12, 0.16, 2, 0.05), snowMat); psnow.position.set(0, 3.15, D / 2 + 0.25);
  add.add(plaque, ptxt, psnow);
  // bench under the left window
  const bench = new THREE.Group(); bench.position.set(-2.25, 0, D / 2 + 0.62);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.42), wood); seat.position.y = 0.48;
  const backr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 0.05), wood); backr.position.set(0, 0.86, -0.2);
  bench.add(seat, backr);
  for (const x of [-0.68, 0.68]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), wood); l.position.set(x, 0.47, -0.2); const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), wood); f.position.set(x, 0.24, 0.16); bench.add(l, f); }
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.1, 0.36, 3, 0.04), std(0xa3181a, { roughness: 1 })); blanket.position.set(-0.4, 0.56, 0);
  const bg = makeGift({ w: 0.3, h: 0.24, d: 0.3, color: 0x1d3f7a, ribbon: 0xf2ead8 }); bg.position.set(0.35, 0.515, 0); bg.rotation.y = 0.4;
  const bsnow = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.07, 0.1, 2, 0.03), snowMat); bsnow.position.set(0, 1.04, -0.2);
  bench.add(blanket, bg, bsnow);
  add.add(bench);
  // skis + poles by the door
  const skiMat = std(0xb3261e, { roughness: 0.4 });
  for (const [x, lean] of [[-1.05, 0.09], [-1.2, 0.12]]) { const ski = new THREE.Mesh(new RoundedBoxGeometry(0.09, 1.9, 0.02, 2, 0.01), skiMat); ski.position.set(x, 0.98, D / 2 + 0.42); ski.rotation.x = -lean * 1.6; ski.rotation.z = lean * 0.3; add.add(ski); }
  add.add(cyl(v(-1.38, 0.05, D / 2 + 0.5), v(-1.34, 1.4, D / 2 + 0.3), 0.012, std(0x222222)));
  // doormat
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.55), std(0x5a2a16, { roughness: 1 })); mat.position.set(0, 0.135, D / 2 + 0.8); add.add(mat);
  // firewood stack at the right-hand corner
  const stack = new THREE.Group(); stack.position.set(W / 2 + 0.85, 0, D / 2 - 0.35);
  const barkT = woodTex('#4a2e1a', '#1d0f07', 73); barkT.center.set(0.5, 0.5); barkT.rotation = Math.PI / 2;
  const bark = new THREE.MeshStandardMaterial({ map: barkT, roughness: 1 });
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - row; i++) {
    const r = 0.13 + R() * 0.03;
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.95, 9), [bark, rings, rings]);
    lg.rotation.x = Math.PI / 2; lg.position.set(-0.6 + i * 0.3 + row * 0.15, 0.14 + row * 0.26, (R() - 0.5) * 0.08);
    stack.add(lg);
  }
  const ssnow = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.16, 1.0, 3, 0.07), snowMat); ssnow.position.set(0, 1.08, 0); stack.add(ssnow);
  add.add(stack);
  // chopping block + axe
  const block = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.5, 12), [bark, rings, rings]); block.position.set(W / 2 + 1.1, 0.25, D / 2 + 1.3);
  const axe = new THREE.Group(); axe.position.set(W / 2 + 1.1, 0.5, D / 2 + 1.3); axe.rotation.z = 0.5;
  axe.add(cyl(v(0, 0, 0), v(0, 0.8, 0), 0.022, std(0x8a5a36)));
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.03), std(0x9aa4b0, { metalness: 0.9, roughness: 0.3 })); blade.position.set(0.06, 0.08, 0); axe.add(blade);
  add.add(block, axe);
  shadow(add);
  ptxt.castShadow = false;

  /* ---- sparkle on the snow ---- */
  {
    const n = 2600, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d + 4;
      pos.set([x, groundH(x, z) + 0.04, z], i * 3); seed[i] = R();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute float aSeed; uniform float uTime; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
          float tw = sin(uTime*(1.5+aSeed*3.) + aSeed*90. + (cameraPosition.x+cameraPosition.z)*3.);
          vA = pow(max(tw,0.), 14.) * smoothstep(45., 8., -mv.z);
          gl_PointSize = (2. + aSeed*3.5) * 14. / max(-mv.z, 1.); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.85,.93,1.) * smoothstep(.5,.0,d) * vA * 1.6, 1.); }`,
    });
    const pts = new THREE.Points(geo, m); pts.frustumCulled = false; scene.add(pts);
    ups.push((t) => (m.uniforms.uTime.value = t));
  }

  /* ---- footprints up the path ---- */
  {
    const geo = new THREE.CircleGeometry(0.11, 10); geo.rotateX(-Math.PI / 2); geo.scale(1, 1, 1.9);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x8fa3c9, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 44);
    const d = new THREE.Object3D();
    for (let i = 0; i < 44; i++) {
      const z = 19.5 - i * 0.48, x = (i % 2 ? 0.17 : -0.17) + Math.sin(z * 0.4) * 0.25;
      d.position.set(x, groundH(x, z) + 0.02, z); d.rotation.y = (i % 2 ? -0.12 : 0.12) + Math.cos(z * 0.4) * 0.1; d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    scene.add(im);
  }

  /* ---- split-rail fence framing the approach ---- */
  const fence = new THREE.Group();
  const run = (ax, az, bx, bz, n) => {
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, y = groundH(x, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 1.25, 7), wood); post.position.set(x, y + 0.5, z); post.rotation.z = (R() - 0.5) * 0.08;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), snowMat); cap.scale.y = 0.6; cap.position.set(x, y + 1.14, z);
      fence.add(post, cap);
      if (i < n) {
        const k2 = (i + 1) / n, x2 = ax + (bx - ax) * k2, z2 = az + (bz - az) * k2, y2 = groundH(x2, z2);
        for (const h of [0.45, 0.85]) { fence.add(cyl(v(x, y + h, z), v(x2, y2 + h + (R() - 0.5) * 0.06, z2), 0.04, wood)); }
        const rs = cyl(v(x, y + 0.91, z), v(x2, y2 + 0.91, z2), 0.045, snowMat); rs.scale.x = 1.1; fence.add(rs);
      }
    }
  };
  run(-8.5, 10.5, -2.6, 14.2, 4); run(2.6, 14.2, 9, 10.5, 4);
  shadow(fence); scene.add(fence);

  /* ---- boulders + berry bushes ---- */
  [[-5.6, 9.2, 0.5], [6.8, 8.6, 0.65], [-9.6, 6.4, 0.8], [8.6, 0.4, 0.55], [-4.6, 1.0, 0.4]].forEach(([x, z, s]) => {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), std(0x4b4d55, { flatShading: true })); rock.scale.set(1.2, 0.7, 1); rock.rotation.y = R() * 6;
    rock.position.set(x, groundH(x, z) + s * 0.2, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(s * 0.95, 10, 8, 0, 6.3, 0, 1.3), snowMat); cap.scale.set(1.2, 0.62, 1); cap.position.copy(rock.position).add(v(0, s * 0.18, 0));
    rock.castShadow = true; scene.add(rock, cap);
  });
  [[7.6, 6.2], [-6.4, 11.2], [3.6, 12.6]].forEach(([x, z]) => {
    const b = new THREE.Group(); b.position.set(x, groundH(x, z), z);
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 + R() * 0.15, 0), std(i % 3 === 0 ? 0xeef4ff : 0x18402b, { flatShading: true })); s.position.set((R() - 0.5) * 0.7, 0.25 + R() * 0.25, (R() - 0.5) * 0.7); b.add(s); }
    for (let i = 0; i < 9; i++) { const berry = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshStandardMaterial({ color: 0xd4241b, emissive: 0xd4241b, emissiveIntensity: 0.5 })); berry.position.set((R() - 0.5) * 0.9, 0.3 + R() * 0.35, (R() - 0.5) * 0.9); b.add(berry); }
    scene.add(b);
  });

  /* ---- presents under the big tree ---- */
  [[0.9, 1.5, 0.55, 0xa3181a, 0xf3d27a], [-0.6, 1.7, 0.42, 0xf2ead8, 0x1f6b46], [0.1, 2.0, 0.36, 0x1d3f7a, 0xe2b04a], [1.6, 0.7, 0.4, 0x1f6b46, 0xb3261e]].forEach(([x, z, s, c, r]) => {
    const gf = makeGift({ w: s, h: s * 0.8, d: s, color: c, ribbon: r }); gf.position.set(x, 0.1, z); gf.rotation.y = R() * 3;
    const sn = new THREE.Mesh(new RoundedBoxGeometry(s * 0.8, 0.06, s * 0.8, 2, 0.028), snowMat); sn.position.y = s * 0.8 + 0.1; gf.add(sn);
    shadow(gf); tree.add(gf);
  });

  /* ---- the reindeer ---- */
  const deer = buildReindeer();
  deer.position.set(3.5, 0, 0); deer.scale.setScalar(1.05);
  shadow(deer);
  const leather = std(0x3a2414);
  for (const s of [-1, 1]) sleigh.add(cyl(v(1.85, 0.75, s * 0.5), v(3.1, 1.1, s * 0.34), 0.014, leather));
  sleigh.add(deer);
  let glow = 0, glowT = 0;
  ups.push((t, dt) => {
    const { head, noseMat, noseLight } = deer.userData;
    head.rotation.z = Math.sin(t * 0.7) * 0.07 - 0.05; head.rotation.y = Math.sin(t * 0.31) * 0.25;
    glowT += (glow - glowT) * Math.min(1, dt * 4);
    noseMat.emissiveIntensity = 0.5 + glowT * (5 + Math.sin(t * 6) * 1.2); noseLight.intensity = glowT * 9;
  });
  eggs.push({ objects: [deer], stop: 'sleigh', onClick() { glow = glow ? 0 : 1; if (glow) sparks.burst(deer.userData.head.getWorldPosition(v(0, 0, 0)), 30, [0xff3a2a, 0xffd27a], 1.2, 1); return glow ? [659, 880, 1318] : [880, 659]; } });

  /* ---- Sal ---- */
  const sal = buildElf();
  const SX = -6.9, SZ = 4.7;
  sal.userData.baseY = groundH(SX, SZ) - 0.02;
  sal.position.set(SX, sal.userData.baseY, SZ); sal.rotation.y = 0.5; sal.scale.setScalar(1.25);
  scene.add(sal);
  const LINES = ['Psst… draw me a hill!', 'Five levels. I check every score.', 'Candy cane lines make me go WHEEE.', 'Catch the golden present. Worth five!', 'The reindeer likes a nose boop.'];
  let li = 0;
  ups.push((t, dt, look) => sal.userData.update(t, dt, look));
  eggs.push({ objects: [sal], stop: 'sleigh', onClick() { sal.userData.jump = 0.6; sparks.burst(sal.getWorldPosition(v(0, 0, 0)).add(v(0, 1.2, 0)), 24, [0x35d07f, 0xffd27a, 0xffffff], 1, 1.2); return { notes: [784, 1046, 1318], say: LINES[li++ % LINES.length], anchor: sal.getWorldPosition(v(0, 0, 0)).add(v(0, 1.75, 0)) }; } });

  return { eggs, sleighObjects: [sal], update: (t, dt, look) => ups.forEach((u) => u(t, dt, look)) };
}

/* =====================================================================
   INDOORS
   ===================================================================== */
export function decorateInterior({ scene, fp, win, stocking, sparks, RW, RD, RH, MANTEL_TOP }) {
  const ups = [], eggs = [];
  const R = rng(654);
  const brass = std(0xd9a441, { metalness: 0.9, roughness: 0.3 });
  const iron = std(0x101012, { metalness: 0.7, roughness: 0.5 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTex('#3f2615', '#150a04', 81), roughness: 0.7 });
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.2, 0.5) });
  const flames = [];
  const candle = (parent, x, y, z, h = 0.14, r = 0.022) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), std(0xf3e6c8, { emissive: 0xff9a3a, emissiveIntensity: 0.15 })); c.position.set(x, y + h / 2, z);
    const f = new THREE.Mesh(new THREE.SphereGeometry(r * 0.75, 8, 8), flameMat); f.scale.y = 2; f.position.set(x, y + h + r * 1.4, z);
    parent.add(c, f); flames.push(f);
  };
  ups.push((t) => flames.forEach((f, i) => (f.scale.y = 2 + Math.sin(t * 12 + i * 2.3) * 0.35)));

  /* ---- fireplace furniture (fp-local) ---- */
  for (const s of [-1, 1]) {
    fp.add(cyl(v(s * 0.52, 0.14, 0.95), v(s * 0.52, 0.56, 0.95), 0.022, brass));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), brass); knob.position.set(s * 0.52, 0.6, 0.95); fp.add(knob);
    const corbel = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.2, 0.34, 2, 0.03), darkWood); corbel.position.set(s * 1.42, 1.4, 0.72); fp.add(corbel);
  }
  const tools = new THREE.Group(); tools.position.set(1.95, 0, 0.75);
  const baseT = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 16), iron); baseT.position.y = 0.015;
  tools.add(baseT, cyl(v(0, 0, 0), v(0, 0.86, 0), 0.014, iron));
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.01, 6, 16), iron); hoop.rotation.x = Math.PI / 2; hoop.position.y = 0.8; tools.add(hoop);
  [[0.09, 0], [-0.05, 0.08], [-0.05, -0.08]].forEach(([x, z], i) => {
    tools.add(cyl(v(x, 0.82, z), v(x * 1.3, 0.12, z * 1.3), 0.009, iron));
    const tip = new THREE.Mesh(i === 0 ? new THREE.BoxGeometry(0.09, 0.11, 0.012) : i === 1 ? new THREE.ConeGeometry(0.02, 0.1, 6) : new THREE.CylinderGeometry(0.03, 0.045, 0.1, 8), i === 2 ? std(0x6b4a2b) : iron);
    tip.position.set(x * 1.3, 0.08, z * 1.3); tools.add(tip);
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), brass); grip.position.set(x, 0.84, z); tools.add(grip);
  });
  fp.add(tools);
  const basket = new THREE.Group(); basket.position.set(-2.1, 0, 0.7);
  const weave = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#7a5630'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16 + y / 8) % 2 ? '#5a3c1e' : '#96703f'; g.fillRect(x + (y % 16 ? 8 : 0), y, 14, 6); } }, { repeat: [3, 1] });
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.36, 18, 1, true), new THREE.MeshStandardMaterial({ map: weave, roughness: 1, side: THREE.DoubleSide })); bk.position.y = 0.18;
  const bkb = new THREE.Mesh(new THREE.CircleGeometry(0.28, 18), std(0x5a3c1e)); bkb.rotation.x = -Math.PI / 2; bkb.position.y = 0.01;
  basket.add(bk, bkb);
  const rings = new THREE.MeshStandardMaterial({ map: ringsTex(), roughness: 0.9 }), bark = std(0x3a2414, { roughness: 1 });
  for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.62, 8), [bark, rings, rings]); lg.position.set((R() - 0.5) * 0.3, 0.36, (R() - 0.5) * 0.3); lg.rotation.set((R() - 0.5) * 0.5, R() * 3, (R() - 0.5) * 0.5); basket.add(lg); }
  fp.add(basket);
  shadow(tools); shadow(basket);

  /* ---- mantel shelf company ---- */
  const nut = new THREE.Group(); nut.position.set(-0.72, MANTEL_TOP, 0.62);
  const red = std(0xa3181a, { roughness: 0.5 }), black = std(0x14141a, { roughness: 0.4 }), skin = std(0xf0c8a0);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8), std(0xf2ead8)); leg.position.set(s * 0.028, 0.085, 0); const boot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.06), black); boot.position.set(s * 0.028, 0.02, 0.008); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 8), red); arm.position.set(s * 0.066, 0.215, 0); nut.add(leg, boot, arm); }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.07), red); torso.position.y = 0.22;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.022, 0.074), black); belt.position.y = 0.165;
  const headN = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 12), skin); headN.position.y = 0.33;
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), std(0xffffff)); beard.position.set(0, 0.295, 0.04);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.1, 12), black); hat.position.y = 0.42;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 12), brass); band.position.y = 0.385;
  nut.add(torso, belt, headN, beard, hat, band);
  for (const y of [0.2, 0.24, 0.27]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), brass); b.position.set(0, y, 0.037); nut.add(b); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 5), black); e.position.set(s * 0.016, 0.34, 0.04); nut.add(e); }
  fp.add(nut);
  const globe = new THREE.Group(); globe.position.set(-1.45, MANTEL_TOP, 0.64);
  const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.06, 18), darkWood); gb.position.y = 0.03;
  const gs = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.22, roughness: 0.02, depthWrite: false })); gs.position.y = 0.15; gs.renderOrder = 3;
  const gt = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 7), std(0x1b5a35, { flatShading: true })); gt.position.y = 0.14;
  const gsn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, 6.3, 1.9, 1.3), std(0xffffff)); gsn.position.y = 0.15;
  const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 90 }, () => (R() - 0.5) * 0.13)), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.008 }));
  flakes.position.y = 0.16;
  globe.add(gb, gs, gt, gsn, flakes); fp.add(globe);
  ups.push((t) => (flakes.rotation.y = t * 0.6));
  const pot = new THREE.Group(); pot.position.set(1.52, MANTEL_TOP, 0.62);
  const potB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 12), std(0xa3552e)); potB.position.y = 0.04;
  const potT = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 8), std(0x1b5a35, { flatShading: true })); potT.position.y = 0.23;
  const potS = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), new THREE.MeshStandardMaterial({ color: 0x3a2a08, emissive: 0xffc94a, emissiveIntensity: 2 })); potS.position.y = 0.4;
  pot.add(potB, potT, potS); fp.add(pot);
  const coinMat = std(0xf0bd4f, { metalness: 0.95, roughness: 0.25, emissive: 0xffa41a, emissiveIntensity: 0.15 });
  [[1.3, 0.8, 0], [1.36, 0.84, 0.3], [1.25, 0.86, 1.2]].forEach(([x, z, r], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 12), coinMat); c.position.set(x, MANTEL_TOP + 0.005 + (i === 1 ? 0.008 : 0), z); c.rotation.y = r; fp.add(c); });
  // the name stitched on the cuff
  const stitch = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.115), new THREE.MeshBasicMaterial({ map: labelTex('$STOCKING', { w: 512, h: 128, font: '700 78px Fraunces, Georgia, serif', color: '#a3181a' }), transparent: true }));
  stitch.position.set(0, -0.06, 0.185); stocking.add(stitch);

  /* ---- wagon-wheel chandelier ---- */
  const chand = new THREE.Group(); chand.position.set(0, RH, -0.6);
  const wheel = new THREE.Group(); wheel.position.y = -0.72;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 32), darkWood); rim.rotation.x = Math.PI / 2; wheel.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    if (i < 3) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.035), darkWood); sp.rotation.y = a; wheel.add(sp); }
    candle(wheel, Math.cos(a + 0.26) * 0.55, 0.04, Math.sin(a + 0.26) * 0.55, 0.12, 0.02);
    chand.add(cyl(v(0, 0, 0), v(Math.cos(a) * 0.55, -0.72, Math.sin(a) * 0.55), 0.006, iron));
  }
  chand.add(wheel);
  const chl = new THREE.PointLight(0xffb870, 2.4, 7, 1.7); chl.position.y = -0.9; chand.add(chl);
  scene.add(chand);
  ups.push((t) => { chand.rotation.z = Math.sin(t * 0.6) * 0.012; chand.rotation.x = Math.cos(t * 0.47) * 0.01; chl.intensity = 2.4 * (0.9 + 0.1 * Math.sin(t * 9.7)); });

  /* ---- fairy lights along a beam ---- */
  const pts = [];
  for (let i = 0; i <= 40; i++) { const k = i / 40; pts.push(v(-RW / 2 + 0.3 + k * (RW - 0.6), RH - 0.3 - Math.sin(((k * 5) % 1) * Math.PI) * 0.16, -1.44)); }
  const beamBulbs = bulbString(pts, { size: 0.028, power: 1.8 });
  scene.add(beamBulbs.group); ups.push((t) => beamBulbs.update(t));

  /* ---- painting ---- */
  const painting = new THREE.Group(); painting.position.set(2.15, 2.2, -RD / 2 + 0.24);
  const art = canvasTex(384, 288, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0b1c3a'); sky.addColorStop(0.6, '#27507f'); sky.addColorStop(1, '#dfe9fb');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(300, 60, 22, 0, 7); g.fill();
    g.fillStyle = '#e8f0ff'; g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(190, 150, 384, 215); g.lineTo(384, 288); g.lineTo(0, 288); g.fill();
    g.fillStyle = '#0d2a1d'; for (const [x, s] of [[50, 70], [100, 50], [320, 80], [270, 46]]) { g.beginPath(); g.moveTo(x, 205 - s * 1.6); g.lineTo(x - s * 0.4, 205); g.lineTo(x + s * 0.4, 205); g.fill(); }
    g.fillStyle = '#4a2a16'; g.fillRect(160, 150, 80, 48); g.fillStyle = '#f1f6ff'; g.beginPath(); g.moveTo(150, 152); g.lineTo(200, 118); g.lineTo(250, 152); g.fill();
    g.fillStyle = '#ffc04a'; g.fillRect(172, 164, 16, 16); g.fillRect(212, 164, 16, 16);
  });
  painting.add(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.76, 0.05), brass));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.64), new THREE.MeshStandardMaterial({ map: art, roughness: 0.8 })); pic.position.z = 0.03; painting.add(pic);
  scene.add(painting);

  /* ---- curtains ---- */
  const curtainMat = std(0x7a1612, { roughness: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.75, 8), curtainMat); c.position.set(s * (0.86 + i * 0.085), -0.02, 0.14 + (i % 2) * 0.03); win.add(c);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 8), brass); rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.88, 0.16); win.add(rod);
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brass); fin.position.set(s * 1.25, 0.88, 0.16); win.add(fin); }

  /* ---- side table: cocoa + cookies for Santa ---- */
  const table = new THREE.Group(); table.position.set(-1.35, 0, 0.1);
  const tt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 24), darkWood); tt.position.y = 0.58;
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.03, 20), darkWood); tb.position.y = 0.015;
  table.add(tt, tb, cyl(v(0, 0, 0), v(0, 0.58, 0), 0.04, darkWood));
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 16), red); mug.position.set(-0.1, 0.655, 0.05);
  const cocoa = new THREE.Mesh(new THREE.CircleGeometry(0.048, 16), std(0x3a1c0c, { roughness: 0.3 })); cocoa.rotation.x = -Math.PI / 2; cocoa.position.set(-0.1, 0.706, 0.05);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 12, Math.PI), red); handle.position.set(-0.155, 0.655, 0.05); handle.rotation.z = Math.PI / 2;
  const mm = [[-0.11, 0.06], [-0.085, 0.035], [-0.1, 0.03]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 8), std(0xffffff)); m.position.set(x, 0.712, z); return m; });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.015, 20), std(0xf2ead8, { roughness: 0.3 })); plate.position.set(0.12, 0.608, -0.05);
  table.add(mug, cocoa, handle, ...mm, plate);
  [[0.1, -0.06, 0], [0.15, -0.03, 0.012], [0.12, -0.09, 0.022]].forEach(([x, z, y]) => { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12), std(0xc58a4a)); ck.position.set(x, 0.622 + y, z); ck.rotation.z = y * 6; table.add(ck); });
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ map: labelTex('for Santa', { w: 256, h: 160, font: 'italic 600 44px Fraunces, Georgia, serif', color: '#7a1612', bg: '#f4ead7' }) }));
  note.rotation.x = -Math.PI / 2; note.rotation.z = 0.3; note.position.set(0.02, 0.603, 0.18); table.add(note);
  const stex = softTex(); const steam = [];
  for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, transparent: true, depthWrite: false, opacity: 0 })); s.userData.o = i / 5; table.add(s); steam.push(s); }
  ups.push((t) => steam.forEach((s) => { const k = (t * 0.22 + s.userData.o) % 1; s.position.set(-0.1 + Math.sin(k * 7 + s.userData.o * 9) * 0.03, 0.72 + k * 0.38, 0.05); s.scale.setScalar(0.06 + k * 0.14); s.material.opacity = Math.sin(k * Math.PI) * 0.28; }));
  shadow(table); steam.forEach((s) => (s.castShadow = false));
  scene.add(table);

  /* ---- the cat ---- */
  const cat = new THREE.Group(); cat.position.set(0.95, 0.02, -1.05); cat.rotation.y = -0.6;
  const ginger = std(0xc9742a, { roughness: 1 }), cream = std(0xf3e2c6, { roughness: 1 });
  const cb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), ginger); cb.scale.set(1.35, 0.62, 1.05); cb.position.y = 0.12;
  const chd = new THREE.Group(); chd.position.set(0.2, 0.13, 0.13);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), ginger); ch.scale.set(1, 0.85, 0.95);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), cream); muzzle.position.set(0.06, -0.025, 0.04);
  chd.add(ch, muzzle);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), ginger); ear.position.set(-0.01, 0.085, s * 0.055); chd.add(ear); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.03), std(0x3a1c0c)); lid.position.set(0.088, 0.012, s * 0.04 + 0.02); lid.rotation.y = -0.4; chd.add(lid); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 8, 20, Math.PI * 1.05), ginger); tail.rotation.x = Math.PI / 2; tail.position.set(0.0, 0.05, 0.02); tail.rotation.z = 2.3;
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.125 - Math.abs(i - 1.5) * 0.012, 0.012, 5, 14, Math.PI), std(0x9a4f18, { roughness: 1 })); st.position.set(-0.16 + i * 0.09, 0.13, 0); st.rotation.y = Math.PI / 2; cat.add(st); }
  cat.add(cb, chd, tail); shadow(cat); scene.add(cat);
  let purr = 0;
  ups.push((t, dt) => { purr = Math.max(0, purr - dt); cb.scale.y = 0.62 + Math.sin(t * 1.6) * 0.022; chd.rotation.z = purr > 0 ? Math.sin(t * 5) * 0.12 + 0.2 : 0; tail.rotation.z = 2.3 + (purr > 0 ? Math.sin(t * 7) * 0.2 : Math.sin(t * 0.8) * 0.04); });
  eggs.push({ objects: [cat], onClick() { purr = 2.4; sparks.burst(cat.getWorldPosition(v(0, 0, 0)).add(v(0, 0.3, 0)), 16, [0xff8fb0, 0xffd27a], 0.5, 1.1); return [392, 494, 587]; } });

  /* ---- toy train circling the tree ---- */
  const TC = v(3.05, 0, -2.05), TR = 0.98;
  const track = new THREE.Group(); track.position.copy(TC);
  for (const r of [TR - 0.035, TR + 0.035]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 5, 72), iron); rail.rotation.x = Math.PI / 2; rail.position.y = 0.022; track.add(rail); }
  const tieG = new THREE.BoxGeometry(0.11, 0.012, 0.022), ties = new THREE.InstancedMesh(tieG, darkWood, 48), dm = new THREE.Object3D();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283; dm.position.set(Math.cos(a) * TR, 0.01, Math.sin(a) * TR); dm.rotation.y = -a; dm.updateMatrix(); ties.setMatrixAt(i, dm.matrix); }
  track.add(ties);
  const car = (kind, color) => {
    const c = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.1), black); base.position.y = 0.055; c.add(base);
    for (const x of [-0.06, 0.06]) for (const z of [-0.05, 0.05]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 10), std(0xa3181a)); wl.rotation.x = Math.PI / 2; wl.position.set(x, 0.045, z); c.add(wl); }
    if (kind === 'engine') {
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 12), std(0x1f6b46, { roughness: 0.4 })); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.035, 0.11, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.095), red); cab.position.set(-0.065, 0.125, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.11), black); roof.position.set(-0.065, 0.186, 0);
      const stackT = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.013, 0.06, 8), black); stackT.position.set(0.07, 0.175, 0);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), flameMat); lamp.position.set(0.105, 0.11, 0);
      c.add(boiler, cab, roof, stackT, lamp);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.09), std(color, { roughness: 0.5 })); box.position.y = 0.1; c.add(box);
      const load = makeGift({ w: 0.07, h: 0.06, d: 0.07, color: kind, ribbon: 0xf3d27a }); load.position.set(0, 0.125, 0); c.add(load);
    }
    return c;
  };
  const cars = [car('engine'), car(0xf2ead8, 0x1d3f7a), car(0xa3181a, 0xe2b04a), car(0x1d3f7a, 0xa3181a)];
  cars.forEach((c) => { shadow(c, true, false); track.add(c); });
  scene.add(track);
  ups.push((t) => cars.forEach((c, i) => { const a = -t * 0.55 + i * 0.245; c.position.set(Math.cos(a) * TR, 0, Math.sin(a) * TR); c.rotation.y = -a + Math.PI / 2 + Math.PI; }));

  /* ---- dust in the firelight ---- */
  {
    const n = 160, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(R() - 0.5) * 6, 0.3 + R() * 2.6, -2.6 + R() * 4.5], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex(), color: 0xffc98a, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(m);
    ups.push((t) => { m.position.y = Math.sin(t * 0.13) * 0.12; m.position.x = Math.sin(t * 0.07) * 0.2; m.rotation.y = Math.sin(t * 0.05) * 0.08; });
  }

  return { eggs, update: (t, dt) => ups.forEach((u) => u(t, dt)) };
}

/* =====================================================================
   SAL THE ELF
   ===================================================================== */
/** a tube that tapers along a curve: one closed skin, no seams */
function taperTube(curve, r0, r1, seg = 28, rad = 18) {
  const pos = [], idx = [], fr = curve.computeFrenetFrames(seg, false), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = r0 + (r1 - r0) * Math.pow(t, 0.8); curve.getPointAt(t, p);
    for (let j = 0; j <= rad; j++) { const a = (j / rad) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(p.x + fr.normals[i].x * c + fr.binormals[i].x * s, p.y + fr.normals[i].y * c + fr.binormals[i].y * s, p.z + fr.normals[i].z * c + fr.binormals[i].z * s); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

export function buildElf() {
  const g = new THREE.Group();
  const green = std(0x1f7a45, { roughness: 0.9, side: THREE.DoubleSide }), dgreen = std(0x14532f, { roughness: 0.9 }), red = std(0xa3181a, { roughness: 0.85 });
  const skin = std(0xf2c9a2, { roughness: 0.65, emissive: 0xc98a62, emissiveIntensity: 0.35 }), white = std(0xfaf6ee, { roughness: 1 });
  const gold = std(0xe8b84a, { metalness: 0.9, roughness: 0.25 }), black = std(0x16100c, { roughness: 0.5 }), hair = std(0xc9742a, { roughness: 1 });
  const stripe = canvasTex(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6efe2' : '#b3261e'; c.fillRect(0, i * 8, 64, 8); } });
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.9 });

  // legs + feet (each foot pivots at the ankle so it can tap)
  const feet = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.037, 0.3, 14), stripeMat); leg.position.set(s * 0.085, 0.24, 0);
    const foot = new THREE.Group(); foot.position.set(s * 0.085, 0.09, -0.02);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), dgreen); shoe.scale.set(0.95, 0.62, 1.7); shoe.position.set(0, -0.045, 0.07);
    const toe = new THREE.Mesh(taperTube(new THREE.CatmullRomCurve3([v(0, -0.045, 0.13), v(0, -0.035, 0.2), v(0, 0.01, 0.235), v(0, 0.05, 0.215), v(0, 0.055, 0.185)]), 0.04, 0.012, 14, 10), dgreen);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), gold); bell.position.set(0, 0.055, 0.172);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 8, 16), red); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.012, 0.02);
    foot.add(shoe, toe, bell, cuff); feet.push(foot);
    g.add(leg, foot);
  }

  // body
  const body = new THREE.Group(); body.position.y = 0.34; g.add(body);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), dgreen); hips.scale.set(1, 0.5, 0.9); hips.position.y = 0.03;
  const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.205, 0.36, 24), green); tunic.position.y = 0.17;
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.128, 20, 14), green); shoulders.scale.set(1.12, 0.55, 0.92); shoulders.position.y = 0.335;
  body.add(hips, tunic, shoulders);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; const z = new THREE.Mesh(new THREE.ConeGeometry(0.067, 0.11, 4), green); z.rotation.x = Math.PI; z.position.set(Math.cos(a) * 0.183, -0.03, Math.sin(a) * 0.183); z.rotation.y = -a; body.add(z); }
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.167, 0.18, 0.05, 24), black); belt.position.y = 0.13;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.065, 0.02), gold); buckle.position.set(0, 0.13, 0.174);
  const buckleIn = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.022), black); buckleIn.position.copy(buckle.position);
  body.add(belt, buckle, buckleIn);
  for (const y of [0.21, 0.27]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), gold); b.position.set(0, y, 0.166 - (y - 0.13) * 0.24); body.add(b); }
  // scarf: a soft ring with two tails
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.04, 12, 24), red); scarf.rotation.x = Math.PI / 2; scarf.scale.z = 0.9; scarf.position.y = 0.375;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), red); knot.position.set(0.055, 0.36, 0.115);
  const tails = [[0.05, 0.285, 0.128, 0.12], [0.1, 0.3, 0.112, -0.28]].map(([x, y, z, rz]) => { const t = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.15, 0.022, 2, 0.01), red); t.geometry.translate(0, -0.06, 0); t.position.set(x, y + 0.06, z); t.rotation.z = rz; return t; });
  body.add(scarf, knot, ...tails);

  // arms: shoulder ball -> upper sleeve -> elbow -> forearm -> mitten
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.118, 0.325, 0);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), green));
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.15, 12), green); upper.position.y = -0.075;
    const elbow = new THREE.Group(); elbow.position.y = -0.15;
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), green));
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.13, 12), green); fore.position.y = -0.065;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.02, 8, 16), white); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.13;
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), red); mitt.position.y = -0.178; mitt.scale.set(0.95, 1.15, 0.82);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), red); thumb.position.set(-s * 0.03, -0.165, 0.035);
    elbow.add(fore, cuff, mitt, thumb); sh.add(upper, elbow); body.add(sh);
    return { sh, elbow, s };
  };
  const armL = arm(-1), armR = arm(1);

  // head
  const head = new THREE.Group(); head.position.y = 0.87; g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), skin); skull.scale.set(1, 0.96, 0.95);
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.176, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hair); backHair.rotation.x = -0.75; backHair.scale.set(1, 0.97, 0.96);
  head.add(skull, backHair);
  const lids = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 12), skin); ear.scale.z = 0.45; ear.position.set(s * 0.19, 0.035, -0.01); ear.rotation.z = -s * 1.15;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 8), std(0xe6a98a, { emissive: 0xc98a62, emissiveIntensity: 0.3 })); inner.scale.z = 0.3; inner.position.set(s * 0.185, 0.03, 0.012); inner.rotation.z = -s * 1.15;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), std(0xf09a8f, { roughness: 1, emissive: 0xc0605a, emissiveIntensity: 0.3 })); cheek.scale.set(1, 0.75, 0.4); cheek.position.set(s * 0.098, -0.04, 0.13);
    const eye = new THREE.Group(); eye.position.set(s * 0.062, 0.03, 0.146);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), std(0xffffff, { roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.25 })); ball.scale.z = 0.55;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), std(0x3b6b2e, { roughness: 0.2 })); iris.scale.z = 0.5; iris.position.z = 0.012;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), black); pupil.scale.z = 0.5; pupil.position.z = 0.02;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.008, 0.01, 0.027);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0375, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin); lid.scale.z = 0.62; lids.push(lid);
    eye.add(ball, iris, pupil, glint, lid);
    const brow = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.013, 0.012, 2, 0.005), hair); brow.position.set(s * 0.064, 0.088, 0.148); brow.rotation.z = s * 0.22;
    head.add(ear, inner, cheek, eye, brow);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 12), std(0xeaa58a, { roughness: 0.6, emissive: 0xc0705a, emissiveIntensity: 0.3 })); nose.position.set(0, -0.015, 0.17);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0085, 8, 20, Math.PI * 0.75), std(0x7a2a1c)); smile.position.set(0, -0.04, 0.148); smile.rotation.z = Math.PI * 1.125; smile.rotation.x = -0.25;
  head.add(nose, smile);
  for (let i = 0; i < 6; i++) { const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), hair); tuft.position.set(-0.11 + i * 0.044, 0.108 - Math.abs(i - 2.5) * 0.012, 0.118); tuft.scale.set(1, 0.8, 0.7); head.add(tuft); }

  // hat: one continuous tapered tube, bent over to the side
  const hat = new THREE.Group(); hat.position.y = 0.095; head.add(hat);
  const spine = new THREE.CatmullRomCurve3([v(0, -0.01, 0), v(0, 0.13, 0), v(-0.035, 0.26, 0), v(-0.13, 0.36, 0.01), v(-0.235, 0.37, 0.02), v(-0.3, 0.3, 0.025)]);
  const cone = new THREE.Mesh(taperTube(spine, 0.162, 0.02), green);
  const fluff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.038, 12, 28), white); fluff.rotation.x = Math.PI / 2; fluff.position.y = 0.012;
  const redBand = new THREE.Mesh(new THREE.TorusGeometry(0.153, 0.018, 8, 28), red); redBand.rotation.x = Math.PI / 2; redBand.position.y = 0.062;
  const pom = new THREE.Group(); pom.position.set(-0.3, 0.3, 0.025);
  pom.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), white));
  const pbell = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), gold); pbell.position.set(0, -0.06, 0.01); pom.add(pbell);
  hat.add(cone, fluff, redBand, pom);

  shadow(g, true, false);
  const u = (g.userData = { jump: 0, w: 0, look: 0, tap: 0 });
  g.userData.update = (t, dt, look = 0) => {
    u.jump = Math.max(0, u.jump - dt);
    const jk = u.jump > 0 ? Math.sin((1 - u.jump / 0.6) * Math.PI) : 0;
    g.position.y = u.baseY + jk * 0.35;
    g.rotation.z = Math.sin(t * 0.8) * 0.025;                       // weight shifting foot to foot
    body.scale.set(1 + Math.sin(t * 1.9) * 0.012, 1 + Math.sin(t * 1.9 + 1.5) * 0.015, 1 + Math.sin(t * 1.9) * 0.012); // breathing
    body.rotation.z = Math.sin(t * 0.8 + 0.6) * 0.03;
    u.look += (look - u.look) * Math.min(1, dt * 3);
    head.rotation.y = u.look * 0.55 + Math.sin(t * 0.37) * 0.1;
    head.rotation.z = Math.sin(t * 0.9) * 0.06; head.rotation.x = Math.sin(t * 0.6) * 0.04 - jk * 0.2;
    hat.rotation.z = Math.sin(t * 1.8) * 0.035 - head.rotation.z * 0.5; pom.rotation.z = Math.sin(t * 2.6) * 0.4; pom.position.y = 0.3 - jk * 0.05;
    const waving = Math.sin(t * 0.55) > 0.35 || u.jump > 0 ? 1 : 0; u.w += (waving - u.w) * Math.min(1, dt * 5);
    armR.sh.rotation.z = 0.3 + u.w * 2.25; armR.sh.rotation.x = Math.sin(t * 1.3) * 0.08 * (1 - u.w);
    armR.elbow.rotation.z = u.w * (0.35 + Math.sin(t * 9) * 0.45);
    armL.sh.rotation.z = -0.3 - jk * 2.2 + Math.sin(t * 0.8) * 0.04; armL.sh.rotation.x = -Math.sin(t * 1.3) * 0.08; armL.elbow.rotation.z = -0.15 - jk * 0.4;
    const tapping = (t % 7) > 5.2 ? Math.max(0, Math.sin(t * 13)) : 0; feet[0].rotation.x = -tapping * 0.35;
    const blink = (t % 3.7) < 0.14 ? 1 : 0; u.b = (u.b || 0) + (blink - (u.b || 0)) * Math.min(1, dt * 30);
    lids.forEach((l) => (l.rotation.x = -0.95 + u.b * 1.55));
    tails.forEach((tl, i) => (tl.rotation.x = Math.sin(t * 1.7 + i) * 0.08 - jk * 0.5));
  };
  return g;
}

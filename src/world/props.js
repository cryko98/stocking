import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, setColor } from '../util.js';

export { RoundedBoxGeometry };

export function pineGeometry({ height = 5, radius = 1.6, layers = 5, seg = 9, snow = true, seed = 1 } = {}) {
  const r = rng(seed);
  const parts = [];
  const trunkH = height * 0.16;
  const trunk = new THREE.CylinderGeometry(radius * 0.09, radius * 0.13, trunkH, 6);
  trunk.translate(0, trunkH / 2, 0);
  parts.push(setColor(trunk, '#3b2416'));
  const span = height - trunkH * 0.7;
  const lh = (span / layers) * 1.9;
  const g1 = new THREE.Color('#1b4a31'), g2 = new THREE.Color('#0d2a1d');
  for (let i = 0; i < layers; i++) {
    const k = layers === 1 ? 0 : i / (layers - 1);
    const lr = radius * (1 - k * 0.72);
    const y0 = trunkH * 0.7 + k * (span - lh);
    const cone = new THREE.ConeGeometry(lr, lh, seg + 3, 1);
    { const p = cone.attributes.position, ph = r() * 6.28; for (let j = 0; j < p.count; j++) { if (p.getY(j) > -lh / 2 + 0.001) continue; const x = p.getX(j), z = p.getZ(j); if (Math.abs(x) + Math.abs(z) < 0.001) continue; const a = Math.atan2(z, x), f = 1 + 0.14 * Math.sin(a * 5 + ph) + 0.08 * Math.sin(a * 9 + ph * 2); p.setXYZ(j, x * f, p.getY(j) - lh * 0.07 * (0.5 + 0.5 * Math.sin(a * 7 + ph)), z * f); } cone.computeVertexNormals(); }
    cone.rotateY(r() * Math.PI);
    cone.translate(0, y0 + lh / 2, 0);
    parts.push(setColor(cone, g1.clone().lerp(g2, r())));
    if (snow) {
      const sh = lh * 0.5, sr = lr * 0.78;
      const cap = new THREE.ConeGeometry(sr, sh, seg, 1);
      cap.rotateY(r() * Math.PI);
      cap.translate((r() - 0.5) * 0.06 * lr, y0 + lh - sh / 2 + 0.03, (r() - 0.5) * 0.06 * lr);
      parts.push(setColor(cap, '#eef4ff'));
    }
  }
  const geo = mergeGeometries(parts);
  geo.userData.height = height;
  return geo;
}

export const pineMaterial = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

/** A string of fairy lights. Returns { group, update(t) }. */
export function bulbString(points, { size = 0.06, palette = [0xff3b30, 0xffc24a, 0x35d07f, 0x4aa8ff, 0xfff1d0], power = 3 } = {}) {
  const group = new THREE.Group();
  const mats = palette.map((c) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: power }));
  const geo = new THREE.SphereGeometry(size, 8, 6);
  points.forEach((p, i) => {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.position.copy(p);
    group.add(m);
  });
  return {
    group,
    mats,
    power,
    update(t) {
      mats.forEach((m, i) => {
        m.emissiveIntensity = this.power * (0.55 + 0.45 * Math.sin(t * (1.3 + i * 0.37) + i * 1.9));
      });
    },
  };
}

export function makeGift({ w = 0.5, h = 0.4, d = 0.5, color = 0xb3261e, ribbon = 0xf3d27a } = {}) {
  const g = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const rib = new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.35, metalness: 0.35 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.02), paper);
  box.position.y = h / 2;
  g.add(box);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.015, h * 1.0, 0.07), rib);
  r1.position.y = h / 2;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, h * 1.0, d * 1.015), rib);
  r2.position.y = h / 2;
  g.add(r1, r2);

  const lid = new THREE.Group();
  lid.position.set(0, h, -d / 2);
  const top = new THREE.Mesh(new RoundedBoxGeometry(w * 1.08, 0.1, d * 1.08, 2, 0.02), paper);
  top.position.set(0, 0.04, d / 2);
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, 0.104, 0.07), rib);
  l1.position.copy(top.position);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.104, d * 1.1), rib);
  l2.position.copy(top.position);
  lid.add(top, l1, l2);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14), rib);
    loop.position.set(s * 0.07, 0.14, d / 2);
    loop.rotation.set(0, Math.PI / 2, s * 0.5);
    lid.add(loop);
  }
  g.add(lid);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(Math.min(w, d) * 0.28, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0 })
  );
  glow.position.y = h * 0.8;
  g.add(glow);
  g.userData = { lid, glow, h };
  return g;
}

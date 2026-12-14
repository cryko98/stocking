import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import './style.css';
import { tween, updateTweens, ease } from './util.js';
import { buildExterior } from './world/exterior.js';
import { buildInterior } from './world/interior.js';
import { PANELS } from './panels.js';
import { audio } from './audio.js';
import { sleighGame } from './game.js';

const $ = (s) => document.querySelector(s);
const V = (a) => new THREE.Vector3(...a);

/* ---------------- stops ---------------- */
const STOPS = {
  intro: { scene: 'ext', pos: [1.5, 6.2, 33], look: [0, 4.2, -4], fov: 38 },
  outside: { scene: 'ext', title: 'The clearing', pos: [0.6, 2.7, 17], look: [0, 2.6, -3], fov: 50, overview: true },
  signpost: { scene: 'ext', title: 'How it works', pos: [-1.5, 2.4, 11.3], look: [-3.6, 2.3, 6.5], fov: 42 },
  tree: { scene: 'ext', title: 'Deck the tree', pos: [2.6, 2.6, 12.2], look: [5.6, 3.4, 3.5], fov: 48 },
  sleigh: { scene: 'ext', title: 'Sal’s Sleigh Ride', pos: [-4.3, 2.0, 9.2], look: [-7.7, 1.0, 2.6], fov: 48 },
  door: { scene: 'ext', pos: [0, 1.75, 3.6], look: [0, 1.5, -1.25], fov: 50 },
  hearth: { scene: 'int', title: 'By the fire', pos: [0.15, 1.7, 2.75], look: [0.1, 1.4, -3], fov: 60, overview: true },
  stocking: { scene: 'int', title: 'The mission', pos: [-0.5, 1.2, 0.55], look: [-0.85, 1.0, -2.1], fov: 40 },
  meter: { scene: 'int', title: 'Donation jar', pos: [0.75, 2.0, -0.85], look: [0.88, 1.88, -2.4], fov: 38 },
  gifts: { scene: 'int', title: 'Roadmap gifts', pos: [1.5, 1.45, 1.1], look: [2.75, 0.45, -1.25], fov: 48 },
  clock: { scene: 'int', title: 'Countdown', pos: [0, 2.35, 0.2], look: [0, 2.5, -2.5], fov: 34 },
  ledger: { scene: 'int', title: 'The ledger', pos: [-2.35, 1.7, -0.9], look: [-2.95, 0.95, -2.4], fov: 42 },
  window: { scene: 'int', title: 'Fill the stocking', pos: [-2.6, 1.95, -0.75], look: [-2.95, 2.0, -3], fov: 46 },
};
const ORDER = ['outside', 'signpost', 'tree', 'sleigh', 'hearth', 'stocking', 'meter', 'gifts', 'clock', 'ledger', 'window'];
const NO_BACKDROP_EXIT = new Set(['tree', 'gifts']);

/* ---------------- renderer ---------------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);

let ext, int, composer, renderPass, bloom;
let active = 'ext', current = 'intro', busy = false, started = false;
const world = () => (active === 'ext' ? ext : int);

/* ---------------- camera rig ---------------- */
const rig = {
  pos: V(STOPS.intro.pos), look: V(STOPS.intro.look), fov: STOPS.intro.fov,
  set(s) { this.pos.set(...s.pos); this.look.set(...s.look); this.fov = s.fov; },
  to(s, dur = 1.7, e = ease.inOut) {
    const p0 = this.pos.clone(), l0 = this.look.clone(), f0 = this.fov, p1 = V(s.pos), l1 = V(s.look);
    return tween(dur, (k) => { this.pos.lerpVectors(p0, p1, k); this.look.lerpVectors(l0, l1, k); this.fov = f0 + (s.fov - f0) * k; }, e);
  },
};
const pointer = new THREE.Vector2(), pSmooth = new THREE.Vector2(), ndc = new THREE.Vector2(-2, -2);
const view = { x: 0, y: 0, tx: 0, ty: 0 };
// drag to look around: the camera turns in place, limits keep you inside the scene
const orbit = { yaw: 0, pitch: 0, ty: 0, tp: 0, drag: null };
const tmp = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

function applyCamera(t) {
  pSmooth.lerp(pointer, 0.06);
  tmp.subVectors(rig.look, rig.pos);
  const dist = tmp.length();
  right.crossVectors(tmp, up).normalize();
  const amt = Math.min(0.9, dist * 0.03);
  camera.position.copy(rig.pos)
    .addScaledVector(right, pSmooth.x * amt)
    .addScaledVector(up, pSmooth.y * amt * 0.5 + Math.sin(t * 0.7) * 0.012 * dist * 0.2);
  camera.lookAt(rig.look);
  orbit.yaw += (orbit.ty - orbit.yaw) * 0.14; orbit.pitch += (orbit.tp - orbit.pitch) * 0.14;
  camera.rotateOnWorldAxis(up, orbit.yaw); camera.rotateX(orbit.pitch);
  const aspect = innerWidth / innerHeight;
  const fov = Math.min(88, rig.fov * (aspect < 1 ? 1 + (1 - aspect) * 0.95 : 1));
  view.x += (view.tx - view.x) * 0.07; view.y += (view.ty - view.y) * 0.07;
  if (Math.abs(camera.fov - fov) > 0.01 || true) {
    camera.fov = fov; camera.aspect = aspect;
    camera.setViewOffset(innerWidth, innerHeight, view.x, view.y, innerWidth, innerHeight);
  }
}

/* ---------------- UI: panel ---------------- */
const panel = $('#panel'), panelBody = $('#panel-body');
let unmount = null;
const ctx = {
  tree: null, giftState: [false, false, false, false, false],
  chime: () => audio.chime(),
  playSleigh() { sleighGame.open(() => {}); },
  saveTree() { localStorage.setItem('stk-tree', JSON.stringify({ list: ext.tree.list, lit: ext.tree.lit })); },
  tugStocking() {
    const p = int.stockingPivot; audio.chime([1046.5, 1318.5, 1568, 2093]);
    int.sparks.burst(p.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.1, -0.2, 0.2)), 60, [0xffd27a, 0xffffff, 0xff5a4a], 1.3, 1.1);
    tween(1.4, (k) => { p.userData.kick = Math.sin(k * Math.PI * 5) * 0.22 * (1 - k); }, ease.linear);
  },
  openGift(i) {
    const g = int.gifts[i];
    if (!ctx.giftState[i]) {
      ctx.giftState[i] = true; saveGifts();
      audio.chime([784 + i * 60, 1174.7 + i * 60, 1568 + i * 60]);
      animateGift(g, true);
      int.sparks.burst(g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, g.userData.h + 0.1, 0)), 46, [0xffd27a, 0xffffff, 0xffa84a], 1.2, 1.8);
    }
    ctx.onGiftChange?.(i);
  },
  rewrapGifts() { ctx.giftState.forEach((o, i) => { if (o) animateGift(int.gifts[i], false); ctx.giftState[i] = false; }); saveGifts(); },
};
const saveGifts = () => localStorage.setItem('stk-gifts', JSON.stringify(ctx.giftState));
function animateGift(g, open, instant) {
  const { lid, glow } = g.userData, a0 = lid.rotation.x, a1 = open ? -2.0 : 0, o0 = glow.material.opacity, o1 = open ? 0.9 : 0;
  const f = (k) => { lid.rotation.x = a0 + (a1 - a0) * k; glow.material.opacity = o0 + (o1 - o0) * k; };
  if (instant) f(1); else tween(0.7, f, open ? ease.back : ease.inOut);
}

function openPanel(id) {
  const def = PANELS[id]?.(ctx);
  if (!def) return closePanel();
  panelBody.innerHTML = `<span class="kicker">${def.kicker}</span><h2>${def.title}</h2>${def.html}`;
  unmount = def.mount?.(panelBody) || null;
  panelBody.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Select & copy'; }
    setTimeout(() => (b.textContent = 'Copy'), 1600);
  }));
  panel.scrollTop = 0;
  panel.classList.add('is-open');
  panel.setAttribute('aria-hidden', 'false');
  layoutView(true);
}
function closePanel() {
  if (typeof unmount === 'function') unmount();
  unmount = null;
  ctx.onTreeChange = ctx.onGiftChange = ctx.onStockingClick = null;
  panel.classList.remove('is-open');
  panel.setAttribute('aria-hidden', 'true');
  layoutView(false);
}
function layoutView(open) {
  const wide = innerWidth > 900;
  if (!started) { view.tx = wide ? -innerWidth * 0.17 : 0; view.ty = wide ? 0 : innerHeight * 0.16; return; }
  view.tx = open && wide ? Math.min(230, innerWidth * 0.16) : 0;
  view.ty = open && !wide ? innerHeight * 0.2 : 0;
}

/* ---------------- UI: pins + dock ---------------- */
const pinsEl = $('#pins');
const pins = new Map();
function buildPins() {
  for (const [key, w] of [['ext', ext], ['int', int]]) {
    for (const h of w.hotspots) {
      const b = document.createElement('button');
      b.className = 'pin';
      b.innerHTML = `<i></i><span>${h.label}</span>`;
      b.onclick = () => go(h.id === 'door' ? 'hearth' : h.id);
      b.onmouseenter = () => (hover = h); b.onmouseleave = () => (hover = null);
      pinsEl.append(b);
      pins.set(h, { el: b, scene: key });
    }
  }
}
function updatePins() {
  const show = started && !busy && STOPS[current]?.overview;
  for (const [h, p] of pins) {
    const vis = show && p.scene === active;
    if (vis) {
      tmp.copy(h.anchor).project(camera);
      const ok = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
      p.el.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px, ${((1 - tmp.y) / 2) * innerHeight}px)`;
      p.el.classList.toggle('is-on', ok);
      p.el.classList.toggle('is-hot', hover === h);
    } else p.el.classList.remove('is-on');
  }
}

const dock = $('#dock'), ticks = $('#ticks'), dockTitle = $('#dock-title'), dockNum = $('#dock-num'), sceneBtn = $('#scene-btn');
function buildDock() {
  ticks.innerHTML = ORDER.map((id, i) => `<button data-id="${id}" class="${STOPS[id].scene}" aria-label="${STOPS[id].title}"><b>${STOPS[id].title}</b></button>${i === 3 ? '<s></s>' : ''}`).join('');
  ticks.querySelectorAll('button').forEach((b) => (b.onclick = () => go(b.dataset.id)));
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  sceneBtn.onclick = () => go(active === 'ext' ? 'hearth' : 'outside');
}
function updateDock() {
  const i = ORDER.indexOf(current);
  ticks.querySelectorAll('button').forEach((b) => b.classList.toggle('is-current', b.dataset.id === current));
  dockNum.textContent = `${String(i + 1).padStart(2, '0')} / ${ORDER.length}`;
  dockTitle.textContent = STOPS[current].title || '';
  sceneBtn.innerHTML = STOPS[current].scene === 'ext' ? 'Step inside <i>→</i>' : '<i>←</i> Step outside';
  $('#back').hidden = !!STOPS[current].overview;
  document.body.dataset.scene = STOPS[current].scene;
}
function step(d) {
  const i = ORDER.indexOf(current);
  go(ORDER[(i + d + ORDER.length) % ORDER.length]);
}

/* ---------------- navigation ---------------- */
const veil = $('#veil');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function setScene(key) {
  active = key;
  const w = world();
  renderPass.scene = w.scene;
  Object.assign(bloom, w.bloom);
  audio.setScene(key);
}
async function enterCabin() {
  await rig.to(STOPS.door, 1.3);
  const d = ext.doorPivot;
  tween(1.0, (k) => (d.rotation.y = 1.75 * k), ease.out);
  await wait(250);
  veil.className = 'warm is-on';
  await rig.to({ pos: [0, 1.6, -0.9], look: [0, 1.5, -6], fov: 62 }, 1.15, ease.in);
  setScene('int');
  rig.set({ pos: [0.1, 1.65, 3.05], look: [0.1, 1.5, -3], fov: 66 });
  d.rotation.y = 0;
  veil.className = 'warm';
}
async function leaveCabin() {
  veil.className = 'cold is-on';
  await wait(520);
  setScene('ext');
  rig.set({ pos: [0, 1.8, 2.2], look: [0, 1.7, -1.25], fov: 58 });
  ext.doorPivot.rotation.y = 1.75;
  tween(1.2, (k) => (ext.doorPivot.rotation.y = 1.75 * (1 - k)), ease.inOut);
  veil.className = 'cold';
}
async function go(id) {
  if (busy || !started || id === current) return;
  const s = STOPS[id];
  busy = true;
  closePanel(); bubble.classList.remove('is-on'); orbit.ty = orbit.tp = 0;
  document.body.classList.add('is-moving');
  $('#hint').classList.add('is-gone');
  if (s.scene !== active) await (s.scene === 'int' ? enterCabin() : leaveCabin());
  current = id;
  updateDock();
  history.replaceState(null, '', '#' + id);
  const flight = rig.to(s, s.overview ? 1.9 : 1.6);
  if (!s.overview) setTimeout(() => current === id && openPanel(id), 520);
  await flight;
  document.body.classList.remove('is-moving');
  busy = false;
}

/* ---------------- picking ---------------- */
const ray = new THREE.Raycaster();
let hover = null, hoverHit = null;
function pickEgg() {
  let best = null;
  for (const e of world().eggs || []) {
    if (e.stop && e.stop !== current) continue;
    const hits = ray.intersectObjects(e.objects, true);
    if (hits.length && (!best || hits[0].distance < best.dist)) best = { egg: e, dist: hits[0].distance };
  }
  return best;
}
const bubble = $('#bubble'); let bubbleAt = null, bubbleTimer = 0;
function say(text, anchor) { bubble.textContent = text; bubbleAt = anchor; bubble.classList.add('is-on'); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => bubble.classList.remove('is-on'), 3400); }
function pick() {
  ray.setFromCamera(ndc, camera);
  let best = null;
  for (const h of world().hotspots) {
    const hits = ray.intersectObjects(h.objects, true);
    if (hits.length && (!best || hits[0].distance < best.hit.distance)) best = { h, hit: hits[0] };
  }
  return best;
}
let downAt = null;
canvas.addEventListener('pointerdown', (e) => {
  downAt = [e.clientX, e.clientY];
  if (!started || busy) return;
  orbit.drag = { x: e.clientX, y: e.clientY, yaw: orbit.ty, pitch: orbit.tp };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
});
canvas.addEventListener('pointermove', (e) => {
  const d = orbit.drag; if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (Math.hypot(dx, dy) < 6 && !d.on) return;
  d.on = true; document.body.classList.add('is-dragging'); $('#hint').classList.add('is-gone');
  const k = 1.7 / Math.max(innerWidth, 520);
  const maxYaw = !STOPS[current].overview ? 0.6 : active === 'int' ? 0.85 : 1.15;
  orbit.ty = THREE.MathUtils.clamp(d.yaw + dx * k, -maxYaw, maxYaw);
  orbit.tp = THREE.MathUtils.clamp(d.pitch + dy * k, -0.22, 0.3);
});
const endDrag = () => { orbit.drag = null; document.body.classList.remove('is-dragging'); };
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8 || busy || !started) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  // the view offset shifts the picture, so shift the pick ray with it
  ndc.x += (view.x / innerWidth) * 2; ndc.y -= (view.y / innerHeight) * 2;
  const p = pick(), eg = pickEgg();
  if (eg && (!p || eg.dist <= p.hit.distance + 0.02)) {
    const r = eg.egg.onClick();
    audio.chime(Array.isArray(r) ? r : r?.notes);
    if (r?.say) say(r.say, r.anchor);
    return;
  }
  if (!p) { if (!STOPS[current].overview && !NO_BACKDROP_EXIT.has(current)) go(active === 'ext' ? 'outside' : 'hearth'); return; }
  const id = p.h.id === 'door' ? 'hearth' : p.h.id;
  if (id !== current) return go(id);
  if (id === 'tree') { if (ext.tree.add(p.hit.point)) { audio.chime([1568 + Math.random() * 500]); ctx.saveTree(); ctx.onTreeChange?.(); } }
  else if (id === 'gifts') { let o = p.hit.object; while (o && !int.gifts.includes(o)) o = o.parent; if (o) ctx.openGift(int.gifts.indexOf(o)); }
  else if (id === 'stocking') ctx.onStockingClick?.();
});
addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
  if (orbit.drag?.on) { pointer.set(0, 0); ndc.set(-2, -2); return; }
  if (e.target === canvas) ndc.set(pointer.x + (view.x / innerWidth) * 2, pointer.y - (view.y / innerHeight) * 2); else ndc.set(-2, -2);
});

let wheelLock = 0;
addEventListener('wheel', (e) => {
  if (e.target.closest?.('#panel') || !started || sleighGame.isOpen) return;
  const now = performance.now();
  if (now < wheelLock || Math.abs(e.deltaY) < 12) return;
  wheelLock = now + 1500;
  step(e.deltaY > 0 ? 1 : -1);
}, { passive: true });
addEventListener('keydown', (e) => {
  if (!started || sleighGame.isOpen) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
  else if (e.key === 'Escape' && !STOPS[current].overview) go(active === 'ext' ? 'outside' : 'hearth');
});
/* ---------------- boot ---------------- */
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  const s = (innerHeight / 900) * renderer.getPixelRatio();
  ext?.scene.traverse((o) => { if (o.isPoints && o.material.uniforms?.uScale) o.material.uniforms.uScale.value = s; });
  layoutView(panel.classList.contains('is-open'));
}
addEventListener('resize', resize);

async function boot() {
  await Promise.race([
    Promise.all(['600 64px Fraunces', 'italic 600 64px Fraunces', '700 64px "IBM Plex Mono"'].map((f) => document.fonts.load(f))),
    wait(2500),
  ]).catch(() => {});
  ext = buildExterior();
  int = buildInterior();
  ctx.tree = ext.tree;

  try {
    const saved = JSON.parse(localStorage.getItem('stk-tree') || 'null');
    if (saved) { ext.tree.restore(saved.list || []); if (saved.lit) ext.tree.setLit(true); }
    const g = JSON.parse(localStorage.getItem('stk-gifts') || 'null');
    if (Array.isArray(g)) g.forEach((o, i) => { if (o) { ctx.giftState[i] = true; animateGift(int.gifts[i], true, true); } });
  } catch { /* fresh start */ }

  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(ext.scene, camera);
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.7, 0.8);
  composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());
  setScene('ext');
  resize();
  buildPins(); buildDock();

  // compile both worlds up front so the door transition never hitches
  renderer.compile(int.scene, camera);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (sleighGame.isOpen) return;
    updateTweens(dt);
    applyCamera(t);
    world().update(t, dt, camera, pSmooth.x);
    // hover feedback
    if (started && !busy && ndc.x > -1.5) {
      const p = pick();
      hoverHit = p?.h || null;
      canvas.style.cursor = hoverHit || pickEgg() ? 'pointer' : '';
      if (STOPS[current].overview) hover = hoverHit || (document.querySelector('.pin:hover') ? hover : null);
    }
    updatePins();
    if (bubbleAt && bubble.classList.contains('is-on')) { tmp.copy(bubbleAt).project(camera); bubble.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px, ${((1 - tmp.y) / 2) * innerHeight}px) translate(-50%, -100%)`; }
    composer.render(dt);
  });

  // deep links: /#gifts drops you straight at that stop
  const deep = location.hash.slice(1);
  if (ORDER.includes(deep)) {
    const s = STOPS[deep];
    started = true; current = deep;
    document.body.classList.add('is-started');
    setScene(s.scene); rig.set(s); updateDock();
    if (!s.overview) openPanel(deep); else layoutView(false);
    view.x = view.tx; view.y = view.ty;
  }
  document.body.classList.add('is-ready');
  $('#start').onclick = async () => {
    audio.toggle(true); $('#sound').classList.add('is-on');
    document.body.classList.add('is-started');
    started = true; busy = true; current = 'outside'; updateDock(); layoutView(false);
    await rig.to(STOPS.outside, 3.2);
    busy = false;
  };
  $('#sound').onclick = () => $('#sound').classList.toggle('is-on', audio.toggle());
  $('#back').onclick = () => go(active === 'ext' ? 'outside' : 'hearth');
  $('#panel-close').onclick = () => go(active === 'ext' ? 'outside' : 'hearth');
  $('#buy').onclick = () => go('stocking');
  if (import.meta.env.DEV) window.__app = { frame() { composer.render(); return canvas; }, go, rig, STOPS, ext, int, ctx, get state() { return { current, active, busy, started }; } };
}
boot();

// Sal's Sleigh Ride — draw a hill, press Play, deliver the presents.
import { audio } from './audio.js';

const W = 1600, H = 900, R = 16, G = 880;
const LEVELS = [
  { name: 'First Tracks', start: [130, 150], house: [1400, 770], ink: 2300,
    gifts: [[380, 330], [560, 430], [760, 520], [960, 610], [1150, 690]], gold: [[660, 350]], rocks: [], ledges: [] },
  { name: 'The Gap', start: [130, 150], house: [1410, 760], ink: 2100,
    gifts: [[330, 330], [520, 430], [860, 380], [1010, 430], [1200, 600]], gold: [[700, 290]], rocks: [[700, 660, 62]], ledges: [] },
  { name: 'Candy Run', start: [130, 500], house: [1400, 330], ink: 2700,
    gifts: [[380, 680], [620, 760], [880, 700], [1080, 560], [1240, 430]], gold: [[760, 540]], rocks: [[1000, 840, 70]], ledges: [] },
  { name: 'Boulder Slalom', start: [130, 130], house: [1400, 790], ink: 2500,
    gifts: [[340, 260], [470, 470], [760, 420], [900, 650], [1180, 600]], gold: [[620, 650]], rocks: [[600, 400, 55], [1040, 520, 60], [800, 800, 50]], ledges: [] },
  { name: 'Northern Loop', start: [130, 130], house: [1420, 470], ink: 3100,
    gifts: [[330, 400], [560, 640], [800, 760], [1040, 640], [1240, 480], [800, 300]], gold: [[800, 520], [1390, 240]], rocks: [[420, 780, 60], [1200, 810, 60]], ledges: [] },
];
const FREE = { name: 'Free Ride', start: [130, 130], house: null, ink: Infinity, free: true,
  gifts: [[300, 300], [520, 520], [760, 380], [980, 640], [1200, 500], [1400, 720], [640, 760]], gold: [[1100, 280]], rocks: [], ledges: [] };

const TOOLS = [
  ['snow', 'Snow', 'A line to ride on'],
  ['candy', 'Candy Cane', 'A burst of speed'],
  ['tinsel', 'Tinsel', 'Just to decorate'],
  ['erase', 'Eraser', 'Rub a line out'],
];

let root, cv, g, bg, level = 0, def = LEVELS[0], strokes = [], tool = 'snow', drawing = null;
let mode = 'draw', sim = null, raf = 0, last = 0, open = false, onClose = null;
let best = [0, 0, 0, 0, 0];
try { const s = JSON.parse(localStorage.getItem('stk-sleigh')); if (Array.isArray(s)) best = s.slice(0, 5).map(Number); } catch { /* none yet */ }
const el = (s) => root.querySelector(s);

/* ---------------- setup ---------------- */
function build() {
  root = document.getElementById('game');
  root.innerHTML = `
    <div class="g-top">
      <div class="g-title"><span class="kicker">Draw it. Ride it.</span><b>Sal’s Sleigh Ride</b></div>
      <div class="g-levels"></div>
      <button class="chip" data-close><i>←</i> Back to the clearing</button>
    </div>
    <div class="g-stage"><canvas></canvas>
      <div class="g-result" hidden></div>
    </div>
    <div class="g-bar">
      <div class="g-tools"></div>
      <div class="g-ink"><span>Snow left</span><div><i></i></div></div>
      <div class="g-score"><span>Presents</span><b data-score>0</b><small data-best></small></div>
      <div class="g-actions">
        <button class="chip" data-undo>Undo</button>
        <button class="chip" data-clear>Clear</button>
        <button class="btn" data-play>Play <i>▶</i></button>
      </div>
    </div>`;
  cv = el('canvas'); g = cv.getContext('2d');
  el('.g-tools').innerHTML = TOOLS.map(([id, name, tip], i) => `<button data-tool="${id}" title="${tip} (${i + 1})"><i class="t-${id}"></i>${name}</button>`).join('');
  el('.g-tools').querySelectorAll('button').forEach((b) => (b.onclick = () => setTool(b.dataset.tool)));
  el('[data-close]').onclick = close;
  el('[data-undo]').onclick = () => { if (mode === 'draw') { strokes.pop(); hud(); } };
  el('[data-clear]').onclick = () => { if (mode === 'draw') { strokes = []; hud(); } };
  el('[data-play]').onclick = toggle;
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('resize', () => open && fit());
  addEventListener('keydown', (e) => {
    if (!open) return;
    e.stopPropagation();
    if (e.key === 'Escape') close();
    else if (e.key === ' ') { e.preventDefault(); toggle(); }
    else if (e.key.toLowerCase() === 'z') el('[data-undo]').click();
    else if ('1234'.includes(e.key)) setTool(TOOLS[+e.key - 1][0]);
  }, true);
}
function levelTabs() {
  el('.g-levels').innerHTML = LEVELS.map((l, i) => `<button data-l="${i}" class="${i === level ? 'is-on' : ''}"><b>${i + 1}</b><span>${l.name}</span><em>${best[i] ? '★ ' + best[i] : ''}</em></button>`).join('') +
    `<button data-l="-1" class="${level === -1 ? 'is-on' : ''}"><b>∞</b><span>Free Ride</span><em></em></button>`;
  el('.g-levels').querySelectorAll('button').forEach((b) => (b.onclick = () => load(+b.dataset.l)));
}
function setTool(t) { tool = t; el('.g-tools').querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.tool === t)); }
function fit() {
  const r = el('.g-stage').getBoundingClientRect(), s = Math.min(r.width / W, r.height / H), d = Math.min(devicePixelRatio, 2);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  cv.width = Math.round(W * s * d); cv.height = Math.round(H * s * d);
  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}
function load(i) {
  level = i; def = i < 0 ? FREE : LEVELS[i];
  strokes = []; stop(); paintBg(); levelTabs(); hud();
  el('.g-result').hidden = true;
}

/* ---------------- drawing ---------------- */
const pt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
const len = (s) => { let l = 0; for (let i = 1; i < s.pts.length; i++) l += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); return l; };
const inkUsed = () => strokes.reduce((a, s) => a + (s.type === 'tinsel' ? 0 : len(s)), 0);
function down(e) {
  if (mode !== 'draw') return;
  cv.setPointerCapture(e.pointerId);
  const p = pt(e);
  if (tool === 'erase') { drawing = { erase: true }; erase(p); return; }
  drawing = { type: tool, pts: [p] }; strokes.push(drawing);
}
function move(e) {
  if (!drawing || mode !== 'draw') return;
  const p = pt(e);
  if (drawing.erase) return erase(p);
  const q = drawing.pts[drawing.pts.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
  if (d < 7) return;
  if (drawing.type !== 'tinsel' && inkUsed() + d > def.ink) return;
  drawing.pts.push(p); hud();
}
function up() { if (drawing && !drawing.erase && drawing.pts.length < 2) strokes.pop(); drawing = null; }
function erase(p) { const n = strokes.length; strokes = strokes.filter((s) => !s.pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 20)); if (strokes.length !== n) hud(); }

/* ---------------- simulation ---------------- */
function ledges() {
  const [sx, sy] = def.start, out = [[[sx - 80, sy + R + 2], [sx + 70, sy + R + 14]], ...def.ledges];
  if (def.house) { const [hx, hy] = def.house; out.push([[hx - 120, hy + 52], [hx + 120, hy + 52]]); }
  return out;
}
function start() {
  const segs = [];
  const push = (pts, type) => { for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], type]); };
  ledges().forEach((l) => push(l, 'ice'));
  strokes.forEach((s) => s.type !== 'tinsel' && push(s.pts, s.type));
  sim = { x: def.start[0], y: def.start[1], vx: 40, vy: 0, a: 0, face: 1, t: 0, stall: 0, score: 0, segs, ground: false,
    gifts: [...def.gifts.map((p) => ({ x: p[0], y: p[1], v: 1 })), ...def.gold.map((p) => ({ x: p[0], y: p[1], v: 5 }))], puffs: [], pops: [] };
  mode = 'ride'; el('.g-result').hidden = true; hud();
}
function stop() { mode = 'draw'; sim = null; hud(); }
function toggle() { if (mode === 'draw') start(); else { stop(); el('.g-result').hidden = true; } }

function step(dt) {
  const s = sim;
  s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.ground = false;
  for (const [ax, ay, bx, by, type] of s.segs) {
    const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1;
    let k = ((s.x - ax) * ex + (s.y - ay) * ey) / l2; k = k < 0 ? 0 : k > 1 ? 1 : k;
    const cx = ax + ex * k, cy = ay + ey * k; let dx = s.x - cx, dy = s.y - cy; const d = Math.hypot(dx, dy);
    if (d >= R) continue;
    if (d < 0.001) { dx = 0; dy = -1; } else { dx /= d; dy /= d; }
    s.x = cx + dx * R; s.y = cy + dy * R;
    const vn = s.vx * dx + s.vy * dy; if (vn < 0) { s.vx -= dx * vn; s.vy -= dy * vn; }
    const l = Math.sqrt(l2), tx = ex / l, ty = ey / l, vt = s.vx * tx + s.vy * ty;
    s.vx -= tx * vt * 0.22 * dt; s.vy -= ty * vt * 0.22 * dt;
    if (type === 'candy') { const dir = Math.abs(vt) > 20 ? Math.sign(vt) : ty > 0 ? 1 : -1; s.vx += tx * dir * 950 * dt; s.vy += ty * dir * 950 * dt; s.boost = 0.2; }
    if (dy < -0.2) { s.ground = true; let a = Math.atan2(ty, tx); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; s.ga = a; }
  }
  for (const [rx, ry, rr] of def.rocks) {
    let dx = s.x - rx, dy = s.y - ry; const d = Math.hypot(dx, dy); if (d >= R + rr) continue;
    dx /= d; dy /= d; s.x = rx + dx * (R + rr); s.y = ry + dy * (R + rr);
    const vn = s.vx * dx + s.vy * dy; if (vn < 0) { s.vx -= dx * vn * 1.25; s.vy -= dy * vn * 1.25; }
    if (dy < -0.2) { s.ground = true; s.ga = Math.atan2(dx, -dy); }
  }
  const sp = Math.hypot(s.vx, s.vy); if (sp > 1500) { s.vx *= 1500 / sp; s.vy *= 1500 / sp; }
  if (Math.abs(s.vx) > 30) s.face = Math.sign(s.vx);
  const target = s.ground ? s.ga : Math.atan2(s.vy, Math.abs(s.vx)) * 0.5;
  s.a += (target - s.a) * Math.min(1, dt * (s.ground ? 14 : 4));
  s.boost = Math.max(0, (s.boost || 0) - dt);
  for (const gf of s.gifts) if (!gf.got && Math.hypot(gf.x - s.x, gf.y - s.y + 10) < 40) {
    gf.got = true; s.score += gf.v; s.pops.push({ x: gf.x, y: gf.y, t: 0, v: gf.v });
    audio.chime(gf.v > 1 ? [1046, 1318, 1568, 2093] : [1318 + s.score * 30]);
  }
  s.t += dt; s.stall = sp < 14 && s.ground ? s.stall + dt : 0;
}
function finish(win, msg) {
  const s = sim; mode = 'done';
  const total = def.gifts.length + def.gold.length * 5;
  let html;
  if (def.free) html = `<span class="kicker">Free Ride</span><h3>${s.score} present${s.score === 1 ? '' : 's'} caught</h3><p>Free Ride is just for fun and is not saved.</p>`;
  else if (win) {
    const isBest = s.score > best[level]; if (isBest) { best[level] = s.score; localStorage.setItem('stk-sleigh', JSON.stringify(best)); }
    const stars = s.score >= total ? 3 : s.score >= total * 0.55 ? 2 : 1;
    audio.chime([784, 988, 1175, 1568]);
    html = `<span class="kicker">Delivered${isBest ? ' · new best' : ''}</span><h3>${'★'.repeat(stars)}<s>${'★'.repeat(3 - stars)}</s></h3>
      <p><b>${s.score}</b> of ${total} points in the stocking. Your best here: ${best[level]}.</p>
      <p class="fine">All five levels: ${best.reduce((a, b) => a + b, 0)} points. Scores are saved on this device.</p>`;
  } else html = `<span class="kicker">So close</span><h3>${msg}</h3><p>Presents only count once Sal reaches the cozy house. Tweak your hill and try again.</p>`;
  html += `<div class="row"><button class="btn" data-again>${win ? 'Ride again' : 'Back to drawing'}</button>${win && !def.free && level < 4 ? '<button class="btn btn--ghost" data-next>Next level</button>' : ''}</div>`;
  const r = el('.g-result'); r.innerHTML = html; r.hidden = false;
  r.querySelector('[data-again]').onclick = () => { r.hidden = true; stop(); };
  const nx = r.querySelector('[data-next]'); if (nx) nx.onclick = () => load(level + 1);
  levelTabs(); hud();
}

/* ---------------- painting ---------------- */
function paintBg() {
  bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  const c = bg.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#050d1f'); sky.addColorStop(0.55, '#0f2a4d'); sky.addColorStop(1, '#24507c');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  let seed = 7 + level * 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 220; i++) { c.globalAlpha = 0.25 + rnd() * 0.75; c.fillStyle = '#fff'; const s = rnd() * 2.2; c.fillRect(rnd() * W, rnd() * H * 0.75, s, s); }
  c.globalAlpha = 0.5; c.filter = 'blur(26px)';
  for (const [col, y] of [['#35f2a0', 190], ['#8a5cf2', 130]]) { c.strokeStyle = col; c.lineWidth = 46; c.beginPath(); c.moveTo(-50, y + rnd() * 80); c.bezierCurveTo(400, y - 130, 900, y + 170, W + 50, y - 40); c.stroke(); }
  c.filter = 'none'; c.globalAlpha = 1;
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(1380, 120, 46, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,243,207,.12)'; c.beginPath(); c.arc(1380, 120, 90, 0, 7); c.fill();
  for (const [col, base, amp] of [['#16365c', 640, 90], ['#0e2743', 730, 70]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, base + Math.sin(x * 0.004 + base) * amp + Math.sin(x * 0.013) * 22);
    c.lineTo(W, H); c.fill();
  }
  c.fillStyle = '#081a2e';
  for (let i = 0; i < 26; i++) { const x = rnd() * W, s = 40 + rnd() * 70, y = 800 + rnd() * 90; c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x - s * 0.5, y); c.lineTo(x + s * 0.5, y); c.fill(); }
  c.fillStyle = '#dfe9fb'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 40) c.lineTo(x, 872 + Math.sin(x * 0.01) * 10); c.lineTo(W, H); c.fill();
}
function line(pts, w, col, dash) { g.lineWidth = w; g.strokeStyle = col; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.setLineDash([]); }
function drawStroke(s) {
  if (s.type === 'snow') { line(s.pts.map((p) => [p[0], p[1] + 4]), 9, 'rgba(120,160,220,.55)'); line(s.pts, 8, '#f6faff'); }
  else if (s.type === 'candy') { line(s.pts, 9, '#fff'); line(s.pts, 9, '#d4241b', [11, 11]); }
  else if (s.type === 'ice') { line(s.pts, 12, '#8fc4ee'); line(s.pts.map((p) => [p[0], p[1] - 3]), 5, '#e9f6ff'); }
  else { line(s.pts, 4, '#e8b84a', [3, 9]); line(s.pts, 2, '#fff3cf', [1, 23]); }
}
function gift(x, y, v, t) {
  g.save(); g.translate(x, y + Math.sin(t * 2.4 + x) * 5); g.rotate(Math.sin(t * 1.7 + x) * 0.08);
  const s = v > 1 ? 21 : 16;
  if (v > 1) { g.shadowColor = '#ffd27a'; g.shadowBlur = 26; }
  g.fillStyle = v > 1 ? '#e8b84a' : ['#b3261e', '#1f6b46', '#2c5fb0', '#f2ead8'][Math.floor(x / 10 + y / 10) % 4]; g.fillRect(-s, -s, s * 2, s * 2);
  g.shadowBlur = 0; g.fillStyle = v > 1 ? '#a3181a' : '#f3d27a'; g.fillRect(-4, -s, 8, s * 2); g.fillRect(-s, -4, s * 2, 8);
  g.beginPath(); g.ellipse(-7, -s - 5, 8, 5, -0.5, 0, 7); g.ellipse(7, -s - 5, 8, 5, 0.5, 0, 7); g.fill();
  g.restore();
}
function house(x, y, t) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(255,190,90,.16)'; g.beginPath(); g.arc(0, 0, 120 + Math.sin(t * 3) * 6, 0, 7); g.fill();
  g.fillStyle = '#5a3922'; g.fillRect(-70, -40, 140, 90);
  g.strokeStyle = '#3a2114'; g.lineWidth = 2; for (let i = -28; i < 50; i += 14) { g.beginPath(); g.moveTo(-70, i); g.lineTo(70, i); g.stroke(); }
  g.fillStyle = '#4a4a52'; g.fillRect(34, -104, 24, 50); g.fillStyle = '#f1f6ff'; g.fillRect(30, -110, 32, 9);
  g.fillStyle = '#f1f6ff'; g.beginPath(); g.moveTo(-92, -36); g.lineTo(0, -108); g.lineTo(92, -36); g.closePath(); g.fill();
  g.fillStyle = '#7a2a1c'; g.fillRect(-16, -2, 32, 52);
  g.fillStyle = '#ffc04a'; g.shadowColor = '#ffb040'; g.shadowBlur = 22; g.fillRect(-58, -18, 30, 30); g.fillRect(28, -18, 30, 30); g.shadowBlur = 0;
  g.fillStyle = 'rgba(230,238,255,.5)'; for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; g.beginPath(); g.arc(46 + k * 30, -112 - k * 70, 8 + k * 14, 0, 7); g.globalAlpha = (1 - k) * 0.6; g.fill(); } g.globalAlpha = 1;
  g.restore();
}
function sleigh(x, y, a, face, t, boost) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(face, 1);
  // runner
  g.strokeStyle = '#e8b84a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-38, R - 2); g.lineTo(26, R - 2); g.quadraticCurveTo(46, R - 2, 44, -4); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(-22, R - 2); g.lineTo(-22, 4); g.moveTo(14, R - 2); g.lineTo(14, 4); g.stroke();
  // body
  g.fillStyle = '#a3181a'; g.beginPath(); g.moveTo(-40, 6); g.lineTo(26, 6); g.quadraticCurveTo(44, 4, 40, -18); g.lineTo(32, -16); g.quadraticCurveTo(34, -6, 20, -6); g.lineTo(-22, -6); g.lineTo(-30, -26); g.quadraticCurveTo(-44, -28, -42, -12); g.closePath(); g.fill();
  g.strokeStyle = '#e8b84a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-38, 1); g.lineTo(30, 1); g.stroke();
  // stocking on the back
  g.fillStyle = '#c9302c'; g.beginPath(); g.moveTo(-36, -44); g.lineTo(-22, -44); g.lineTo(-22, -20); g.quadraticCurveTo(-8, -16, -12, -8); g.lineTo(-34, -8); g.closePath(); g.fill();
  g.fillStyle = '#f6efe2'; g.fillRect(-38, -48, 18, 8);
  // Sal
  g.fillStyle = '#1f7a45'; g.beginPath(); g.ellipse(4, -16, 11, 13, 0, 0, 7); g.fill();
  g.fillStyle = '#a3181a'; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-6 + i * 6, -26); g.lineTo(-3 + i * 6, -19); g.lineTo(i * 6, -26); } g.fill();
  g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(5, -36, 10, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-4, -38); g.lineTo(-15, -44); g.lineTo(-3, -32); g.fill();
  g.fillStyle = '#1a0f0a'; g.beginPath(); g.arc(9, -37, 1.6, 0, 7); g.fill();
  g.fillStyle = '#e88a8a'; g.beginPath(); g.arc(12, -32, 2.6, 0, 7); g.fill();
  const flop = Math.sin(t * 9) * 3 - 10;
  g.fillStyle = '#1f7a45'; g.beginPath(); g.moveTo(-5, -42); g.quadraticCurveTo(4, -62, -18 + flop * 0.4, -64 + flop * 0.3); g.quadraticCurveTo(8, -52, 15, -42); g.closePath(); g.fill();
  g.fillStyle = '#a3181a'; g.fillRect(-6, -45, 22, 5);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-18 + flop * 0.4, -64 + flop * 0.3, 4.5, 0, 7); g.fill();
  if (boost > 0) { g.fillStyle = 'rgba(255,210,122,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-50 - i * 12, 8 + Math.sin(t * 40 + i) * 5, 5 - i, 0, 7); g.fill(); } }
  g.restore();
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now; const t = now / 1000;
  if (mode === 'ride') {
    const n = 5; for (let i = 0; i < n && mode === 'ride'; i++) {
      step(dt / n);
      const s = sim;
      if (def.house && Math.abs(s.x - def.house[0]) < 85 && s.y > def.house[1] - 80 && s.y < def.house[1] + 60) finish(true);
      else if (s.y > H + 120 || s.x < -160 || s.x > W + 160) finish(def.free, 'Sal slid off into the snow');
      else if (s.stall > 2) finish(def.free, 'Sal ran out of slope');
      else if (s.t > 45) finish(def.free, 'That ride took all night');
    }
    if (sim.ground && Math.hypot(sim.vx, sim.vy) > 120 && Math.random() < 0.7) sim.puffs.push({ x: sim.x - sim.face * 26, y: sim.y + R, vx: -sim.vx * 0.15 + (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 80, t: 0 });
  }
  g.drawImage(bg, 0, 0, W, H);
  ledges().forEach((l) => drawStroke({ type: 'ice', pts: l }));
  for (const [x, y, r] of def.rocks) { g.fillStyle = '#4b4d55'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(x, y, r, Math.PI * 1.08, Math.PI * 1.92); g.quadraticCurveTo(x, y - r * 0.45, x - r * 0.97, y - r * 0.25); g.fill(); }
  g.lineCap = g.lineJoin = 'round';
  strokes.forEach(drawStroke);
  if (def.house) house(def.house[0], def.house[1], t);
  const gifts = sim ? sim.gifts : [...def.gifts.map((p) => ({ x: p[0], y: p[1], v: 1 })), ...def.gold.map((p) => ({ x: p[0], y: p[1], v: 5 }))];
  gifts.forEach((gf) => !gf.got && gift(gf.x, gf.y, gf.v, t));
  if (sim) {
    for (const p of sim.puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; g.globalAlpha = Math.max(0, 0.8 - p.t * 1.6); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, 3 + p.t * 8, 0, 7); g.fill(); }
    sim.puffs = sim.puffs.filter((p) => p.t < 0.5); g.globalAlpha = 1;
    sleigh(sim.x, sim.y, sim.a, sim.face, t, sim.boost);
    for (const p of sim.pops) { p.t += dt; g.globalAlpha = Math.max(0, 1 - p.t); g.fillStyle = '#ffd98a'; g.font = '700 34px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.fillText('+' + p.v, p.x, p.y - 30 - p.t * 60); }
    g.globalAlpha = 1; el('[data-score]').textContent = sim.score;
  } else sleigh(def.start[0], def.start[1], 0.08, 1, t, 0);
  if (mode === 'draw' && !strokes.length) { g.fillStyle = 'rgba(238,244,255,.75)'; g.font = 'italic 500 30px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.fillText(def.free ? 'Draw anything. Press Play.' : 'Draw a snowy hill from Sal to the cozy house, then press Play.', W / 2, 96); }
}
function hud() {
  if (!root) return;
  const left = def.ink === Infinity ? 1 : Math.max(0, 1 - inkUsed() / def.ink);
  el('.g-ink i').style.width = left * 100 + '%'; el('.g-ink').classList.toggle('is-low', left < 0.15);
  el('[data-play]').innerHTML = mode === 'draw' ? 'Play <i>▶</i>' : 'Stop <i>■</i>';
  el('[data-best]').textContent = def.free ? 'not saved' : `best ${best[level]}`;
  if (!sim) el('[data-score]').textContent = 0;
  root.dataset.mode = mode;
}

export const sleighGame = {
  get isOpen() { return open; },
  open(cb) {
    if (!root) build();
    onClose = cb; open = true; root.classList.add('is-open'); document.body.classList.add('is-gaming');
    fit(); setTool('snow'); load(level); last = performance.now(); raf = requestAnimationFrame(frame);
  },
};
function close() { open = false; cancelAnimationFrame(raf); stop(); root.classList.remove('is-open'); document.body.classList.remove('is-gaming'); onClose?.(); }

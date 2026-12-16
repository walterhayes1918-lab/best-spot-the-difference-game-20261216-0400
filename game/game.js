// EYES OR LANTERN — seven things the cat moved.
// One decision, repeated: trust your eyes and the combo climbs (a miss breaks it and
// costs 5 seconds), or light the lantern to glow a quadrant — combo gone, stars capped
// at two. Misses still teach: a warm/cold ring says how close the guess landed.
import { SCENES, makeRound, hitTest, warmth, starsFor, rng } from './logic.js';

const W = 1280, H = 480;
const PAPER = '#FFFCF0', INK = '#100F0F', MUTED = '#6F6E69', LINE = '#DAD8CE';
const GREEN = '#66800B', ORANGE = '#BC5215', GOLD = '#AD8301', RED = '#AF3029', BLUE = '#205EA6';
const PANEL = { y: 150, w: 616, h: 300, lx: 14, rx: 650 };
const params = new URLSearchParams(location.search);
const SEED = parseInt(params.get('seed') || '7', 10);
const SHOT = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const images = SCENES.map(s => { const im = new Image(); im.src = s.img; return im; });
let audio = null, muted = false;
function beep(freq, dur = .12, type = 'sine', gain = .05) {
  if (muted || SHOT) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is decoration; never break play for it */ }
}
const sndFound = c => { beep(620 + c * 90, .14, 'triangle', .06); setTimeout(() => beep(930 + c * 90, .16, 'triangle', .05), 70); };
const sndMiss = () => beep(180, .18, 'sawtooth', .035);
const sndLantern = () => { beep(440, .2, 'sine', .05); setTimeout(() => beep(660, .25, 'sine', .04), 110); };

const S = {
  screen: 'menu', room: 0, round: null, rightCanvas: null,
  found: new Set(), foundInfo: [], combo: 1, bestCombo: 1, score: 0, roomScore: 0,
  mistakes: 0, lanterns: 3, lanternsUsed: 0, lanternQuad: -1, timed: true,
  timeLeft: 150, elapsed: 0, lens: false, mouse: { x: 640, y: 300, panel: 1 },
  cursor: { x: .5, y: .5, panel: 1, on: false },
  floats: [], particles: [], rings: [], missMark: null, shake: 0,
  stars: 0, totalStars: 0, finished: false, lastTick: performance.now(),
};
const best = JSON.parse(localStorage.getItem('eyes-or-lantern-best') || '{"score":0,"stars":0}');

// ---- panel geometry: the painting is cover-cropped into the panel, slots map through it
function imgRect(img) {
  const dw = PANEL.w, dh = PANEL.w * img.height / img.width;
  return { dx: 0, dy: (PANEL.h - dh) / 2, dw, dh };
}
const px = d => d.x * PANEL.w;
function py(img, d) { const r = imgRect(img); return r.dy + d.y * r.dh; }
function pyN(img, d) { const r = imgRect(img); return r.dy + d.ny * r.dh; }

// Feathered circular patch: draw into a temp canvas, fade its rim, stamp it down.
function stamp(dst, cx, cy, r, paint) {
  const t = document.createElement('canvas');
  t.width = t.height = Math.ceil(r * 2);
  const c = t.getContext('2d');
  paint(c, r);
  const g = c.createRadialGradient(r, r, r * .55, r, r, r);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2);
  dst.drawImage(t, cx - r, cy - r);
}
// Paint the painting region around (sx,sy) into a stamp, optionally flipped/filtered/scaled.
function region(img, sx, sy, r, opts = {}) {
  return (c, rr) => {
    const rect = imgRect(img), k = img.width / rect.dw;
    const srcR = r * k / (opts.scale || 1);
    const scx = (sx - rect.dx) * k, scy = (sy - rect.dy) * k;
    c.save();
    if (opts.filter) c.filter = opts.filter;
    if (opts.flip) { c.translate(rr * 2, 0); c.scale(-1, 1); }
    c.drawImage(img, scx - srcR, scy - srcR, srcR * 2, srcR * 2, 0, 0, rr * 2, rr * 2);
    c.restore();
  };
}
// Cover an object with mirrored neighbouring texture so it reads as "gone".
function cover(dst, img, cx, cy, r) {
  const dir = cx < PANEL.w / 2 ? 1 : -1;
  stamp(dst, cx, cy, r * 1.12, region(img, cx + dir * r * 2.5, cy, r * 1.12, { flip: true }));
}

function buildRight() {
  const img = images[S.room];
  const c = document.createElement('canvas');
  c.width = PANEL.w * 2; c.height = PANEL.h * 2;
  const d = c.getContext('2d'); d.scale(2, 2); const rect = imgRect(img);
  d.drawImage(img, rect.dx, rect.dy, rect.dw, rect.dh);
  for (const diff of S.round.diffs) {
    const cx = px(diff), cy = py(img, diff), r = Math.max(diff.r * PANEL.w, 16);
    const nx = diff.nx * PANEL.w, ny = pyN(img, diff);
    if (diff.type === 'gone') cover(d, img, cx, cy, r);
    else if (diff.type === 'color') stamp(d, cx, cy, r * .82, region(img, cx, cy, r * .82,
      { filter: `hue-rotate(${diff.hue}deg) saturate(0.70) brightness(0.97)` }));
    else if (diff.type === 'variant') stamp(d, cx, cy, r, region(img, cx, cy, r, { flip: true }));
    else if (diff.type === 'size') { cover(d, img, cx, cy, r); stamp(d, cx, cy, r, region(img, cx, cy, r, { scale: diff.scale })); }
    else if (diff.type === 'move') { cover(d, img, cx, cy, r); stamp(d, nx, ny, r, region(img, cx, cy, r)); }
    else if (diff.type === 'added') stamp(d, nx, ny, r, region(img, cx, cy, r));
  }
  // one warm glaze + grain over the changed picture so patches sit in the same light
  d.fillStyle = 'rgba(255,214,150,0.05)'; d.fillRect(0, 0, PANEL.w, PANEL.h);
  S.rightCanvas = c;
}

function startRoom(room, seed = SEED) {
  S.room = room;
  S.round = makeRound(room, seed + room * 131);
  S.found = new Set(); S.foundInfo = []; S.combo = 1; S.bestCombo = 1;
  S.mistakes = 0; S.lanterns = 3; S.lanternsUsed = 0; S.lanternQuad = -1;
  S.timeLeft = SCENES[room].seconds; S.elapsed = 0; S.roomScore = 0;
  S.floats = []; S.particles = []; S.rings = []; S.missMark = null; S.finished = false;
  buildRight();
  S.screen = 'play';
}
function startGame(timed) {
  S.timed = timed; S.score = 0; S.totalStars = 0;
  startRoom(0);
}

function quadrantOf(diff) { return (diff.ny > .5 ? 2 : 0) + (diff.nx > .5 ? 1 : 0); }
function useLantern() {
  if (S.screen !== 'play' || S.lanterns <= 0) return false;
  const counts = [0, 0, 0, 0];
  S.round.diffs.forEach((d, i) => { if (!S.found.has(i)) counts[quadrantOf(d)]++; });
  S.lanternQuad = counts.indexOf(Math.max(...counts));
  S.lanterns--; S.lanternsUsed++; S.combo = 1;
  sndLantern();
  addFloat(PANEL.rx + PANEL.w / 2, PANEL.y + 40, 'LANTERN LIT — combo gone, ★ capped at 2', ORANGE, 19);
  return true;
}

function addFloat(x, y, text, color, size = 26) {
  S.floats.push({ x: Math.min(1150, Math.max(130, x)), y: Math.max(196, y), text, color, size, born: performance.now() });
}
function burst(x, y) {
  const rand = rng((x * 31 + y * 17) | 0);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, v = 40 + rand() * 130;
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, born: performance.now(), life: 650 + rand() * 450 });
  }
}

function clickPanel(panel, lx, ly) {
  if (S.screen !== 'play') return 'idle';
  const img = images[S.room];
  // convert panel pixels back to slot space (y through the cover crop)
  const rect = imgRect(img);
  const slotY = (ly - rect.dy) / rect.dh * PANEL.h;
  const idx = hitTest(S.round, lx, slotY, PANEL.w, PANEL.h, S.found);
  const originX = panel === 0 ? PANEL.lx : PANEL.rx;
  if (idx !== null && idx !== undefined) {
    const diff = S.round.diffs[idx];
    S.found.add(idx);
    const points = 100 * S.combo;
    S.score += points; S.roomScore += points;
    S.foundInfo.push({ name: diff.name, type: diff.type, at: S.elapsed, points, combo: S.combo });
    const cx = originX + diff.nx * PANEL.w, cy = PANEL.y + pyN(img, diff);
    S.rings.push({ diff, born: performance.now() });
    burst(cx, cy);
    addFloat(cx, cy - 34, `+${points}  ×${S.combo}`, GOLD, 30);
    sndFound(S.combo);
    S.combo = Math.min(5, S.combo + 1);
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    if (S.found.size === 7) finishRoom();
    return 'found';
  }
  // already-found spot: no punishment for re-clicking a ring
  const again = hitTest(S.round, lx, slotY, PANEL.w, PANEL.h, new Set());
  if (again !== null && again !== undefined && S.found.has(again)) return 'again';
  S.mistakes++;
  const warm = warmth(S.round, lx, slotY, PANEL.w, PANEL.h, S.found);
  S.missMark = { panel, x: lx, y: ly, warm, born: performance.now() };
  S.combo = 1;
  if (S.timed) S.timeLeft = Math.max(0, S.timeLeft - 5);
  S.shake = performance.now();
  sndMiss();
  addFloat(originX + lx, PANEL.y + ly - 30,
    warm > .72 ? 'BURNING — combo broken, −5s' : warm > .45 ? 'WARM — combo broken, −5s' : 'COLD — combo broken, −5s',
    warm > .45 ? RED : BLUE, 19);
  return 'miss';
}

function finishRoom() {
  S.finished = true;
  S.stars = S.found.size === 7 ? starsFor({
    secondsLeft: S.timeLeft, mistakes: S.mistakes, lanternsUsed: S.lanternsUsed, timed: S.timed,
  }) : (S.found.size >= 5 ? 1 : 0);
  S.totalStars += S.stars;
  if (S.room === 2) {
    if (S.score > best.score) {
      localStorage.setItem('eyes-or-lantern-best', JSON.stringify({ score: S.score, stars: S.totalStars }));
    }
  }
  setTimeout(() => { if (!SHOT) S.screen = 'settle'; }, SHOT ? 0 : 900);
  if (SHOT) S.screen = 'settle';
  beep(784, .3, 'triangle', .06);
}

// ---- drawing helpers
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, font, color = INK, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function paw(x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y + s * .28, s * .52, s * .42, 0, 0, 7); ctx.fill();
  for (const [dx, dy] of [[-.62, -.28], [-.22, -.52], [.22, -.52], [.62, -.28]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * .2, s * .27, dx * .5, 0, 7); ctx.fill();
  }
}

const buttons = [];
function button(id, x, y, w, h, draw) { buttons.push({ id, x, y, w, h }); draw(); }

function drawHeader(now) {
  const left = 7 - S.found.size;
  text('EYES OR LANTERN', 16, 46, '700 43px Playfair');
  text('seven things the cat moved', 452, 44, 'italic 700 27px Playfair', ORANGE);
  text('3 rooms · 7 differences each', 16, 68, '700 15px Poppins', MUTED);
  // score + giant LEFT counter, top right
  text(`${left} LEFT`, 1264, 48, '800 40px Poppins', left <= 2 ? RED : INK, 'right');
  text(`SCORE ${S.score}`, 1264, 70, '700 16px Poppins', MUTED, 'right');

  // The choice, drawn big: two pills and the combo badge between them.
  const pillY = 80, pillH = 44;
  button('eyes', 16, pillY, 430, pillH, () => {
    rr(16, pillY, 430, pillH, 22); ctx.fillStyle = '#F2F5E4'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = GREEN; ctx.stroke();
    text('TRUST YOUR EYES', 40, pillY + 31, '800 25px Poppins', GREEN);
    text(`combo ×${S.combo} climbs`, 288, pillY + 30, '700 17px Poppins', INK);
  });
  // combo badge: the thumbnail focal point
  const bx = 640, by = pillY + 22, br = 40 + Math.sin(now / 300) * (SHOT ? 0 : 1.5);
  ctx.beginPath(); ctx.arc(bx, by, br, 0, 7);
  ctx.fillStyle = S.combo >= 4 ? ORANGE : GOLD; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PAPER; ctx.stroke();
  ctx.beginPath(); ctx.arc(bx, by, br - 6, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,252,240,.65)'; ctx.stroke();
  text(`×${S.combo}`, bx, by + 17, '800 44px Poppins', PAPER, 'center');

  button('lantern', 834, pillY, 430, pillH, () => {
    rr(834, pillY, 430, pillH, 22); ctx.fillStyle = '#FBEEDD'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = ORANGE; ctx.stroke();
    text('LIGHT THE LANTERN', 858, pillY + 31, '800 25px Poppins', ORANGE);
    text(`−combo −★ ×${S.lanterns}`, 1112, pillY + 30, '700 16px Poppins', INK);
  });

  // Depth strip: room track, star goal, combo ladder, timer — system depth on screen 1.
  const dy = 140;
  const track = SCENES.map((sc, i) => (i === S.room ? '● ' : i < S.room ? '✓ ' : '○ ') + sc.name.replace('The ', '')).join('  ▸  ');
  text(`ROOM ${S.room + 1}/3   ${track}`, 16, dy + 1, '800 14px Poppins', INK);
  const cap = S.lanternsUsed > 0 ? 2 : 3;
  text('★'.repeat(cap) + '☆'.repeat(3 - cap), 396, dy + 2, '800 19px Poppins', GOLD);
  text(S.lanternsUsed > 0 ? 'cap 2 (lit)' : '3-star goal', 462, dy + 1, '700 14px Poppins', MUTED);
  // combo ladder
  for (let i = 1; i <= 5; i++) {
    const x = 560 + (i - 1) * 44;
    rr(x, dy - 16, 38, 20, 6);
    ctx.fillStyle = i <= S.combo ? (i >= 4 ? ORANGE : GOLD) : '#EDEBE0'; ctx.fill();
    text(`×${i}`, x + 19, dy - 1, '800 14px Poppins', i <= S.combo ? PAPER : MUTED, 'center');
  }
  // timer bar
  const total = SCENES[S.room].seconds;
  const frac = S.timed ? Math.max(0, S.timeLeft / total) : 1;
  rr(812, dy - 15, 300, 17, 8); ctx.fillStyle = '#EDEBE0'; ctx.fill();
  if (frac > 0) { rr(812, dy - 15, Math.max(17, 300 * frac), 17, 8); ctx.fillStyle = frac < .22 ? RED : GREEN; ctx.fill(); }
  const mm = Math.floor(S.timeLeft / 60), ss = String(Math.floor(S.timeLeft % 60)).padStart(2, '0');
  text(S.timed ? `${mm}:${ss} before opening` : 'relaxed — no clock', 1264, dy + 1, '800 16px Poppins', S.timed && frac < .22 ? RED : INK, 'right');
}

function drawPanel(panel, now) {
  const img = images[S.room];
  const ox = panel === 0 ? PANEL.lx : PANEL.rx;
  ctx.save();
  rr(ox, PANEL.y, PANEL.w, PANEL.h, 14); ctx.clip();
  if (panel === 0) { const r = imgRect(img); ctx.drawImage(img, ox + r.dx, PANEL.y + r.dy, r.dw, r.dh); }
  else if (S.rightCanvas) ctx.drawImage(S.rightCanvas, ox, PANEL.y, PANEL.w, PANEL.h);
  // lantern quadrant glow on both pictures
  if (S.lanternQuad >= 0) {
    const qx = ox + (S.lanternQuad % 2) * PANEL.w / 2, qy = PANEL.y + Math.floor(S.lanternQuad / 2) * PANEL.h / 2;
    const g = ctx.createRadialGradient(qx + PANEL.w / 4, qy + PANEL.h / 4, 30, qx + PANEL.w / 4, qy + PANEL.h / 4, PANEL.w * .42);
    g.addColorStop(0, 'rgba(255,196,86,.42)'); g.addColorStop(1, 'rgba(255,196,86,0)');
    ctx.fillStyle = g; ctx.fillRect(qx, qy, PANEL.w / 2, PANEL.h / 2);
    ctx.strokeStyle = 'rgba(188,82,21,.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
    ctx.strokeRect(qx + 3, qy + 3, PANEL.w / 2 - 6, PANEL.h / 2 - 6); ctx.setLineDash([]);
  }
  // found rings on both pictures
  for (const i of S.found) {
    const d = S.round.diffs[i], r = Math.max(d.r * PANEL.w, 20);
    for (const [cx, cy] of [[ox + px(d), PANEL.y + py(img, d)], [ox + d.nx * PANEL.w, PANEL.y + pyN(img, d)]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, 7);
      ctx.lineWidth = 4; ctx.strokeStyle = '#C08A00'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, 7);
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,252,240,.95)'; ctx.stroke();
    }
  }
  // miss mark with warm/cold ring
  if (S.missMark && S.missMark.panel === panel) {
    const m = S.missMark, age = SHOT ? 0 : (now - m.born) / 1000;
    if (age < 2.6) {
      const cx = ox + m.x, cy = PANEL.y + m.y;
      const col = m.warm > .72 ? RED : m.warm > .45 ? ORANGE : BLUE;
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 20 + age * 14, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 7); ctx.lineTo(cx + 7, cy + 7);
      ctx.moveTo(cx + 7, cy - 7); ctx.lineTo(cx - 7, cy + 7); ctx.stroke();
      const label = m.warm > .72 ? 'BURNING' : m.warm > .45 ? 'WARM' : 'COLD';
      const lw = ctx.measureText(label).width;
      rr(cx - 42, cy - 52, 84, 24, 12); ctx.fillStyle = col; ctx.fill();
      text(label, cx, cy - 35, '800 15px Poppins', PAPER, 'center');
    }
  }
  ctx.restore();
  rr(ox, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  // picture label
  const label = panel === 0 ? 'LAST NIGHT' : 'THIS MORNING';
  rr(panel === 0 ? ox + 12 : ox + PANEL.w - 142, PANEL.y + 10, 130, 26, 13);
  ctx.fillStyle = 'rgba(255,252,240,.92)'; ctx.fill();
  text(label, panel === 0 ? ox + 77 : ox + PANEL.w - 77, PANEL.y + 28, '800 14px Poppins', panel === 0 ? INK : RED, 'center');
}

function drawLens() {
  if (!S.lens) return;
  const img = images[S.room];
  for (const panel of [0, 1]) {
    const ox = panel === 0 ? PANEL.lx : PANEL.rx;
    const lx = S.mouse.panel === panel ? S.mouse.x : S.mouse.x;
    const cx = ox + Math.min(PANEL.w - 70, Math.max(70, lx));
    const cy = PANEL.y + Math.min(PANEL.h - 70, Math.max(70, S.mouse.y - PANEL.y));
    const zoom = 2.1, srcX = cx - ox, srcY = cy - PANEL.y;
    // both panels share slot space, so one lens position zooms the same spot twice
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 68, 0, 7); ctx.clip();
    ctx.fillStyle = PAPER; ctx.fillRect(cx - 68, cy - 68, 136, 136);
    if (panel === 0) {
      const r = imgRect(img), k = img.width / r.dw;
      const scx = (srcX - r.dx) * k, scy = (srcY - r.dy) * k, sr = 68 / zoom * k;
      ctx.drawImage(img, scx - sr, scy - sr, sr * 2, sr * 2, cx - 68, cy - 68, 136, 136);
    } else if (S.rightCanvas) {
      ctx.drawImage(S.rightCanvas, (srcX - 68 / zoom) * 2, (srcY - 68 / zoom) * 2, 136 / zoom * 2, 136 / zoom * 2, cx - 68, cy - 68, 136, 136);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, 68, 0, 7);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, 7);
    ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 48, cy + 48); ctx.lineTo(cx + 82, cy + 82); ctx.stroke();
  }
  rr(545, PANEL.y + PANEL.h - 34, 190, 26, 13); ctx.fillStyle = 'rgba(16,15,15,.82)'; ctx.fill();
  text('LENS ×2 — both pictures', 640, PANEL.y + PANEL.h - 16, '800 14px Poppins', PAPER, 'center');
}

function drawFx(now) {
  for (const p of S.particles) {
    const age = SHOT ? .22 : (now - p.born) / 1000;
    if (age * 1000 > p.life) continue;
    const x = p.x + p.vx * age, y = p.y + p.vy * age + 160 * age * age;
    ctx.globalAlpha = 1 - age * 1000 / p.life;
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of S.floats) {
    const age = SHOT ? 0 : (now - f.born) / 1000;
    if (age > 1.7) continue;
    ctx.globalAlpha = Math.min(1, 1.7 - age);
    ctx.font = `800 ${f.size}px Poppins`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,252,240,.92)';
    ctx.strokeText(f.text, f.x, f.y - age * 34);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - age * 34);
  }
  ctx.globalAlpha = 1;
  if (S.cursor.on && S.screen === 'play') {
    const ox = S.cursor.panel === 0 ? PANEL.lx : PANEL.rx;
    const cx = ox + S.cursor.x * PANEL.w, cy = PANEL.y + S.cursor.y * PANEL.h;
    ctx.strokeStyle = RED; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 8, cy);
    ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 8);
    ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 24); ctx.stroke();
  }
}

function drawMenu() {
  drawPanel(0, performance.now()); drawPanel(1, performance.now());
  ctx.fillStyle = 'rgba(16,15,15,.45)'; ctx.fillRect(0, 0, W, H);
  rr(290, 52, 700, 376, 22); ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  paw(640, 96, 20, ORANGE);
  text('EYES OR LANTERN', 640, 152, '700 46px Playfair', INK, 'center');
  text('The cat moved seven things in every room. Find them on either picture.', 640, 182, '700 17px Poppins', MUTED, 'center');
  rr(330, 202, 300, 92, 16); ctx.fillStyle = '#F2F5E4'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = GREEN; ctx.stroke();
  text('TRUST YOUR EYES', 480, 238, '800 22px Poppins', GREEN, 'center');
  text('chain finds, combo climbs to ×5', 480, 264, '700 15px Poppins', INK, 'center');
  text('a miss breaks it and costs 5s', 480, 284, '700 15px Poppins', MUTED, 'center');
  rr(650, 202, 300, 92, 16); ctx.fillStyle = '#FBEEDD'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = ORANGE; ctx.stroke();
  text('LIGHT THE LANTERN', 800, 238, '800 22px Poppins', ORANGE, 'center');
  text('one quadrant glows, 3 per room', 800, 264, '700 15px Poppins', INK, 'center');
  text('combo gone, stars capped at 2', 800, 284, '700 15px Poppins', MUTED, 'center');
  text('Greenhouse → Night Train → Pottery · misses ring warm or cold · Z lens · arrows + Enter', 640, 326, '700 15px Poppins', MUTED, 'center');
  button('timed', 400, 344, 220, 54, () => {
    rr(400, 344, 220, 54, 27); ctx.fillStyle = GREEN; ctx.fill();
    text('TIMED RUN', 510, 379, '800 21px Poppins', PAPER, 'center');
  });
  button('relaxed', 660, 344, 220, 54, () => {
    rr(660, 344, 220, 54, 27); ctx.fillStyle = PAPER; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text('RELAXED', 770, 379, '800 21px Poppins', INK, 'center');
  });
  if (best.score) text(`best ${best.score} · ${best.stars}★`, 640, 420, '700 14px Poppins', MUTED, 'center');
}

function drawSettle() {
  drawHeader(performance.now());
  drawPanel(0, performance.now()); drawPanel(1, performance.now());
  ctx.fillStyle = 'rgba(16,15,15,.42)'; ctx.fillRect(0, 0, W, H);
  rr(340, 24, 600, 428, 22); ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  const last = S.room === 2;
  text(last ? 'THE CAT RESTS' : `${SCENES[S.room].name.toUpperCase()} RESTORED`, 640, 72, '700 34px Playfair', INK, 'center');
  text('★★★'.slice(0, S.stars) + '☆☆☆'.slice(0, 3 - S.stars), 640, 112, '800 40px Poppins', GOLD, 'center');
  text(S.lanternsUsed ? `lantern lit ${S.lanternsUsed}× — stars capped at 2` : 'no lantern — eyes only', 640, 136, '700 15px Poppins', S.lanternsUsed ? ORANGE : GREEN, 'center');
  let y = 164;
  text('what the cat moved', 400, y, '800 14px Poppins', MUTED);
  text('change', 610, y, '800 14px Poppins', MUTED);
  text('found', 730, y, '800 14px Poppins', MUTED, 'right');
  text('points', 880, y, '800 14px Poppins', MUTED, 'right');
  y += 8; ctx.strokeStyle = LINE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(400, y); ctx.lineTo(880, y); ctx.stroke();
  for (const info of S.foundInfo) {
    y += 24;
    paw(412, y - 5, 7, ORANGE);
    text(info.name, 428, y, '700 16px Poppins');
    text(info.type, 610, y, '700 16px Poppins', MUTED);
    text(`${Math.round(info.at)}s`, 730, y, '700 16px Poppins', INK, 'right');
    text(`+${info.points} ×${info.combo}`, 880, y, '800 16px Poppins', GOLD, 'right');
  }
  y += 34;
  text(`room ${S.roomScore} · mistakes ${S.mistakes} · best combo ×${S.bestCombo}`, 640, y, '700 16px Poppins', MUTED, 'center');
  text(last ? `TOTAL ${S.score} · ${S.totalStars}★ of 9` : `score so far ${S.score}`, 640, y + 28, '800 22px Poppins', INK, 'center');
  button(last ? 'again' : 'next', 520, 410, 240, 38, () => {
    rr(520, 410, 240, 38, 19); ctx.fillStyle = GREEN; ctx.fill();
    text(last ? 'PLAY AGAIN' : `NEXT: ${SCENES[S.room + 1].name.replace('The ', '').toUpperCase()}`, 640, 436, '800 18px Poppins', PAPER, 'center');
  });
}

function draw(now) {
  buttons.length = 0;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const shakeAge = (now - S.shake) / 1000;
  ctx.save();
  if (!SHOT && shakeAge < .25) ctx.translate(Math.sin(now / 18) * 3 * (1 - shakeAge * 4), 0);
  if (S.screen === 'menu') { if (S.round) drawMenu(); }
  else if (S.screen === 'settle') drawSettle();
  else {
    drawHeader(now);
    drawPanel(0, now); drawPanel(1, now);
    drawLens(); drawFx(now);
    button('lens', 16, 456, 150, 22, () => {
      rr(16, 456, 150, 22, 11); ctx.fillStyle = S.lens ? INK : PAPER; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      text(S.lens ? 'LENS ON (Z)' : 'LENS (Z)', 91, 472, '800 15px Poppins', S.lens ? PAPER : INK, 'center');
    });
    button('sound', 1114, 456, 150, 22, () => {
      rr(1114, 456, 150, 22, 11); ctx.fillStyle = PAPER; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      text(muted ? 'SOUND OFF' : 'SOUND ON', 1189, 472, '800 15px Poppins', INK, 'center');
    });
    text('click either picture · a miss rings warm or cold', 640, 472, '700 15px Poppins', MUTED, 'center');
  }
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(.05, (now - S.lastTick) / 1000);
  S.lastTick = now;
  if (S.screen === 'play' && !SHOT && !S.finished) {
    S.elapsed += dt;
    if (S.timed) {
      S.timeLeft -= dt;
      if (S.timeLeft <= 0) { S.timeLeft = 0; finishRoom(); }
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
addEventListener('resize', fit); fit();

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointermove', e => {
  const p = toGame(e);
  S.mouse.panel = p.x < 640 ? 0 : 1;
  S.mouse.x = p.x - (S.mouse.panel === 0 ? PANEL.lx : PANEL.rx);
  S.mouse.y = p.y;
});
canvas.addEventListener('pointerdown', e => {
  const p = toGame(e);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id === 'timed') startGame(true);
      else if (b.id === 'relaxed') startGame(false);
      else if (b.id === 'lantern') useLantern();
      else if (b.id === 'lens') S.lens = !S.lens;
      else if (b.id === 'sound') muted = !muted;
      else if (b.id === 'next') startRoom(S.room + 1);
      else if (b.id === 'again') { S.screen = 'menu'; }
      return;
    }
  }
  if (S.screen !== 'play') return;
  for (const panel of [0, 1]) {
    const ox = panel === 0 ? PANEL.lx : PANEL.rx;
    if (p.x >= ox && p.x <= ox + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h) {
      clickPanel(panel, p.x - ox, p.y - PANEL.y);
      return;
    }
  }
});
addEventListener('keydown', e => {
  if (e.key === 'z' || e.key === 'Z') S.lens = !S.lens;
  else if (e.key === 'l' || e.key === 'L') useLantern();
  else if (e.key === 'm' || e.key === 'M') muted = !muted;
  else if (e.key.startsWith('Arrow')) {
    S.cursor.on = true;
    const step = e.shiftKey ? .02 : .055;
    if (e.key === 'ArrowLeft') S.cursor.x = Math.max(0, S.cursor.x - step);
    if (e.key === 'ArrowRight') S.cursor.x = Math.min(1, S.cursor.x + step);
    if (e.key === 'ArrowUp') S.cursor.y = Math.max(0, S.cursor.y - step * 1.6);
    if (e.key === 'ArrowDown') S.cursor.y = Math.min(1, S.cursor.y + step * 1.6);
    e.preventDefault();
  } else if (e.key === 'Tab') { S.cursor.panel = 1 - S.cursor.panel; S.cursor.on = true; e.preventDefault(); }
  else if (e.key === 'Enter' && S.screen === 'play') {
    clickPanel(S.cursor.panel, S.cursor.x * PANEL.w, S.cursor.y * PANEL.h);
  } else if (e.key === 'Enter' && S.screen === 'menu') startGame(true);
});

// ---- frozen screenshot states + self-playing autotest
function markFound(indices, combos) {
  indices.forEach((idx, k) => {
    const d = S.round.diffs[idx];
    S.found.add(idx);
    S.foundInfo.push({ name: d.name, type: d.type, at: 12 + k * 11, points: 100 * combos[k], combo: combos[k] });
  });
}
function spreadIdx() {
  const idx = S.round.diffs.map((d, i) => i).sort((a, b) => S.round.diffs[a].nx - S.round.diffs[b].nx);
  return [idx[0], idx[3], idx[6]];
}
function setupShot() {
  if (SHOT === 'combo') {
    startGame(true); S.elapsed = 54; S.timeLeft = 96;
    markFound(spreadIdx(), [3, 4, 5]);
    S.combo = 5; S.bestCombo = 5; S.score = 1450; S.roomScore = 1450;
    const d = S.round.diffs[spreadIdx()[2]], img = images[0];
    const cx = PANEL.rx + d.nx * PANEL.w, cy = PANEL.y + pyN(img, d);
    burst(cx, cy);
    addFloat(cx - 95, cy + 78, '+500  ×5', GOLD, 34);
    addFloat(PANEL.lx + px(d), PANEL.y + py(img, d) - 40, '+500  ×5', GOLD, 30);
  } else if (SHOT === 'lantern') {
    startGame(true); startRoom(1); S.score = 820; S.roomScore = 300;
    S.elapsed = 61; S.timeLeft = 74;
    markFound([0, 1], [1, 2]);
    useLantern(); S.floats = [];
    const target = S.round.diffs.find((d, i) => !S.found.has(i));
    const img = images[1];
    const mx = Math.min(PANEL.w - 30, target.nx * PANEL.w + 58);
    const my = Math.min(PANEL.h - 30, pyN(img, target) + 26);
    S.missMark = { panel: 1, x: mx, y: my, warm: .86, born: performance.now() };
    S.mistakes = 1; S.combo = 1;
  } else if (SHOT === 'lens') {
    startGame(true); startRoom(2); S.score = 1980; S.roomScore = 900;
    S.elapsed = 47; S.timeLeft = 73;
    markFound(spreadIdx(), [2, 3, 4]);
    S.combo = 4; S.bestCombo = 4;
    const target = S.round.diffs.find((d, i) => !S.found.has(i) && d.ny > .28 && d.ny < .72 && d.nx > .25 && d.nx < .8) || S.round.diffs[3], img = images[2];
    S.lens = true;
    S.mouse = { x: target.nx * PANEL.w, y: PANEL.y + pyN(img, target), panel: 1 };
    const d = S.round.diffs[spreadIdx()[2]];
    burst(PANEL.rx + d.nx * PANEL.w, PANEL.y + pyN(img, d));
    addFloat(PANEL.rx + d.nx * PANEL.w - 95, PANEL.y + pyN(img, d) + 78, '+400  ×4', GOLD, 32);
  } else if (SHOT === 'settle') {
    startGame(true); S.elapsed = 88; S.timeLeft = 62;
    markFound([0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 1, 2, 3, 4]);
    S.lanternsUsed = 1; S.lanterns = 2; S.mistakes = 1; S.bestCombo = 4;
    S.score = 1600; S.roomScore = 1600;
    finishRoom();
  } else if (SHOT === 'menu') {
    startGame(true); S.screen = 'menu';
  }
}

function autotest() {
  startGame(true);
  const log = [];
  log.push('miss=' + clickPanel(1, 8, 8));
  log.push('lantern=' + useLantern() + ' lanterns=' + S.lanterns + ' quad=' + S.lanternQuad);
  const img = images[0];
  S.round.diffs.forEach((d, i) => {
    const panel = i % 2;
    log.push(clickPanel(panel, d.nx * PANEL.w, pyN(img, d)));
  });
  if (S.finished) S.screen = 'settle'; // skip the celebration pause in self-play
  log.push(`found=${S.found.size}/7 score=${S.score} stars=${S.stars} screen=${S.screen} mistakes=${S.mistakes}`);
  const msg = 'AUTOTEST ' + log.join(' ');
  document.getElementById('status').textContent = msg;
  document.title = msg;
  window.__autotest = msg;
}

let loaded = 0;
for (const img of images) {
  const done = () => {
    if (++loaded === images.length) {
      if (SHOT) setupShot();
      else if (params.get('autotest')) autotest();
      else { startGame(true); S.screen = 'menu'; }
      requestAnimationFrame(frame);
    }
  };
  if (img.complete && img.naturalWidth) done();
  else { img.onload = done; img.onerror = done; }
}

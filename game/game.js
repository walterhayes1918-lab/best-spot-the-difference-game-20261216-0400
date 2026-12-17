// EYES OR LANTERN — six rooms, forty-two differences.
// The cat moved seven painted things in every room. Trust your eyes and
// chain finds while the combo climbs, or light the lantern and pay for
// the glow with the combo and the third star. Rules live in logic.js;
// this file is rendering, input, sound and the tour around them.
(function () {
  'use strict';
  const L = window.SpotLogic;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const SEED = parseInt(params.get('seed') || '7', 10) || 7;
  const SHOT = params.get('shot') || '';
  const PW = 621, PH = 318; // panel css size; canvases are 2x

  // ── persistent progress: stars and best finds per room ─────────────
  const store = {
    load() {
      try { return JSON.parse(localStorage.getItem('eyes-or-lantern-6') || '{}'); }
      catch (e) { return {}; }
    },
    save(p) { try { localStorage.setItem('eyes-or-lantern-6', JSON.stringify(p)); } catch (e) {} },
  };
  const progress = Object.assign({ stars: {}, found: {}, best: 0 }, store.load());

  // ── state ───────────────────────────────────────────────────────────
  const S = {
    room: 0, mode: 'timed', playing: false, frozen: !!SHOT,
    deal: null, found: [], combo: 1, score: 0, mistakes: 0,
    lanternsLeft: 3, lanternsUsed: 0, timeLeft: 0, timeTotal: 0,
    glowQuad: -1, glowUntil: 0, missFx: null, bursts: [], floaters: [],
    cursor: { x: 0.5, y: 0.5, show: false },
    lens: { on: false, x: 0.5, y: 0.5 },
    tour: {}, // roomId -> result, this tour
    muted: false, shakeUntil: 0, shakePanel: -1,
  };
  const images = L.SCENES.map((sc) => {
    const img = new Image();
    img.src = sc.img;
    return img;
  });
  let morningCanvas = null; // painting with the cat's changes applied

  // ── tiny procedural audio ───────────────────────────────────────────
  let AC = null;
  function tone(freq, dur, type, gain, when) {
    if (S.muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const t = AC.currentTime + (when || 0);
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* silence is fine */ }
  }
  const sfx = {
    find(combo) { tone(520 + combo * 90, 0.16, 'triangle', 0.1); tone(780 + combo * 90, 0.2, 'sine', 0.06, 0.05); },
    miss() { tone(150, 0.22, 'sawtooth', 0.045); },
    lantern() { [392, 523, 659].forEach((f, i) => tone(f, 0.5, 'sine', 0.05, i * 0.07)); },
    done() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.08, i * 0.11)); },
  };

  // ── painting the cat's changes (clone-patch on the real objects) ───
  function featherPatch(img, sx, sy, R, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(R * 2);
    const g = c.getContext('2d');
    draw(g, R);
    g.globalCompositeOperation = 'destination-in';
    const grad = g.createRadialGradient(R, R, R * 0.55, R, R, R);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, R * 2, R * 2);
    return c;
  }
  function buildMorning(scene, img, answers) {
    const W = img.naturalWidth, H = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const region = (cx, cy, R, filter, flip, srcScale) => featherPatch(img, cx, cy, R, (p, r) => {
      const sr = R * (srcScale || 1);
      p.save();
      if (filter) p.filter = filter;
      if (flip) { p.translate(R * 2, 0); p.scale(-1, 1); }
      p.drawImage(img, cx - sr, cy - sr, sr * 2, sr * 2, 0, 0, R * 2, R * 2);
      p.restore();
    });
    const cover = (cx, cy, R) => {
      // neighbouring texture, mirrored in from the roomier side
      const off = (cx < W / 2 ? 1 : -1) * R * 2.35;
      return featherPatch(img, cx, cy, R, (p) => {
        p.save();
        p.translate(R * 2, 0); p.scale(-1, 1);
        p.drawImage(img, cx + off - R, cy - R, R * 2, R * 2, 0, 0, R * 2, R * 2);
        p.restore();
      });
    };
    for (const a of answers) {
      const cx = a.x * W, cy = a.y * H, R = a.r * W * 1.12;
      const paste = (patch, px, py) => g.drawImage(patch, px - R, py - R);
      if (a.type === 'gone') {
        paste(cover(cx, cy, R), cx, cy);
      } else if (a.type === 'colour') {
        // warm shift only, saturation down, patch kept tight to the object:
        // a repaint, never a beacon, and no halo ring around it
        const cR = R * 0.94;
        g.drawImage(region(cx, cy, cR, `hue-rotate(${a.hue}deg) saturate(0.62) brightness(0.99)`),
          cx - cR, cy - cR);
      } else if (a.type === 'moved') {
        paste(cover(cx, cy, R), cx, cy);
        paste(region(cx, cy, R), a.altX * W, a.altY * H);
      } else if (a.type === 'resized') {
        paste(cover(cx, cy, R), cx, cy);
        paste(region(cx, cy, R, null, false, 1 / a.scale), cx, cy);
      } else if (a.type === 'flipped') {
        paste(region(cx, cy, R, null, true), cx, cy);
      }
    }
    return c;
  }

  // ── coordinates: painting fractions <-> panel pixels ───────────────
  const scene = () => L.SCENES[S.room];
  function toPanel(x, y) {
    const sc = scene();
    return [x * PW, ((y - sc.cropTop) / L.windowH(sc)) * PH];
  }
  function toPainting(px, py) {
    const sc = scene();
    return [px / PW, sc.cropTop + (py / PH) * L.windowH(sc)];
  }

  // ── rendering ───────────────────────────────────────────────────────
  const ctxL = $('cvL').getContext('2d');
  const ctxR = $('cvR').getContext('2d');
  function drawPanel(g, source, isMorning, panelIdx, now) {
    const sc = scene(), img = images[S.room];
    g.save();
    g.scale(2, 2);
    if (S.shakePanel === panelIdx && now < S.shakeUntil) {
      g.translate(Math.sin(now / 18) * 3, 0);
    }
    if (img.complete && img.naturalWidth) {
      const srcY = sc.cropTop * img.naturalHeight;
      const srcH = L.windowH(sc) * img.naturalHeight;
      g.drawImage(source, 0, srcY, img.naturalWidth, srcH, 0, 0, PW, PH);
    } else {
      g.fillStyle = '#403E3C'; g.fillRect(0, 0, PW, PH);
    }
    // lantern glow: one quarter lit, the rest gently dimmed
    if (S.glowQuad >= 0 && (S.frozen || now < S.glowUntil)) {
      const qx = (S.glowQuad % 2) * PW / 2, qy = Math.floor(S.glowQuad / 2) * PH / 2;
      g.fillStyle = 'rgba(16,15,15,0.34)';
      g.fillRect(0, 0, PW, qy); g.fillRect(0, qy + PH / 2, PW, PH / 2);
      g.fillRect(0, qy, qx, PH / 2); g.fillRect(qx + PW / 2, qy, PW / 2, PH / 2);
      const rg = g.createRadialGradient(qx + PW / 4, qy + PH / 4, 30, qx + PW / 4, qy + PH / 4, PW / 2);
      rg.addColorStop(0, 'rgba(255,196,86,0.42)');
      rg.addColorStop(1, 'rgba(255,196,86,0)');
      g.fillStyle = rg;
      g.fillRect(qx, qy, PW / 2, PH / 2);
      g.strokeStyle = 'rgba(255,214,120,0.9)'; g.lineWidth = 2.5;
      g.strokeRect(qx + 2, qy + 2, PW / 2 - 4, PH / 2 - 4);
    }
    // found rings on both pictures
    S.deal.answers.forEach((a, i) => {
      if (!S.found[i]) return;
      const [x, y] = toPanel(a.x, a.y);
      const r = Math.max(a.r * PW * 1.18, 17);
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.strokeStyle = 'rgba(255,252,240,0.95)'; g.lineWidth = 5; g.stroke();
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.strokeStyle = '#DA702C'; g.lineWidth = 3; g.stroke();
    });
    // miss ring: warm/cold information, not just punishment
    if (S.missFx && (S.frozen || now - S.missFx.t < 1400)) {
      const [x, y] = toPanel(S.missFx.x, S.missFx.y);
      const heat = { BURNING: '#D14D41', WARM: '#DA702C', COOL: '#4385BE', COLD: '#66800B' }[S.missFx.band];
      g.beginPath(); g.arc(x, y, 21, 0, 7);
      g.strokeStyle = heat; g.lineWidth = 4; g.stroke();
      g.beginPath();
      g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y + 8);
      g.moveTo(x + 8, y - 8); g.lineTo(x - 8, y + 8);
      g.strokeStyle = heat; g.lineWidth = 3.5; g.stroke();
      g.font = '800 17px Poppins, sans-serif';
      g.textAlign = 'center';
      const ly = Math.max(24, y - 32);
      g.lineWidth = 5; g.strokeStyle = 'rgba(16,15,15,0.75)';
      g.strokeText(S.missFx.band, x, ly);
      g.fillStyle = heat;
      g.fillText(S.missFx.band, x, ly);
    }
    // particle bursts + score floaters (peak frame matters)
    for (const b of S.bursts) {
      const age = S.frozen ? 260 : now - b.t;
      if (age > 700) continue;
      const [x, y] = toPanel(b.x, b.y);
      for (let k = 0; k < 14; k++) {
        const ang = (k / 14) * Math.PI * 2 + b.seed;
        const dist = 12 + (age / 700) * 44;
        g.globalAlpha = 1 - age / 700;
        g.fillStyle = k % 3 ? '#E8C547' : '#DA702C';
        g.beginPath();
        g.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 3.4, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const f of S.floaters) {
      const age = S.frozen ? 300 : now - f.t;
      if (age > 1200) continue;
      const [rawX, y] = toPanel(f.x, f.y);
      const x = Math.min(PW - 72, Math.max(72, rawX));
      const fy = Math.max(30, y - 26 - age / 22);
      g.globalAlpha = age < 800 ? 1 : 1 - (age - 800) / 400;
      g.font = '800 25px Poppins, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 6; g.strokeStyle = 'rgba(16,15,15,0.8)';
      g.strokeText(f.text, x, fy);
      g.fillStyle = '#FFFCF0';
      g.fillText(f.text, x, fy);
      g.globalAlpha = 1;
    }
    // keyboard ring
    if (S.cursor.show) {
      const [x, y] = toPanel(S.cursor.x, S.cursor.y);
      g.beginPath(); g.arc(x, y, 19, 0, 7);
      g.strokeStyle = '#FFFCF0'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(x, y, 19, 0, 7);
      g.setLineDash([5, 6]); g.strokeStyle = '#100F0F'; g.lineWidth = 1.6; g.stroke();
      g.setLineDash([]);
    }
    g.restore();
  }
  function drawLens() {
    for (const [id, cv] of [['lensL', $('cvL')], ['lensR', $('cvR')]]) {
      const el = $(id);
      if (!S.lens.on) { el.style.display = 'none'; continue; }
      const [x, y] = toPanel(S.lens.x, S.lens.y);
      el.style.display = 'block';
      el.style.left = Math.min(PW - 176, Math.max(6, x - 84)) + 'px';
      el.style.top = Math.min(PH - 176, Math.max(6, y - 84)) + 'px';
      const g = el.querySelector('canvas').getContext('2d');
      // 2x of the panel canvas, centred on the same spot in both pictures
      g.drawImage(cv, x * 2 - 84, y * 2 - 84, 168, 168, 0, 0, 336, 336);
    }
  }
  function render(now) {
    if (!S.deal) return;
    drawPanel(ctxL, images[S.room], false, 0, now);
    drawPanel(ctxR, morningCanvas || images[S.room], true, 1, now);
    drawLens();
  }

  // ── HUD ─────────────────────────────────────────────────────────────
  const starStr = (n) => '★★★'.slice(0, n) + '<span class="todo">' + '☆☆☆'.slice(n) + '</span>';
  function tourFound() {
    return L.SCENES.reduce((sum, sc) => sum + Math.min(7, progress.found[sc.id] || 0), 0);
  }
  function refreshHud() {
    const sc = scene();
    $('comboBadge').textContent = '×' + S.combo;
    $('lanternBadge').textContent = '×' + S.lanternsLeft + ' left';
    $('lanternBtn').disabled = S.lanternsLeft <= 0 || !S.playing;
    $('foundN').textContent = S.found.filter(Boolean).length;
    $('scoreLine').textContent =
      `score ${S.score} · best ${progress.best} · Z lens`;
    $('tourSub').textContent = `tour found ${tourFound()} / 42 · room ${S.room + 1} of 6 · ${sc.name}`;
    const t = Math.max(0, Math.ceil(S.timeLeft));
    const clock = $('clockT');
    clock.textContent = S.mode === 'relaxed' ? '∞' :
      Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    clock.classList.toggle('low', S.mode === 'timed' && t <= 20);
    $('clockBar').style.width =
      (S.mode === 'relaxed' ? 100 : Math.max(0, S.timeLeft / S.timeTotal * 100)) + '%';
    document.querySelectorAll('#rail .chip').forEach((chip, i) => {
      const id = L.SCENES[i].id;
      chip.className = 'chip' + (i === S.room ? ' active' : (progress.stars[id] ? ' done' : ''));
      chip.querySelector('.stars').innerHTML = starStr(progress.stars[id] || 0);
    });
  }
  function buildRailAndMenu() {
    $('rail').innerHTML = L.SCENES.map((sc, i) =>
      `<button class="chip" data-room="${i}">${sc.name}<span class="stars"></span></button>`).join('');
    $('menuRooms').innerHTML = L.SCENES.map((sc, i) =>
      `<button class="room-card" data-room="${i}">
         <div class="nm">${sc.name}</div>
         <div class="st">${starStr(progress.stars[sc.id] || 0)}</div>
         <div class="df">7 differences</div>
       </button>`).join('');
    document.querySelectorAll('[data-room]').forEach((el) => {
      el.addEventListener('click', () => startRoom(parseInt(el.dataset.room, 10)));
    });
  }

  // ── flow ────────────────────────────────────────────────────────────
  function startRoom(idx) {
    S.room = idx;
    const sc = scene();
    S.deal = L.dealRound(idx, SEED + idx * 101);
    S.found = S.deal.answers.map(() => false);
    S.combo = 1; S.score = 0; S.mistakes = 0;
    S.lanternsLeft = 3; S.lanternsUsed = 0;
    S.timeTotal = sc.time; S.timeLeft = sc.time;
    S.glowQuad = -1; S.missFx = null; S.bursts = []; S.floaters = [];
    S.lens.on = false; S.playing = true;
    const img = images[idx];
    const build = () => { morningCanvas = buildMorning(sc, img, S.deal.answers); render(performance.now()); };
    if (img.complete && img.naturalWidth) build();
    else { morningCanvas = null; img.addEventListener('load', build, { once: true }); }
    $('menu').classList.remove('open');
    $('roomDone').classList.remove('open');
    $('tourDone').classList.remove('open');
    refreshHud();
    render(performance.now());
  }
  function recordProgress() {
    const sc = scene();
    const foundCount = S.found.filter(Boolean).length;
    progress.found[sc.id] = Math.max(progress.found[sc.id] || 0, foundCount);
    store.save(progress);
  }
  function finishRoom(timedOut) {
    S.playing = false;
    const sc = scene();
    const foundCount = S.found.filter(Boolean).length;
    const stars = timedOut ? 0 : L.starsFor({
      timeLeft: S.timeLeft, timeTotal: S.timeTotal, mistakes: S.mistakes,
      lanternsUsed: S.lanternsUsed, relaxed: S.mode === 'relaxed',
    });
    if (!timedOut) {
      S.score += Math.max(0, Math.round(S.timeLeft)) * 2;
      progress.stars[sc.id] = Math.max(progress.stars[sc.id] || 0, stars);
      progress.best = Math.max(progress.best, S.score);
      const types = {};
      S.deal.answers.forEach((a) => { types[a.type] = (types[a.type] || 0) + 1; });
      S.tour[sc.id] = {
        stars, score: S.score, mistakes: S.mistakes,
        lanterns: S.lanternsUsed, types,
        seconds: Math.round(S.timeTotal - S.timeLeft),
      };
      sfx.done();
    }
    recordProgress();
    buildRailAndMenu();
    refreshHud();
    if (!timedOut && Object.keys(S.tour).length === L.SCENES.length) {
      showTourDone();
      return;
    }
    $('doneTitle').textContent = timedOut
      ? `Time — the cat keeps ${7 - foundCount}`
      : `${sc.name}, tidy again`;
    $('doneStars').innerHTML = starStr(stars);
    $('doneLine').textContent = timedOut
      ? `${foundCount} of 7 found. Replay the room, or move on — the tour remembers.`
      : `7 of 7 found · score ${S.score} · ${S.mistakes} miss${S.mistakes === 1 ? '' : 'es'}` +
        (S.lanternsUsed ? ` · lantern ×${S.lanternsUsed} capped the stars at ★★` : ' · no lantern, eyes only');
    $('doneNext').textContent = S.room >= 5 ? 'Back to room 1 →' : 'Next room →';
    $('roomDone').classList.add('open');
  }
  function showTourDone() {
    const rows = L.SCENES.map((sc) => {
      const r = S.tour[sc.id];
      return `<tr><td>${sc.name}</td><td class="st">${'★★★'.slice(0, r.stars)}${'☆☆☆'.slice(r.stars)}</td>` +
        `<td>7 / 7</td><td class="num">${r.score}</td></tr>`;
    }).join('');
    const totalScore = L.SCENES.reduce((s, sc) => s + S.tour[sc.id].score, 0);
    const totalStars = L.SCENES.reduce((s, sc) => s + S.tour[sc.id].stars, 0);
    const typeCounts = {};
    L.SCENES.forEach((sc) => Object.entries(S.tour[sc.id].types)
      .forEach(([t, n]) => { typeCounts[t] = (typeCounts[t] || 0) + n; }));
    const typeLine = Object.entries(typeCounts).map(([t, n]) => `${n} ${t}`).join(' · ');
    $('settleTable').innerHTML = rows +
      `<tr class="total"><td>6 rooms</td><td class="st">${totalStars} / 18 ★</td>` +
      `<td>42 / 42</td><td class="num">${totalScore}</td></tr>`;
    $('tourLine').textContent =
      `All 42 differences found — ${typeLine}. The cat is asleep; the house is honest again.`;
    $('tourDone').classList.add('open');
  }

  // ── the choice itself ───────────────────────────────────────────────
  function clickPainting(px, py, panelIdx) {
    if (!S.playing) return 'idle';
    const sc = scene();
    const aspect = PH / (PW * L.windowH(sc));
    const hit = L.hitTest(S.deal.answers, px, py, PW, aspect);
    if (hit >= 0 && S.found[hit]) return 'already';
    if (hit >= 0) {
      const a = S.deal.answers[hit];
      S.found[hit] = true;
      const gained = 100 * S.combo;
      S.score += gained;
      S.floaters.push({ x: a.x, y: a.y, text: `+${gained} ×${S.combo}`, t: performance.now() });
      S.bursts.push({ x: a.x, y: a.y, t: performance.now(), seed: hit * 1.7 });
      sfx.find(S.combo);
      S.combo = Math.min(5, S.combo + 1);
      recordProgress();
      refreshHud();
      if (S.found.every(Boolean)) finishRoom(false);
      return 'found';
    }
    S.mistakes++;
    S.combo = 1;
    if (S.mode === 'timed') S.timeLeft = Math.max(0, S.timeLeft - 5);
    const w = L.warmth(S.deal.answers, S.found, px, py);
    S.missFx = { x: px, y: py, band: w.band, t: performance.now() };
    S.shakePanel = panelIdx; S.shakeUntil = performance.now() + 160;
    sfx.miss();
    refreshHud();
    if (S.mode === 'timed' && S.timeLeft <= 0) finishRoom(true);
    return 'miss';
  }
  function lightLantern() {
    if (!S.playing || S.lanternsLeft <= 0) return false;
    const unfound = S.deal.answers.filter((a, i) => !S.found[i]);
    if (!unfound.length) return false;
    // glow the quarter holding the most unfound changes
    const counts = [0, 0, 0, 0];
    for (const a of unfound) {
      const [x, y] = toPanel(a.x, a.y);
      counts[(y >= PH / 2 ? 2 : 0) + (x >= PW / 2 ? 1 : 0)]++;
    }
    S.glowQuad = counts.indexOf(Math.max(...counts));
    S.glowUntil = performance.now() + 4200;
    S.lanternsLeft--;
    S.lanternsUsed++;
    S.combo = 1; // the price, paid up front and in the open
    $('lanternBtn').classList.add('lit');
    setTimeout(() => $('lanternBtn').classList.remove('lit'), S.frozen ? 0 : 4200);
    sfx.lantern();
    refreshHud();
    return true;
  }

  // ── input ───────────────────────────────────────────────────────────
  function panelClick(panelIdx) {
    return (ev) => {
      const rect = ev.currentTarget.getBoundingClientRect();
      const scale = PW / rect.width;
      const [px, py] = toPainting((ev.clientX - rect.left) * scale, (ev.clientY - rect.top) * scale);
      clickPainting(px, py, panelIdx);
      render(performance.now());
    };
  }
  $('panelL').addEventListener('click', panelClick(0));
  $('panelR').addEventListener('click', panelClick(1));
  for (const id of ['panelL', 'panelR']) {
    $(id).addEventListener('pointermove', (ev) => {
      const rect = ev.currentTarget.getBoundingClientRect();
      const scale = PW / rect.width;
      const [px, py] = toPainting((ev.clientX - rect.left) * scale, (ev.clientY - rect.top) * scale);
      S.lens.x = px; S.lens.y = py;
      S.cursor.x = px; S.cursor.y = py;
    });
  }
  $('lanternBtn').addEventListener('click', () => { lightLantern(); render(performance.now()); });
  $('eyesBtn').addEventListener('click', () => {
    // trusting your eyes is the default state; the button says so
    S.floaters.push({ x: 0.5, y: scene().cropTop + 0.3, text: `combo ×${S.combo}`, t: performance.now() });
    render(performance.now());
  });
  $('startBtn').addEventListener('click', () => {
    const next = L.SCENES.findIndex((sc) => !progress.stars[sc.id]);
    startRoom(next === -1 ? 0 : next);
  });
  $('modeTimed').addEventListener('click', () => setMode('timed'));
  $('modeRelaxed').addEventListener('click', () => setMode('relaxed'));
  function setMode(m) {
    S.mode = m;
    $('modeTimed').setAttribute('aria-pressed', m === 'timed');
    $('modeRelaxed').setAttribute('aria-pressed', m === 'relaxed');
    refreshHud();
  }
  $('doneNext').addEventListener('click', () => startRoom((S.room + 1) % 6));
  $('doneReplay').addEventListener('click', () => startRoom(S.room));
  $('doneRooms').addEventListener('click', openMenu);
  $('tourRooms').addEventListener('click', openMenu);
  $('tourAgain').addEventListener('click', () => { S.tour = {}; startRoom(0); });
  function openMenu() {
    buildRailAndMenu();
    $('roomDone').classList.remove('open');
    $('tourDone').classList.remove('open');
    $('menu').classList.add('open');
    refreshHud();
  }
  document.addEventListener('keydown', (ev) => {
    const step = 0.035;
    if (ev.key.startsWith('Arrow')) {
      S.cursor.show = true;
      if (ev.key === 'ArrowLeft') S.cursor.x = Math.max(0.02, S.cursor.x - step);
      if (ev.key === 'ArrowRight') S.cursor.x = Math.min(0.98, S.cursor.x + step);
      if (ev.key === 'ArrowUp') S.cursor.y = Math.max(0.03, S.cursor.y - step);
      if (ev.key === 'ArrowDown') S.cursor.y = Math.min(0.97, S.cursor.y + step);
      S.lens.x = S.cursor.x; S.lens.y = S.cursor.y;
      ev.preventDefault();
    } else if (ev.key === 'Enter' && S.cursor.show) {
      clickPainting(S.cursor.x, S.cursor.y, 0);
    } else if (ev.key === 'z' || ev.key === 'Z') {
      S.lens.on = !S.lens.on;
      S.lens.x = S.cursor.x; S.lens.y = S.cursor.y;
    } else if (ev.key === 'l' || ev.key === 'L') {
      lightLantern();
    } else if (ev.key === 'm' || ev.key === 'M') {
      S.muted = !S.muted;
    } else if (ev.key === 'Escape') {
      openMenu();
    }
    render(performance.now());
  });

  // ── clock ───────────────────────────────────────────────────────────
  let lastTick = performance.now();
  function loop(now) {
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    if (S.playing && !S.frozen && S.mode === 'timed' &&
        !$('menu').classList.contains('open')) {
      S.timeLeft -= dt;
      if (S.timeLeft <= 0) { S.timeLeft = 0; finishRoom(true); }
      refreshHud();
    }
    render(now);
    requestAnimationFrame(loop);
  }

  // ── verification mode: jump to any state, freeze it ────────────────
  function findN(n) {
    let done = 0;
    for (let i = 0; i < S.deal.answers.length && done < n; i++) {
      if (S.found[i]) continue;
      const a = S.deal.answers[i];
      clickPainting(a.x, a.y, done % 2);
      done++;
    }
  }
  function missNear() {
    // a plausible wrong guess: close enough to burn, verified not to
    // land inside any answer's tolerance disc before it is clicked
    const sc = scene();
    const aspect = PH / (PW * L.windowH(sc));
    const offsets = [[0.058, -0.032], [-0.058, -0.032], [0.058, 0.04],
      [-0.058, 0.04], [0, -0.07], [0.075, 0], [-0.075, 0]];
    for (const a of S.deal.answers) {
      if (S.found[S.deal.answers.indexOf(a)]) continue;
      for (const [dx, dy] of offsets) {
        const px = Math.min(0.97, Math.max(0.03, a.x + dx));
        const py = Math.min(0.95, Math.max(0.05, a.y + dy));
        if (L.hitTest(S.deal.answers, px, py, PW, aspect) !== -1) continue;
        if (L.warmth(S.deal.answers, S.found, px, py).band !== 'BURNING') continue;
        clickPainting(px, py, 1);
        return;
      }
    }
    clickPainting(0.5, 0.5, 1);
  }
  function setupShot() {
    if (SHOT === 'combo') {
      startRoom(0);
      findN(3);
      S.timeLeft = 107;
    } else if (SHOT === 'lantern') {
      startRoom(2);
      findN(2);
      missNear();
      lightLantern();
      S.timeLeft = 72;
    } else if (SHOT === 'lens') {
      startRoom(4); // pottery: a repainted vase reads clearly at 2x
      findN(2);
      // lens on a change that reads at 2x: vanished, repainted or moved,
      // away from the edges so both circles sit inside the paintings
      const a = ['colour', 'moved', 'gone']
        .map((t) => S.deal.answers.find((ans, i) => !S.found[i] &&
          ans.type === t && ans.x > 0.22 && ans.x < 0.78 && ans.y > 0.25 && ans.y < 0.8))
        .find(Boolean) ||
        S.deal.answers.find((ans, i) => !S.found[i]);
      S.lens.on = true; S.lens.x = a.x; S.lens.y = a.y;
      S.timeLeft = 118;
    } else if (SHOT === 'settle') {
      // really play the tour: a miss and a lantern in two rooms,
      // clean eyes elsewhere, then the settlement card
      for (let r = 0; r < 6; r++) {
        startRoom(r);
        if (r === 1) { missNear(); lightLantern(); }
        if (r === 4) { missNear(); }
        S.timeLeft = [96, 61, 84, 77, 58, 69][r];
        findN(7);
      }
    } else {
      startRoom(parseInt(params.get('room') || '0', 10) || 0);
      if (!params.has('room')) $('menu').classList.add('open');
    }
    // a frozen frame shows one peak moment, not every floater at once
    if (SHOT === 'settle') { S.floaters = []; S.bursts = []; }
    else { S.floaters = S.floaters.slice(-1); S.bursts = S.bursts.slice(-1); }
    refreshHud();
    render(performance.now());
  }

  // ── autotest: self-play the whole tour through the real handlers ───
  function autotest() {
    const log = [];
    const assert = (name, cond) => log.push(`${name}=${cond ? 'ok' : 'FAIL'}`);
    startRoom(0);
    const miss = clickPainting(0.5, 0.5, 0) === 'miss' ? 'miss' : clickPainting(0.03, 0.95, 0);
    assert('miss', S.mistakes >= 1 && S.combo === 1);
    assert('lantern', lightLantern() && S.lanternsLeft === 2 && S.combo === 1);
    findN(7);
    assert('room0-found', S.found.every(Boolean));
    assert('room0-stars-capped', S.tour.greenhouse && S.tour.greenhouse.stars <= 2);
    assert('room0-overlay', $('roomDone').classList.contains('open'));
    assert('progress-saved', (progress.stars.greenhouse || 0) >= 1 && progress.found.greenhouse === 7);
    // leave mid-room, come back: progress stays, the deal restarts
    startRoom(1);
    findN(3);
    openMenu();
    assert('menu-opens', $('menu').classList.contains('open'));
    startRoom(1);
    assert('reenter-resets', S.found.filter(Boolean).length === 0);
    assert('rail-keeps-stars', (progress.stars.greenhouse || 0) >= 1);
    for (let r = 1; r < 6; r++) {
      if (S.room !== r || !S.playing) startRoom(r);
      findN(7);
    }
    assert('tour-complete', Object.keys(S.tour).length === 6);
    assert('tour-42', tourFound() === 42);
    assert('settle-open', $('tourDone').classList.contains('open'));
    const out = 'AUTOTEST ' + log.join(' ') +
      ` stars=${L.SCENES.map((sc) => S.tour[sc.id].stars).join(',')}`;
    document.title = out;
    const div = document.createElement('div');
    div.id = 'testOut';
    div.textContent = out;
    document.body.appendChild(div);
  }

  // ── boot ────────────────────────────────────────────────────────────
  function fit() {
    const s = Math.min(innerWidth / 1280, innerHeight / 480);
    $('stage').style.transform = `scale(${s})`;
  }
  addEventListener('resize', fit);
  fit();
  buildRailAndMenu();
  const boot = () => {
    setupShot();
    if (params.has('autotest')) autotest();
    requestAnimationFrame(loop);
  };
  let loaded = 0;
  images.forEach((img) => {
    const done = () => { if (++loaded === images.length) boot(); };
    if (img.complete) done();
    else { img.addEventListener('load', done); img.addEventListener('error', done); }
  });
  window.__spot = { S, startRoom, clickPainting, lightLantern, findN };
})();

/* Brasafunda — cena desenhada em canvas (vila, anões, dragão, hordas) */
(function (root) {
  'use strict';
  const W = 800, H = 450, GY = 300;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (c1, c2, t) => 'rgb(' + (lerp(c1[0], c2[0], t) | 0) + ',' + (lerp(c1[1], c2[1], t) | 0) + ',' + (lerp(c1[2], c2[2], t) | 0) + ')';

  // zonas de trabalho (x min, x max)
  const ZONES = {
    lumber: [30, 180], fisher: [205, 300], gatherer: [60, 365], miner: [556, 590],
    smith: [505, 545], guard: [606, 656], clan: [330, 470]
  };
  const COLORS = {
    lumber: '#3f8f3a', fisher: '#2f7fb8', gatherer: '#b88a2f', miner: '#7a6a5a',
    smith: '#a83a2a', guard: '#8a8f99', clan: '#c06a2a'
  };

  const Scene = {
    actors: [], parts: [], texts: [], t: 0, breathT: 0, flash: 0, ghost: null,
    lastMarch: false, lastDefeatT: 0
  };

  // rochas fixas do subsolo
  const rocks = [];
  (function () { let sd = 7; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 46; i++) rocks.push({ x: r() * W, y: GY + 18 + r() * (H - GY - 20), s: 3 + r() * 7 }); })();

  /* ---------- atores ---------- */
  function syncActors(s) {
    const want = { clan: 3 };
    for (const id in s.workers) want[id] = Math.min(s.workers[id], id === 'lumber' || id === 'fisher' ? 9 : 7);
    for (const type in want) {
      const mine = Scene.actors.filter(a => a.type === type);
      for (let i = mine.length; i < want[type]; i++) {
        const z = ZONES[type];
        Scene.actors.push({ type: type, x: rnd(z[0], z[1]), tx: rnd(z[0], z[1]), wait: rnd(0, 2), ph: rnd(0, TAU), dir: 1, work: 0 });
      }
      for (let i = mine.length; i > want[type]; i--) Scene.actors.splice(Scene.actors.lastIndexOf(mine[i - 1]), 1);
    }
  }

  function updateActors(s, dt) {
    for (const a of Scene.actors) {
      const z = ZONES[a.type];
      if (a.wait > 0) { a.wait -= dt; a.work += dt; continue; }
      const d = a.tx - a.x;
      if (Math.abs(d) < 2) { a.wait = rnd(0.8, 3); a.tx = rnd(z[0], z[1]); }
      else { a.dir = d > 0 ? 1 : -1; a.x += a.dir * 26 * dt * (s.starving ? 0.6 : 1); }
    }
  }

  function spark(x, y, col, n, spd) {
    for (let i = 0; i < n; i++) Scene.parts.push({ x: x, y: y, vx: rnd(-spd, spd), vy: rnd(-spd * 1.3, -spd * 0.2), life: rnd(0.4, 0.9), max: 0.9, col: col, sz: rnd(1.5, 3) });
  }
  Scene.text = function (x, y, txt, col) { Scene.texts.push({ x: x, y: y, txt: txt, col: col || '#fff', t: 0 }); };
  Scene.onEvent = function (e) {
    if (e.type === 'breath') Scene.breathT = 2.2;
    if (e.type === 'win') { Scene.flash = 0.5; Scene.text(640, 230, e.extra && e.extra.boss ? 'VITÓRIA!' : 'Horda repelida!', '#ffd66b'); }
    if (e.type === 'lose') { Scene.lastDefeatT = 2; Scene.text(640, 230, e.extra && e.extra.dmg ? '-' + e.extra.dmg + ' vida' : 'Saqueados!', '#ff6060'); }
    if (e.type === 'pest' && e.extra) {
      const q = Scene.pestXY(e.extra, e.extra.stage);
      spark(q.x, q.y - 6, e.extra.type === 'bat' ? '#8a7aa8' : e.extra.type === 'spider' ? '#555' : '#cfe27a', 9, 70);
      Scene.text(q.x, q.y - 14, '+', '#cfe27a');
    }
    if (e.type === 'hatch') {
      Scene.flash = 1.2;
      for (let i = 0; i < 40; i++) Scene.parts.push({ x: 400 + rnd(-14, 14), y: 400 + rnd(-20, 10), vx: rnd(-170, 170), vy: -rnd(40, 220), life: rnd(0.8, 1.5), max: 1.5, col: i % 3 ? '#d2602a' : '#ffe08a', sz: rnd(2, 5) });
      Scene.text(400, 350, 'Brasa nasceu!', '#ffe08a');
    }
    if (e.type === 'grow') { Scene.flash = 0.8; for (let i = 0; i < 24; i++) spark(400 + rnd(-60, 60), 400, '#ffb040', 1, 90); Scene.text(400, 350, 'Brasa cresceu!', '#ffe08a'); }
  };

  /* ---------- desenho ---------- */
  function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function rect(c, x, y, w, h) { c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  function drawSky(c, s, day) {
    const g = c.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, mix([14, 18, 48], [80, 160, 230], day));
    g.addColorStop(1, mix([46, 38, 86], [196, 226, 242], day));
    c.fillStyle = g; c.fillRect(0, 0, W, GY);
    // astros
    const ang = (s.t / 300) * TAU;
    const sx = 400 + Math.cos(ang + 1.2 - Math.PI) * 330, sy = 250 - Math.abs(Math.sin(ang + 1.2)) * 200;
    if (day > 0.2) { c.fillStyle = 'rgba(255,230,140,' + (0.35 + day * 0.6) + ')'; ellipse(c, sx, sy, 18, 18); }
    if (day < 0.8) {
      c.fillStyle = 'rgba(255,255,255,' + (1 - day) * 0.9 + ')';
      for (let i = 0; i < 40; i++) rect(c, (i * 137) % W, (i * 53) % 190, 1.5, 1.5);
      c.fillStyle = 'rgba(235,235,255,' + (1 - day) + ')'; ellipse(c, 690, 56, 14, 14);
      c.fillStyle = 'rgba(14,18,48,' + (1 - day) * 0.9 + ')'; ellipse(c, 696, 52, 12, 12);
    }
    // nuvens
    c.fillStyle = 'rgba(255,255,255,' + (0.15 + day * 0.35) + ')';
    for (let i = 0; i < 4; i++) { const cx = ((Scene.t * (4 + i) + i * 220) % (W + 160)) - 80; ellipse(c, cx, 60 + i * 28, 46, 10); ellipse(c, cx + 20, 54 + i * 28, 30, 11); }
  }

  function drawMountains(c, day) {
    c.fillStyle = mix([34, 30, 62], [120, 140, 170], day);
    c.beginPath(); c.moveTo(0, GY); c.lineTo(0, 190); c.lineTo(90, 120); c.lineTo(170, 200); c.lineTo(260, 140); c.lineTo(360, 215); c.lineTo(470, 135); c.lineTo(580, 205); c.lineTo(690, 110); c.lineTo(800, 190); c.lineTo(800, GY); c.fill();
    c.fillStyle = mix([26, 24, 50], [84, 108, 130], day);
    c.beginPath(); c.moveTo(0, GY); c.lineTo(0, 240); c.lineTo(120, 190); c.lineTo(230, 245); c.lineTo(340, 205); c.lineTo(450, 250); c.lineTo(560, 200); c.lineTo(690, 245); c.lineTo(800, 210); c.lineTo(800, GY); c.fill();
    // picos nevados
    c.fillStyle = 'rgba(255,255,255,' + (0.25 + day * 0.5) + ')';
    [[90, 120, 14], [260, 140, 12], [470, 135, 13], [690, 110, 16]].forEach(p => { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - p[2], p[1] + p[2] * 1.4); c.lineTo(p[0] + p[2], p[1] + p[2] * 1.4); c.fill(); });
  }

  function drawGround(c, s, day) {
    c.fillStyle = mix([20, 40, 24], [74, 140, 62], day); rect(c, 0, GY - 6, W, 14);
    const g = c.createLinearGradient(0, GY + 8, 0, H);
    g.addColorStop(0, '#4a2f1f'); g.addColorStop(1, '#2a1812');
    c.fillStyle = g; c.fillRect(0, GY + 8, W, H - GY - 8);
    c.fillStyle = 'rgba(0,0,0,.25)';
    rocks.forEach(r => ellipse(c, r.x, r.y, r.s, r.s * 0.65));
    // lago (corte transversal)
    const wg = c.createLinearGradient(0, GY, 0, GY + 28);
    wg.addColorStop(0, mix([20, 50, 100], [70, 160, 220], day)); wg.addColorStop(1, mix([10, 28, 70], [30, 90, 160], day));
    c.fillStyle = wg; c.beginPath(); c.moveTo(200, GY - 2); c.lineTo(305, GY - 2); c.lineTo(300, GY + 22); c.quadraticCurveTo(252, GY + 34, 205, GY + 22); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const wx = 215 + i * 30 + Math.sin(Scene.t * 1.5 + i) * 6; c.beginPath(); c.moveTo(wx, GY + 4 + i * 4); c.lineTo(wx + 14, GY + 4 + i * 4); c.stroke(); }
    // peixinhos
    c.fillStyle = 'rgba(255,200,120,.8)';
    for (let i = 0; i < 3; i++) { const fx = 220 + ((Scene.t * 12 + i * 33) % 70), fy = GY + 12 + (i % 2) * 6; ellipse(c, fx, fy, 4, 2); }
  }

  function drawForest(c, s, day) {
    const trees = 12;
    for (let i = 0; i < trees; i++) {
      const x = 28 + i * 13 + (i * 37 % 9), h = 34 + (i * 53 % 22);
      c.fillStyle = '#4b3220'; rect(c, x - 2, GY - 12, 4, 14);
      c.fillStyle = mix([14, 44, 26], [36, 120, 54], day);
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, GY - h + k * 10); c.lineTo(x - 14 + k * 2, GY - 10 - (2 - k) * 8); c.lineTo(x + 14 - k * 2, GY - 10 - (2 - k) * 8); c.fill(); }
    }
  }

  function drawCastle(c, s, day) {
    const stage = clamp(Math.floor((s.upg.axes + s.upg.nets + s.upg.storage + s.upg.kitchen + s.upg.picks + s.upg.armor + s.upg.lair) / 6), 0, 4);
    const kh = 62 + stage * 8, th = 96 + stage * 8;
    const stone = mix([58, 52, 66], [150, 140, 130], day), dark = mix([40, 36, 50], [112, 102, 96], day);
    // casas
    const houses = clamp(1 + Math.floor(BF.population(s) / 6), 1, 3);
    for (let i = 0; i < houses; i++) {
      const hx = 312 + i * 19;
      c.fillStyle = mix([60, 38, 26], [150, 100, 64], day); rect(c, hx, GY - 22, 16, 22);
      c.fillStyle = mix([70, 22, 20], [168, 60, 44], day); c.beginPath(); c.moveTo(hx - 3, GY - 22); c.lineTo(hx + 8, GY - 33); c.lineTo(hx + 19, GY - 22); c.fill();
      c.fillStyle = day < 0.5 ? '#ffd66b' : '#2a1a10'; rect(c, hx + 5, GY - 15, 5, 6);
    }
    // corpo
    c.fillStyle = stone; rect(c, 375, GY - kh, 110, kh);
    c.fillStyle = dark; for (let i = 0; i < 7; i++) rect(c, 375 + i * 16, GY - kh - 7, 9, 7);
    [[360, 30], [470, 30]].forEach(p => {
      c.fillStyle = stone; rect(c, p[0], GY - th, p[1], th);
      c.fillStyle = dark; for (let i = 0; i < 3; i++) rect(c, p[0] + i * 11, GY - th - 7, 8, 7);
      c.fillStyle = day < 0.5 ? '#ffd66b' : '#1a1218'; rect(c, p[0] + 11, GY - th + 22, 8, 12);
      c.fillStyle = mix([70, 22, 20], [190, 70, 40], day); c.beginPath(); c.moveTo(p[0] - 3, GY - th - 7); c.lineTo(p[0] + 15, GY - th - 28); c.lineTo(p[0] + 33, GY - th - 7); c.fill();
    });
    if (stage >= 2) { c.fillStyle = stone; rect(c, 412, GY - kh - 34, 36, 34); c.fillStyle = dark; for (let i = 0; i < 3; i++) rect(c, 412 + i * 13, GY - kh - 40, 9, 6); }
    // portão
    c.fillStyle = '#2a1a10'; c.beginPath(); c.moveTo(418, GY); c.lineTo(418, GY - 24); c.quadraticCurveTo(430, GY - 40, 442, GY - 24); c.lineTo(442, GY); c.fill();
    c.fillStyle = day < 0.5 ? 'rgba(255,200,100,.9)' : '#1a1218'; rect(c, 396, GY - 44, 7, 11); rect(c, 457, GY - 44, 7, 11);
    // bandeira
    const fx = 375, fy = GY - th - 28;
    c.strokeStyle = '#3a2a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 26); c.stroke();
    c.fillStyle = '#e8702a'; c.beginPath(); c.moveTo(fx, fy - 26); c.lineTo(fx + 22 + Math.sin(Scene.t * 4) * 3, fy - 21 + Math.sin(Scene.t * 5)); c.lineTo(fx, fy - 12); c.fill();
    // fumaça da chaminé
    if (Math.random() < 0.15) Scene.parts.push({ x: 322, y: GY - 36, vx: rnd(2, 8), vy: -rnd(14, 22), life: 2, max: 2, col: 'rgba(210,210,210,', sz: 3, smoke: true });
  }

  function drawSmithyMine(c, s, day) {
    // forja
    if (s.workers.smith > 0 || BF.isUnlocked(s, 'smith')) {
      c.fillStyle = mix([46, 36, 34], [120, 100, 90], day); rect(c, 505, GY - 26, 42, 26);
      c.fillStyle = mix([60, 20, 20], [150, 54, 36], day); c.beginPath(); c.moveTo(501, GY - 26); c.lineTo(526, GY - 40); c.lineTo(551, GY - 26); c.fill();
      c.fillStyle = '#3a2e2a'; rect(c, 536, GY - 48, 7, 22);
      c.fillStyle = 'rgba(255,120,30,' + (0.7 + Math.sin(Scene.t * 12) * 0.2) + ')'; rect(c, 512, GY - 17, 14, 12);
      if (s.workers.smith > 0 && Math.random() < 0.2) Scene.parts.push({ x: 540, y: GY - 50, vx: rnd(-2, 6), vy: -rnd(16, 26), life: 2.2, max: 2.2, col: 'rgba(70,70,70,', sz: 3.5, smoke: true });
    }
    // mina
    if (BF.isUnlocked(s, 'miner')) {
      c.fillStyle = mix([40, 34, 36], [112, 98, 90], day);
      c.beginPath(); c.moveTo(548, GY); c.lineTo(556, GY - 30); c.lineTo(584, GY - 36); c.lineTo(600, GY); c.fill();
      c.fillStyle = '#120c0a'; c.beginPath(); c.moveTo(560, GY); c.lineTo(560, GY - 18); c.quadraticCurveTo(572, GY - 30, 584, GY - 18); c.lineTo(584, GY); c.fill();
      c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(558, GY); c.lineTo(558, GY - 18); c.moveTo(586, GY); c.lineTo(586, GY - 18); c.moveTo(556, GY - 18); c.lineTo(588, GY - 18); c.stroke();
    }
  }

  function drawWall(c, s, day) {
    const wl = s.upg.wall, tw = s.upg.tower;
    const h = 14 + wl * 11, stone = mix([60, 56, 64], [150, 142, 134], day), dark = mix([40, 38, 46], [108, 100, 96], day);
    if (wl > 0) {
      c.fillStyle = stone; rect(c, 606, GY - h, 56, h);
      c.fillStyle = dark; for (let r = 0; r < Math.floor(h / 10); r++) for (let k = 0; k < 4; k++) rect(c, 608 + k * 14 + (r % 2 ? 6 : 0), GY - h + 4 + r * 10, 9, 1);
      for (let i = 0; i < 5; i++) rect(c, 606 + i * 12, GY - h - 6, 8, 6);
    } else { c.fillStyle = '#4a3220'; for (let i = 0; i < 6; i++) rect(c, 614 + i * 8, GY - 12, 4, 12); }   // cerca de madeira
    // torres
    const tc = clamp(tw, 0, 3);
    for (let i = 0; i < tc; i++) {
      const tx = 602 + i * 24, th = h + 12 + tw * 2;
      c.fillStyle = stone; rect(c, tx, GY - th, 16, th - h + 6);
      c.fillStyle = dark; rect(c, tx - 2, GY - th - 5, 20, 5);
      c.fillStyle = '#2a1a10'; rect(c, tx + 6, GY - th + 4, 4, 7);
    }
    ZONES.guard.y = GY - h;
  }

  function drawDwarf(c, a, s, day) {
    const bob = a.wait > 0 ? 0 : Math.abs(Math.sin(Scene.t * 8 + a.ph)) * 2;
    let y = GY - 1 - bob;
    if (a.type === 'guard') y = (s.upg.wall > 0 ? GY - (14 + s.upg.wall * 11) : GY) - 1 - bob;
    if (a.type === 'fisher') y = GY - 1;
    const x = a.x, col = COLORS[a.type] || '#999';
    c.fillStyle = 'rgba(0,0,0,.25)'; ellipse(c, x, y + 1, 5, 1.5);
    c.fillStyle = col; rect(c, x - 3, y - 9, 6, 8);                 // corpo
    c.fillStyle = '#e2b58a'; ellipse(c, x, y - 12, 3.2, 3.2);        // cabeça
    c.fillStyle = a.type === 'clan' ? '#c9c9c9' : '#c0602a'; c.beginPath(); c.moveTo(x - 3.5, y - 11); c.lineTo(x + 3.5, y - 11); c.lineTo(x + 2, y - 5); c.lineTo(x - 2, y - 5); c.fill(); // barba
    c.fillStyle = col; rect(c, x - 4, y - 16, 8, 3);                 // capuz
    const t = a.wait > 0 ? Math.sin(a.work * 9 + a.ph) : 0;           // movimento da ferramenta
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.5; c.beginPath();
    if (a.type === 'lumber') { c.moveTo(x + 3 * a.dir, y - 8); c.lineTo(x + (8 + t * 2) * a.dir, y - 14 + t * 3); c.stroke(); c.fillStyle = '#ccc'; rect(c, x + (7 + t * 2) * a.dir, y - 16 + t * 3, 3, 4); if (a.wait > 0 && Math.random() < 0.03) { Scene.text(a.x, y - 22, '+', '#c89a60'); spark(x + 9 * a.dir, y - 8, '#c89a60', 2, 20); } }
    else if (a.type === 'fisher') { c.moveTo(x + 3, y - 10); c.lineTo(x + 12, y - 20); c.lineTo(x + 12, y - 4 + t * 2); c.stroke(); }
    else if (a.type === 'miner') { c.moveTo(x - 3, y - 8); c.lineTo(x + 7 * a.dir, y - 14 + t * 3); c.stroke(); if (a.wait > 0 && Math.random() < 0.05) spark(x + 8 * a.dir, y - 8, '#e6e0c0', 2, 24); }
    else if (a.type === 'smith') { c.moveTo(x + 3, y - 8); c.lineTo(x + 8, y - 15 + t * 4); c.stroke(); if (a.wait > 0 && t > 0.95) spark(x + 8, y - 6, '#ffb040', 3, 40); }
    else if (a.type === 'guard') { c.moveTo(x + 4 * a.dir, y - 2); c.lineTo(x + 4 * a.dir, y - 20); c.stroke(); c.fillStyle = '#b0b8c8'; rect(c, x + 3 * a.dir - 1, y - 22, 3, 4); c.fillStyle = '#5a6a8a'; rect(c, x - 6 * a.dir - 2, y - 10, 5, 7); }
    else if (a.type === 'gatherer') { c.fillStyle = '#8a5a2a'; rect(c, x - 2 * a.dir - 2, y - 8, 5, 5); }
    if (s.starving && Math.random() < 0.004) Scene.text(x, y - 24, '🍖?', '#fff');
  }

  /* ---------- Caverna: ovo, Brasa em cada fase e bichos ---------- */
  const REACH = [30, 66, 90, 115];
  const DNAME = ['Ovo de Brasa', 'Brasa (Filhote)', 'Brasa (Jovem)', 'Brasa (Adulta)'];
  const KSCALE = [0, 0.38, 0.62, 1], KSY = [0, 0.66, 0.84, 1];   // largura e altura: o filhote é mais redondo
  const FLOOR = 430;

  Scene.pestXY = function (p, stage) {
    const reach = REACH[stage || 0];
    const xa = p.side < 0 ? 400 - reach : 400 + reach, x0 = p.side < 0 ? 150 : 690;
    return { x: x0 + (xa - x0) * p.p, y: p.type === 'bat' ? 398 + Math.sin(Scene.t * 5 + p.id) * 8 : FLOOR };
  };
  Scene.pickPest = function (s, gx, gy) {
    let best = null, bd = 34 * 34;
    for (const p of s.cave.pests) {
      const q = Scene.pestXY(p, s.dragon.stage), d = (q.x - gx) * (q.x - gx) + (q.y - gy) * (q.y - gy);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };
  Scene.discovered = function (s) {
    return s.ch >= 3 || s.done || s.dragon.stage > 0 || (s.ch === 2 && !!s.dialog && s.dialog.then === 'outro');
  };

  function zig(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }

  function drawChamber(c, s, disc) {
    const cg = c.createRadialGradient(400, 395, 20, 400, 392, 280);
    cg.addColorStop(0, 'rgba(255,110,30,.55)'); cg.addColorStop(0.55, 'rgba(120,30,10,.55)'); cg.addColorStop(1, 'rgba(10,4,4,.0)');
    c.fillStyle = '#140808'; c.beginPath(); c.moveTo(130, 412); c.quadraticCurveTo(150, 336, 400, 330); c.quadraticCurveTo(690, 336, 700, 412); c.quadraticCurveTo(690, 446, 400, 448); c.quadraticCurveTo(150, 446, 130, 412); c.fill();
    if (disc) { c.fillStyle = cg; c.fillRect(100, 320, 640, 130); }
    else { c.fillStyle = 'rgba(255,100,30,' + (0.12 + Math.sin(Scene.t * 1.2) * 0.05) + ')'; ellipse(c, 400, 404, 150, 40); }
    c.fillStyle = 'rgba(255,120,40,.18)'; c.beginPath(); c.moveTo(398, 332); c.lineTo(420, 332); c.lineTo(414, GY + 8); c.lineTo(404, GY + 8); c.fill();
    if (disc && s.cave.on) {   // buracos por onde os bichos entram
      [150, 690].forEach(x => { c.fillStyle = '#050202'; ellipse(c, x, 436, 16, 8); c.strokeStyle = '#4a2a1a'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, 436, 16, 8, 0, Math.PI, TAU); c.stroke(); });
    }
  }

  function drawEgg(c, s) {
    const d = s.dragon, inc = d.inc / 100, t = Scene.t;
    const g = c.createRadialGradient(400, 404, 6, 400, 404, 95);
    g.addColorStop(0, 'rgba(255,170,70,' + (0.22 + inc * 0.45) + ')'); g.addColorStop(1, 'rgba(255,100,30,0)');
    c.fillStyle = g; c.fillRect(300, 310, 200, 140);
    c.fillStyle = '#2a140c'; ellipse(c, 400, 438, 54, 10);
    c.fillStyle = '#4a2a18'; for (let i = 0; i < 9; i++) ellipse(c, 356 + i * 11, 435 + (i % 2) * 2, 7, 4);
    c.fillStyle = '#d8d0b8'; ellipse(c, 352, 436, 5, 2.2); ellipse(c, 449, 437, 6, 2.4);   // ossos e cascas velhas
    c.save(); c.translate(400, 408); c.rotate(Math.sin(t * (1.5 + inc * 6)) * 0.035 * inc); const k = 1 + Math.sin(t * (2 + inc * 3)) * 0.012; c.scale(k, k);
    const eg = c.createRadialGradient(-8, -14, 4, 0, 0, 40);
    eg.addColorStop(0, '#ffc98a'); eg.addColorStop(0.5, '#d2602a'); eg.addColorStop(1, '#7a2410');
    c.fillStyle = eg; c.beginPath(); c.moveTo(0, -36); c.bezierCurveTo(26, -34, 28, 6, 24, 18); c.bezierCurveTo(20, 34, -20, 34, -24, 18); c.bezierCurveTo(-28, 6, -26, -34, 0, -36); c.fill();
    c.fillStyle = 'rgba(80,20,8,.35)';
    [[-10, -6, 4], [8, 4, 5], [-4, 16, 3.5], [12, -16, 3], [-14, 10, 3]].forEach(q => ellipse(c, q[0], q[1], q[2], q[2] * 0.8));
    c.strokeStyle = 'rgba(255,240,170,.95)'; c.lineWidth = 1.6; c.lineJoin = 'round';
    if (inc > 0.30) zig(c, [[-3, -34], [2, -26], [-3, -19], [3, -12]]);
    if (inc > 0.60) zig(c, [[10, -18], [4, -8], [11, 0], [6, 9]]);
    if (inc > 0.85) { zig(c, [[-14, -2], [-7, 4], [-13, 12], [-6, 20]]); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,220,120,' + (0.25 + Math.sin(t * 9) * 0.1) + ')'; ellipse(c, 0, 0, 22, 30); }
    c.restore();
    if (Scene.lastDefeatT > 0 && Math.sin(t * 40) > 0) { c.fillStyle = 'rgba(255,60,40,.35)'; ellipse(c, 400, 406, 28, 36); }
  }

  function drawDragonSprite(c, s, st) {
    const t = Scene.t, br = 1 + Math.sin(t * 1.3) * (st === 3 ? 0.035 : 0.05), k = KSCALE[st], ky = KSY[st];
    const ce = st === 1 ? 2.3 : st === 2 ? 1.5 : 1;          // olhos maiores nos mais novos (mais fofos)
    const hy = 394;
    c.save();
    if (st === 3) { c.translate(0, 424); c.scale(1, br); c.translate(0, -424); }
    else { c.translate(400, 430); c.scale(k, ky * br); c.translate(-448, -424); }
    c.strokeStyle = '#8a1f12'; c.lineCap = 'round'; c.lineWidth = 20; c.beginPath(); c.moveTo(520, 408); c.bezierCurveTo(600, 420, 650, 400, 620, 372); c.stroke();
    c.lineWidth = 11; c.beginPath(); c.moveTo(620, 372); c.quadraticCurveTo(606, 356, 632, 352); c.stroke();
    const bg = c.createLinearGradient(0, 360, 0, 440); bg.addColorStop(0, st === 1 ? '#e0502a' : '#c0301a'); bg.addColorStop(1, '#7a160c');
    c.fillStyle = bg; ellipse(c, 430, 404, 118, 38);
    c.fillStyle = '#e0884a'; c.beginPath(); c.ellipse(430, 422, 100, 14, 0, 0, Math.PI); c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 12; i++) ellipse(c, 340 + i * 17, 388 + (i % 2) * 6, 5, 3);
    if (st >= 2) {   // asa
      const fl = st === 3 ? 0 : Math.sin(t * 6) * 4;
      c.fillStyle = '#6a120a'; c.beginPath(); c.moveTo(400, 372); c.lineTo(470, 336 + fl); c.lineTo(504, 380); c.lineTo(450, 392); c.fill();
    } else { c.fillStyle = '#6a120a'; c.beginPath(); c.moveTo(410, 374); c.lineTo(440, 358); c.lineTo(452, 384); c.fill(); }
    c.fillStyle = '#4a0c06'; for (let i = 0; i < 9; i++) { const sx = 350 + i * 20; c.beginPath(); c.moveTo(sx, 372 + Math.abs(i - 4) * 2); c.lineTo(sx + 5, 360 + Math.abs(i - 4) * 2); c.lineTo(sx + 10, 372 + Math.abs(i - 4) * 2); c.fill(); }
    c.fillStyle = '#b02a16'; ellipse(c, 318, hy, 44, 25);
    c.beginPath(); c.moveTo(280, hy + 2); c.lineTo(246, hy + 12); c.lineTo(250, hy + 22); c.lineTo(300, hy + 22); c.fill();
    c.fillStyle = '#e8c9a0'; c.beginPath(); c.moveTo(332, hy - 18); c.lineTo(346, hy - 36); c.lineTo(350, hy - 14); c.fill();
    c.beginPath(); c.moveTo(310, hy - 20); c.lineTo(318, hy - 38); c.lineTo(326, hy - 18); c.fill();
    c.fillStyle = '#ffd24a'; ellipse(c, 304, hy - 5, 5 * ce, 4 * ce); c.fillStyle = '#220'; rect(c, 303, hy - 8 * (ce > 1 ? 1.2 : 1), 2 * ce, 6 * ce);
    c.fillStyle = '#fff'; ellipse(c, 302, hy - 7, 1.3 * ce, 1.3 * ce);
    c.fillStyle = '#2a0a04'; rect(c, 256, hy + 9, 3, 2);
    c.restore();
  }

  function drawPest(c, p, s) {
    const q = Scene.pestXY(p, s.dragon.stage), t = Scene.t, def = BF.PESTS[p.type], dir = p.side < 0 ? 1 : -1;
    c.save(); c.translate(q.x, q.y); c.scale(dir, 1);
    if (p.type === 'larva' || p.type === 'queen') {
      const big = p.type === 'queen', r = big ? 8.5 : 5, n = big ? 5 : 4;
      c.fillStyle = 'rgba(0,0,0,.3)'; ellipse(c, -r, 1, r * 2.6, 2);
      for (let i = n - 1; i >= 0; i--) {
        const wob = Math.sin(t * 7 + i * 0.9 + p.id) * (big ? 2 : 1.4);
        c.fillStyle = big ? (i % 2 ? '#8a4ab0' : '#a566cc') : (i % 2 ? '#d9c585' : '#e6d7a0');
        ellipse(c, -i * r * 1.05, -r * 0.8 + wob * 0.4, r * (1 - i * 0.08), r * (0.92 - i * 0.07));
      }
      c.fillStyle = '#1a1010'; ellipse(c, r * 0.45, -r * 1.05, big ? 1.8 : 1.3, big ? 1.8 : 1.3);
      if (big) { c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-3, -r * 1.7); c.lineTo(-1, -r * 2.5); c.lineTo(1, -r * 1.8); c.lineTo(3, -r * 2.5); c.lineTo(5, -r * 1.7); c.fill(); }
    } else if (p.type === 'bat') {
      const f = Math.sin(t * 18 + p.id);
      c.fillStyle = '#2b2236'; ellipse(c, 0, 0, 5, 4);
      c.beginPath(); c.moveTo(-2, -1); c.lineTo(-15, -8 - f * 7); c.lineTo(-10, 3); c.fill();
      c.beginPath(); c.moveTo(2, -1); c.lineTo(15, -8 - f * 7); c.lineTo(10, 3); c.fill();
      c.fillStyle = '#ff4a4a'; ellipse(c, 2, -1, 1, 1); ellipse(c, 4, -1, 1, 1);
    } else {
      c.fillStyle = 'rgba(0,0,0,.3)'; ellipse(c, 0, 1, 9, 2);
      c.strokeStyle = '#1d1a22'; c.lineWidth = 1.3;
      for (let i = 0; i < 4; i++) { const a = Math.sin(t * 12 + i * 1.5 + p.id) * 2; c.beginPath(); c.moveTo(-1 + i * 2, -5); c.lineTo(-6 + i * 4.5, -10 - a); c.lineTo(-7 + i * 5, 0); c.stroke(); c.beginPath(); c.moveTo(-1 + i * 2, -5); c.lineTo(6 + i * 2 - 8, -10 + a); c.lineTo(-3 + i * 3 - 7, 0); c.stroke(); }
      c.fillStyle = '#1d1a22'; ellipse(c, 0, -5, 6, 5); ellipse(c, 6, -5, 3.5, 3);
      c.fillStyle = '#ff4a4a'; ellipse(c, 7, -6, 1, 1); ellipse(c, 5, -6.5, 1, 1);
    }
    c.restore();
    if (p.hp < def.hp) { c.fillStyle = 'rgba(0,0,0,.6)'; rect(c, q.x - 9, q.y - 22, 18, 3); c.fillStyle = '#e04030'; rect(c, q.x - 9, q.y - 22, 18 * clamp(p.hp / def.hp, 0, 1), 3); }
    if (s.dragon.stage <= 2) { c.strokeStyle = 'rgba(255,255,255,' + (0.14 + Math.sin(t * 5 + p.id) * 0.07) + ')'; c.lineWidth = 1.2; c.beginPath(); c.arc(q.x, q.y - 6, 17, 0, TAU); c.stroke(); }
  }

  function drawBars(c, s, st) {
    const d = s.dragon, m = BF.mults(s), hp = d.hp / m.dragonMax;
    const bw = 150, bx = 325, by = st === 3 ? 436 : 356;
    c.fillStyle = 'rgba(0,0,0,.55)'; rect(c, bx - 2, by - 2, bw + 4, 12);
    c.fillStyle = hp > 0.5 ? '#6ed06a' : hp > 0.25 ? '#e8b030' : '#e04030'; rect(c, bx, by, bw * clamp(hp, 0, 1), 8);
    c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center';
    c.fillText(DNAME[st] + '  ' + Math.ceil(d.hp) + '/' + m.dragonMax, bx + bw / 2, by + 7.5);
    if (st < 3) {
      let f, col, lab;
      if (st === 0) { f = d.inc / 100; col = '#ff9a3c'; lab = 'Calor ' + Math.floor(d.inc) + '%'; }
      else { const a = BF.STAGES[st].xp, b = BF.STAGES[st + 1].xp; f = (d.xp - a) / (b - a); col = '#6ec6f2'; lab = 'Crescimento ' + Math.floor(clamp(f, 0, 1) * 100) + '%'; }
      c.fillStyle = 'rgba(0,0,0,.55)'; rect(c, bx - 2, by - 14, bw + 4, 10);
      c.fillStyle = col; rect(c, bx, by - 13, bw * clamp(f, 0, 1), 8);
      c.fillStyle = '#fff'; c.fillText(lab, bx + bw / 2, by - 6);
    }
    c.textAlign = 'left';
  }

  function drawUnderground(c, s, day) {
    const disc = Scene.discovered(s), st = s.dragon.stage;
    drawChamber(c, s, disc);
    if (!disc) return;
    if (st === 0) drawEgg(c, s); else drawDragonSprite(c, s, st);
    if (st >= 1 && Scene.lastDefeatT > 0 && Math.sin(Scene.t * 40) > 0) { c.fillStyle = 'rgba(255,255,255,.35)'; ellipse(c, st === 3 ? 430 : 400, 404, 20 + st * 40, 14 + st * 10); }
    // bichos
    const lead = s.cave.pests.reduce((a, b) => (!a || b.p > a.p ? b : a), null);
    s.cave.pests.forEach(p => drawPest(c, p, s));
    if (lead && s.stat.taps < 3 && st <= 1 && s.mode === 'play') {
      const q = Scene.pestXY(lead, st);
      c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.globalAlpha = 0.7 + Math.sin(Scene.t * 6) * 0.3;
      c.fillText('toque!', q.x, q.y - 30); c.globalAlpha = 1; c.textAlign = 'left';
    }
    // fogo da Brasa adulta contra os bichos que se aproximam
    if (st === 3) {
      const targets = s.cave.pests.filter(p => p.p > 0.7);
      if (targets.length) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        targets.forEach(p => { const q = Scene.pestXY(p, st); c.strokeStyle = 'rgba(255,150,40,' + (0.35 + Math.random() * 0.25) + ')'; c.lineWidth = 5 + Math.random() * 3; c.beginPath(); c.moveTo(262, 408); c.lineTo(q.x, q.y - 4); c.stroke(); });
        c.restore();
      }
    } else if (st === 2 && s.cave.pests.some(p => p.p >= 1) && Math.random() < 0.3) spark(330, 404, '#ffb040', 1, 50);
    drawBars(c, s, st);
    if (st >= 1 && Math.random() < 0.05) Scene.parts.push({ x: st === 3 ? 258 : 400 + (258 - 448) * KSCALE[st], y: 408, vx: -rnd(2, 8), vy: -rnd(6, 14), life: 1.6, max: 1.6, col: 'rgba(240,160,100,', sz: 3, smoke: true });
  }

  function drawEnemies(c, s, day) {
    const mar = s.wave.march;
    if (!mar) { Scene.lastMarch = false; return; }
    const p = clamp(mar.t / mar.dur, 0, 1), front = lerp(860, 676, p);
    const n = mar.boss ? 9 : clamp(Math.ceil(mar.power / 14), 3, 18);
    for (let i = 0; i < n; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const x = front + col * 15 + row * 7 + Math.sin(Scene.t * 6 + i) * 1.2, y = GY - 1 - (row % 2) * 2;
      c.fillStyle = 'rgba(0,0,0,.25)'; ellipse(c, x, y + 1, 5, 1.5);
      c.fillStyle = mar.breath ? '#d46a2a' : '#3a3a48'; rect(c, x - 3, y - 10, 6, 9);
      c.fillStyle = '#c9a98a'; ellipse(c, x, y - 13, 3, 3);
      c.fillStyle = '#6a6a78'; rect(c, x - 4, y - 18, 8, 4);
      c.strokeStyle = '#4a3220'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 6, y - 2); c.lineTo(x - 6, y - 16); c.stroke();
      c.fillStyle = 'rgba(255,' + (140 + Math.sin(Scene.t * 14 + i) * 40 | 0) + ',40,.95)'; ellipse(c, x - 6, y - 18, 2.2, 3.4);
    }
    if (mar.boss) {
      const bx = front + 40, by = GY - 1;
      c.fillStyle = 'rgba(176,75,214,.25)'; ellipse(c, bx, by - 22, 34, 40);
      c.fillStyle = '#2a1a3a'; rect(c, bx - 11, by - 38, 22, 36);
      c.fillStyle = '#c9a98a'; ellipse(c, bx, by - 44, 7, 7);
      c.fillStyle = '#1a1020'; c.beginPath(); c.moveTo(bx - 9, by - 49); c.lineTo(bx - 5, by - 62); c.lineTo(bx, by - 52); c.lineTo(bx + 5, by - 62); c.lineTo(bx + 9, by - 49); c.fill();
      c.strokeStyle = '#7a5a2a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx + 14, by); c.lineTo(bx + 14, by - 52); c.stroke();
      c.fillStyle = '#b04bd6'; ellipse(c, bx + 14, by - 56, 5, 5);
      c.fillStyle = 'rgba(220,150,255,.5)'; ellipse(c, bx + 14, by - 56, 9 + Math.sin(Scene.t * 8) * 2, 9);
    }
    // aviso
    c.fillStyle = 'rgba(0,0,0,.45)'; rect(c, 596, 92, 196, 22);
    c.fillStyle = '#ffdca0'; c.font = 'bold 12px sans-serif'; c.fillText('⚔ Inimigos ' + mar.power + '  ×  Defesa ' + Math.round(BF.defense(s) + (mar.breath ? BF.mults(s).breathPow : 0)), 602, 107);
  }

  function drawBreath(c, s) {
    if (Scene.breathT <= 0) return;
    const k = Scene.breathT / 2.2;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const g = c.createLinearGradient(410, GY, 720, 230);
      g.addColorStop(0, 'rgba(255,230,120,' + 0.5 * k + ')'); g.addColorStop(1, 'rgba(255,60,10,0)');
      c.strokeStyle = g; c.lineWidth = 34 - i * 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(410, GY + 6); c.bezierCurveTo(440, 190, 600, 190 + i * 6, 730, 240 + Math.sin(Scene.t * 20 + i) * 6); c.stroke();
    }
    c.restore();
    for (let i = 0; i < 3; i++) Scene.parts.push({ x: 410 + rnd(0, 6), y: GY, vx: rnd(120, 260), vy: -rnd(40, 160), life: rnd(0.6, 1.1), max: 1.1, col: i % 2 ? '#ffb030' : '#ff5a1a', sz: rnd(2, 4.5) });
  }

  function drawParticles(c, dt) {
    for (let i = Scene.parts.length - 1; i >= 0; i--) {
      const p = Scene.parts[i];
      p.life -= dt; if (p.life <= 0) { Scene.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (!p.smoke) p.vy += 120 * dt;
      const a = p.life / p.max;
      if (p.smoke) { c.fillStyle = p.col + (a * 0.5) + ')'; ellipse(c, p.x, p.y, p.sz + (1 - a) * 5, p.sz + (1 - a) * 5); }
      else { c.globalAlpha = a; c.fillStyle = p.col; rect(c, p.x, p.y, p.sz, p.sz); c.globalAlpha = 1; }
    }
    for (let i = Scene.texts.length - 1; i >= 0; i--) {
      const t = Scene.texts[i]; t.t += dt;
      if (t.t > 1.4) { Scene.texts.splice(i, 1); continue; }
      c.globalAlpha = 1 - t.t / 1.4; c.fillStyle = t.col; c.font = 'bold 14px sans-serif'; c.textAlign = 'center';
      c.fillText(t.txt, t.x, t.y - t.t * 26); c.textAlign = 'left'; c.globalAlpha = 1;
    }
  }

  Scene.draw = function (c, s, dt) {
    dt = Math.min(dt || 0.016, 0.1);
    Scene.t += dt;
    if (Scene.breathT > 0) Scene.breathT -= dt;
    if (Scene.lastDefeatT > 0) Scene.lastDefeatT -= dt;
    if (Scene.flash > 0) Scene.flash -= dt;
    const dayRaw = 0.5 + 0.5 * Math.sin((s.t / 300) * TAU + 0.8);
    const day = clamp((dayRaw - 0.22) / 0.5, 0, 1);
    if (Scene._hp != null && s.dragon.hp < Scene._hp - 0.4) Scene.lastDefeatT = Math.max(Scene.lastDefeatT, 0.25);
    Scene._hp = s.dragon.hp;
    syncActors(s); updateActors(s, dt);
    c.clearRect(0, 0, W, H);
    drawSky(c, s, day); drawMountains(c, day); drawGround(c, s, day); drawForest(c, s, day);
    drawSmithyMine(c, s, day); drawCastle(c, s, day); drawWall(c, s, day);
    Scene.actors.forEach(a => drawDwarf(c, a, s, day));
    drawEnemies(c, s, day);
    drawUnderground(c, s, day);
    drawBreath(c, s);
    drawParticles(c, dt);
    if (day < 0.5) { c.fillStyle = 'rgba(10,10,40,' + (0.5 - day) * 0.35 + ')'; c.fillRect(0, 0, W, GY); }
    if (Scene.flash > 0) { c.fillStyle = 'rgba(255,230,160,' + Scene.flash * 0.4 + ')'; c.fillRect(0, 0, W, H); }
    if (s.starving) { c.fillStyle = 'rgba(160,20,10,' + (0.06 + Math.sin(Scene.t * 3) * 0.03) + ')'; c.fillRect(0, 0, W, GY); }
  };

  Scene.W = W; Scene.H = H;
  root.BFScene = Scene;
})(typeof globalThis !== 'undefined' ? globalThis : window);

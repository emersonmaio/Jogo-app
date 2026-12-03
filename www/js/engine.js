/* Brasafunda — motor do jogo (sem DOM; roda no navegador e no Node para testes) */
(function (root) {
  'use strict';
  const STORY = root.BF_STORY;

  const RES = ['wood', 'fish', 'stone', 'iron'];
  const RES_INFO = {
    wood:  { name: 'Madeira', icon: '🪵' },
    fish:  { name: 'Peixe',   icon: '🐟' },
    stone: { name: 'Pedra',   icon: '🪨' },
    iron:  { name: 'Ferro',   icon: '🔩' }
  };

  /* ---------- Trabalhadores ---------- */
  const WORKERS = {
    lumber:   { name: 'Lenhador', plural: 'Lenhadores', icon: '🪓', desc: 'Corta árvores e traz madeira.',                   cost: { wood: 12 },                        grow: 1.16, out: { wood: 0.6 } },
    fisher:   { name: 'Pescador', plural: 'Pescadores', icon: '🎣', desc: 'Pesca no lago. Mantém o clã alimentado.',          cost: { wood: 18 },                        grow: 1.16, out: { fish: 0.9 } },
    gatherer: { name: 'Coletor', plural: 'Coletores', icon: '🧺', desc: 'Junta um pouco de tudo pelo vale.',                cost: { wood: 30, fish: 10 },              grow: 1.18, out: { wood: 0.15, fish: 0.2, stone: 0.06 } },
    miner:    { name: 'Mineiro', plural: 'Mineiros', icon: '⛏️', desc: 'Extrai pedra da serra.',                           cost: { wood: 50, fish: 15 },              grow: 1.17, out: { stone: 0.45 } },
    smith:    { name: 'Ferreiro', plural: 'Ferreiros', icon: '🔨', desc: 'Transforma pedra e madeira em ferro.',             cost: { wood: 70, stone: 40 },             grow: 1.2,  smith: true },
    guard:    { name: 'Guarda', plural: 'Guardas', icon: '🛡️', desc: 'Defende a muralha. Força 6 (cresce com armaduras).', cost: { wood: 35, fish: 25, stone: 10 }, grow: 1.15 }
  };
  const WORKER_ORDER = ['lumber', 'fisher', 'gatherer', 'miner', 'smith', 'guard'];

  /* ---------- Melhorias ---------- */
  const U = (n, b, g) => Math.ceil(b * Math.pow(g, n));
  const UPGRADES = {
    axes:    { name: 'Machados Afiados',     icon: '🪓', max: 8,  desc: '+25% de madeira por nível. Mas o clã fica mais faminto (+8% de apetite).',
               cost: l => ({ wood: U(l, 40, 1.7) }) },
    nets:    { name: 'Redes de Pesca',       icon: '🕸️', max: 8,  desc: '+25% de peixe por nível.',
               cost: l => ({ wood: U(l, 50, 1.7) }) },
    storage: { name: 'Armazém',              icon: '🏚️', max: 8,  desc: '+100 de capacidade para todos os recursos.',
               cost: l => (l >= 2 ? { wood: U(l, 60, 1.6), stone: U(l, 20, 1.5) } : { wood: U(l, 60, 1.6) }) },
    kitchen: { name: 'Cozinha de Pedra',     icon: '🍲', max: 5,  desc: 'Aproveita melhor cada peixe: -7% de apetite por nível.',
               cost: l => ({ wood: U(l, 80, 1.8), stone: U(l, 30, 1.6) }) },
    picks:   { name: 'Picaretas Reforçadas', icon: '⛏️', max: 8,  desc: '+25% de pedra por nível. Apetite +8%.',
               cost: l => ({ wood: U(l, 70, 1.7), stone: U(l, 20, 1.5) }) },
    bellows: { name: 'Fole da Forja',        icon: '🔥', max: 5,  desc: '+30% de ferro por nível.',
               cost: l => ({ wood: U(l, 100, 1.7), stone: U(l, 60, 1.5), iron: 10 * l }) },
    armor:   { name: 'Armaduras',            icon: '🪖', max: 8,  desc: '+25% de força dos guardas por nível. Apetite +6%.',
               cost: l => ({ iron: U(l, 15, 1.6) }) },
    wall:    { name: 'Muralha',              icon: '🧱', max: 10, desc: '+20 de defesa por nível.',
               cost: l => ({ stone: U(l, 40, 1.55), wood: U(l, 40, 1.4) }) },
    tower:   { name: 'Torres de Besta',      icon: '🏹', max: 10, desc: '+14 de defesa por nível.',
               cost: l => ({ wood: U(l, 80, 1.5), stone: U(l, 30, 1.4), iron: U(l, 20, 1.5) }) },
    lair:    { name: 'Ninho Aquecido',       icon: '🌋', max: 5,  desc: '+25 de vida máxima de Brasa e cura 25.',
               cost: l => ({ stone: U(l, 60, 1.7), iron: U(l, 15, 1.6) }) },
    song:    { name: 'Canto da Brasa',       icon: '🎶', max: 5,  desc: 'Sopro de fogo: +25 de dano e recarga 40% mais rápida por nível.',
               cost: l => ({ fish: U(l, 80, 1.8), iron: U(l, 20, 1.6) }) }
  };
  const UPGRADE_ORDER = ['axes', 'nets', 'storage', 'kitchen', 'picks', 'bellows', 'armor', 'wall', 'tower', 'lair', 'song'];

  /* ---------- Constantes de balanceamento ---------- */
  const BASE_POP = 3;           // Berta, Ulfo e Gisa
  const EAT = 0.12;             // peixe por segundo por anão
  const FEED_COST = 40;         // peixe para cuidar do dragão
  const MARCH_TIME = 14;        // segundos de marcha da horda

  /* ---------- Utilidades ---------- */
  function ev(s, type, text, extra) { s.events.push({ type: type, text: text || '', extra: extra || null }); if (text) { s.log.push(text); if (s.log.length > 80) s.log.shift(); } }
  function level(s, id) { return s.upg[id] || 0; }
  function population(s) { let n = BASE_POP; for (const id in s.workers) n += s.workers[id]; return n; }
  function totalWorkers(s) { let n = 0; for (const id in s.workers) n += s.workers[id]; return n; }
  function chapterDef(s) { return STORY.chapters[s.ch] || null; }

  function mults(s) {
    const u = s.upg;
    return {
      wood: 1 + 0.25 * u.axes,
      fish: 1 + 0.25 * u.nets,
      stone: 1 + 0.25 * u.picks,
      iron: 1 + 0.3 * u.bellows,
      appetite: Math.max(0.5, 1 + 0.08 * u.axes + 0.08 * u.picks + 0.06 * u.armor - 0.07 * u.kitchen),
      guard: 1 + 0.25 * u.armor,
      cap: 150 + 100 * u.storage,
      dragonMax: 100 + 25 * u.lair,
      charge: 1 + 0.4 * u.song,
      breathPow: 45 + 25 * u.song
    };
  }

  function costOf(def, count) {
    const c = {};
    for (const r in def.cost) c[r] = Math.ceil(def.cost[r] * Math.pow(def.grow, count));
    return c;
  }
  function canAfford(s, cost) { for (const r in cost) if (s.res[r] + 1e-9 < cost[r]) return false; return true; }
  function pay(s, cost) { for (const r in cost) s.res[r] -= cost[r]; }
  function isUnlocked(s, id) { return s.unlocked.indexOf(id) >= 0; }

  function defense(s) {
    const m = mults(s);
    return s.workers.guard * 6 * m.guard + level(s, 'wall') * 20 + level(s, 'tower') * 14;
  }
  function enemyPower(s) {
    const base = 18 * Math.pow(1.34, s.wave.won);
    return s.wave.boss && !s.wave.bossDone ? Math.round(base * 1.7 + 80) : Math.round(base);
  }

  /* ---------- Estado inicial ---------- */
  function newState() {
    const s = {
      v: 1, mode: 'dialog', t: 0,
      res: { wood: 10, fish: 15, stone: 0, iron: 0 },
      workers: { lumber: 0, fisher: 0, gatherer: 0, miner: 0, smith: 0, guard: 0 },
      upg: { axes: 0, nets: 0, storage: 0, kitchen: 0, picks: 0, bellows: 0, armor: 0, wall: 0, tower: 0, lair: 0, song: 0 },
      unlocked: ['lumber', 'fisher', 'axes'],
      ch: -1, done: false,
      dragon: { hp: 100 },
      wave: { on: false, timer: 90, march: null, won: 0, boss: false, bossDone: false },
      breath: 0, breathUnlocked: false,
      stat: { breaths: 0, fed: 0, clicks: 0, deserted: 0, lost: 0, lostWaves: 0 },
      starving: false, starveT: 0, smithRatio: 1,
      dialog: { lines: STORY.prologue, i: 0, then: 'prologue' },
      log: [], events: [], cp: null, savedAt: Date.now()
    };
    return s;
  }

  /* ---------- Fluxo de história ---------- */
  function startIntro(s) {
    const ch = chapterDef(s);
    s.mode = 'dialog';
    s.dialog = { lines: ch.intro, i: 0, then: 'intro' };
    ev(s, 'chapter', 'Capítulo ' + ch.id + ': ' + ch.title);
  }

  function makeCheckpoint(s) {
    const copy = JSON.parse(JSON.stringify(Object.assign({}, s, { cp: null, events: [] })));
    copy.mode = 'play'; copy.dialog = null;
    s.cp = JSON.stringify(copy);
  }

  function beginPlay(s) {
    const ch = chapterDef(s);
    (ch.unlocks || []).forEach(id => { if (!isUnlocked(s, id)) s.unlocked.push(id); });
    if (ch.waves) { s.wave.on = true; s.wave.timer = 90; }
    if (ch.breath) s.breathUnlocked = true;
    if (ch.boss) { s.wave.on = true; s.wave.boss = true; s.wave.timer = 45; }
    s.mode = 'play'; s.dialog = null;
    makeCheckpoint(s);
    s.savedAt = Date.now();
  }

  function advance(s) {
    const d = s.dialog;
    if (!d) return;
    d.i++;
    if (d.i < d.lines.length) return;
    const then = d.then; s.dialog = null;
    if (then === 'prologue') { s.ch = 0; startIntro(s); }
    else if (then === 'intro') { beginPlay(s); }
    else if (then === 'outro') {
      s.ch++;
      if (s.ch >= STORY.chapters.length) {
        s.done = true; s.mode = 'dialog';
        s.dialog = { lines: STORY.epilogue, i: 0, then: 'epilogue' };
      } else startIntro(s);
    }
    else if (then === 'epilogue') {
      s.mode = 'play'; s.wave.on = true; s.wave.boss = false; s.wave.timer = 80;
      ev(s, 'info', 'Modo infinito: as hordas continuam cada vez mais fortes.');
    }
  }

  /* ---------- Metas ---------- */
  function goalState(s, g) {
    switch (g.k) {
      case 'res':    return { cur: Math.floor(s.res[g.id]), need: g.v, label: RES_INFO[g.id].name };
      case 'worker': return { cur: s.workers[g.id], need: g.v, label: g.v > 1 ? WORKERS[g.id].plural : WORKERS[g.id].name };
      case 'upg':    return { cur: s.upg[g.id], need: g.v, label: UPGRADES[g.id].name };
      case 'waves':  return { cur: s.wave.won, need: g.v, label: 'Hordas vencidas' };
      case 'stat':   return { cur: s.stat[g.id] || 0, need: g.v, label: g.id === 'breaths' ? 'Sopros de fogo usados' : g.id };
      case 'boss':   return { cur: s.wave.bossDone ? 1 : 0, need: 1, label: 'Derrotar Lorde Valdrek' };
    }
    return { cur: 0, need: 1, label: '?' };
  }
  function goals(s) {
    const ch = chapterDef(s);
    if (!ch) return [];
    return ch.goals.map(g => { const st = goalState(s, g); st.ok = st.cur >= st.need; return st; });
  }
  function checkGoals(s) {
    if (s.mode !== 'play' || s.done) return;
    const ch = chapterDef(s);
    if (!ch) return;
    if (goals(s).every(g => g.ok)) {
      s.mode = 'dialog';
      s.dialog = { lines: ch.outro, i: 0, then: 'outro' };
      ev(s, 'goal', 'Capítulo concluído: ' + ch.title);
    }
  }

  /* ---------- Cálculo de produção ---------- */
  function calc(s) {
    const m = mults(s), w = s.workers, eff = s.starving ? 0.5 : 1;
    const p = { wood: 0, fish: 0, stone: 0, iron: 0 };
    for (const id in WORKERS) {
      const d = WORKERS[id];
      if (!d.out) continue;
      for (const r in d.out) p[r] += w[id] * d.out[r] * m[r] * eff;
    }
    const pop = population(s);
    return { m: m, eff: eff, p: p, pop: pop, demand: pop * EAT * m.appetite, smithN: w.smith * eff };
  }

  function rates(s) {
    const c = calc(s), r = s.smithRatio, n = c.smithN;
    return {
      wood: c.p.wood - 0.3 * n * r,
      fish: c.p.fish - c.demand,
      stone: c.p.stone - 0.5 * n * r,
      iron: 0.25 * n * c.m.iron * r,
      demand: c.demand, pop: c.pop, mult: c.m
    };
  }

  /* ---------- Hordas ---------- */
  function spawnWave(s) {
    const power = enemyPower(s);
    s.wave.march = { t: 0, dur: MARCH_TIME, power: power, boss: s.wave.boss && !s.wave.bossDone, breath: false };
    ev(s, 'wave', s.wave.march.boss ? 'LORDE VALDREK ataca a muralha!' : 'Uma horda se aproxima da muralha! (força ' + power + ')', { boss: s.wave.march.boss });
  }

  function resolveWave(s) {
    const m = mults(s), mar = s.wave.march;
    const def = defense(s) + (mar.breath ? m.breathPow : 0);
    s.wave.march = null;
    if (def >= mar.power) {
      s.wave.won++;
      const n = s.wave.won;
      const loot = { wood: 20 + 6 * n, stone: 12 + 5 * n, iron: s.unlocked.indexOf('smith') >= 0 ? 4 + 2 * n : 0 };
      for (const r in loot) s.res[r] = Math.min(m.cap, s.res[r] + loot[r]);
      if (mar.boss) { s.wave.bossDone = true; s.wave.boss = false; }
      s.wave.timer = Math.max(70, 120 - 4 * s.wave.won);
      ev(s, 'win', 'Horda repelida! Saque: +' + loot.wood + ' madeira, +' + loot.stone + ' pedra' + (loot.iron ? ', +' + loot.iron + ' ferro' : '') + '.', { boss: mar.boss });
    } else {
      const dmg = Math.ceil((mar.power - def) * 0.9 + 5);
      s.dragon.hp = Math.max(0, s.dragon.hp - dmg);
      const lost = Math.floor(s.workers.guard * 0.2);
      s.workers.guard -= lost; s.stat.lost += lost; s.stat.lostWaves++;
      s.wave.timer = 70;
      ev(s, 'lose', 'A horda rompeu a defesa! Brasa sofreu ' + dmg + ' de dano' + (lost ? ' e ' + lost + ' guarda(s) tombaram' : '') + '.', { dmg: dmg });
      if (s.dragon.hp <= 0) { s.mode = 'over'; ev(s, 'over', 'Brasa caiu…'); }
    }
  }

  /* ---------- Passo de simulação ---------- */
  function tick(s, dt) {
    if (s.mode !== 'play') return;
    s.t += dt;
    const c = calc(s), m = c.m;

    // produção
    for (const r of RES) if (r !== 'fish') s.res[r] = Math.min(m.cap, s.res[r] + c.p[r] * dt);
    // ferreiros
    if (c.smithN > 0) {
      const needS = 0.5 * c.smithN * dt, needW = 0.3 * c.smithN * dt;
      const ironFull = 0.25 * c.smithN * m.iron * dt;
      const headroom = Math.max(0, m.cap - s.res.iron);
      const ratio = Math.max(0, Math.min(1, s.res.stone / needS, s.res.wood / needW, headroom / ironFull));
      s.res.stone -= needS * ratio; s.res.wood -= needW * ratio;
      s.res.iron = Math.min(m.cap, s.res.iron + ironFull * ratio);
      s.smithRatio = ratio;
    } else s.smithRatio = 1;

    // comida
    s.res.fish = Math.min(m.cap, s.res.fish + (c.p.fish - c.demand) * dt);
    if (s.res.fish <= 0) {
      s.res.fish = 0;
      if (c.demand > c.p.fish + 1e-9) {
        if (!s.starving) ev(s, 'hunger', 'FOME! Sem peixe, o trabalho cai pela metade.');
        s.starving = true;
      }
    } else if (s.starving && s.res.fish >= 3) { s.starving = false; s.starveT = 0; ev(s, 'info', 'A fome passou. O clã respira aliviado.'); }
    if (s.starving && !s._off) {
      s.starveT += dt;
      if (s.starveT >= 20) {
        s.starveT = 0;
        const order = ['gatherer', 'lumber', 'miner', 'smith', 'fisher', 'guard'];
        let pool = order.filter(id => s.workers[id] > 0 && id !== 'guard' && id !== 'fisher');
        if (!pool.length) pool = order.filter(id => s.workers[id] > 0);
        if (pool.length) {
          const id = pool[Math.floor(Math.random() * pool.length)];
          s.workers[id]--; s.stat.deserted++;
          ev(s, 'desert', 'Um ' + WORKERS[id].name.toLowerCase() + ' abandonou a vila por causa da fome.');
        }
      }
    }

    // dragão e sopro
    const dmax = m.dragonMax;
    if (s.dragon.hp > dmax) s.dragon.hp = dmax;
    if (s.breathUnlocked) s.breath = Math.min(100, s.breath + 1.2 * m.charge * dt);

    // hordas
    if (s.wave.on) {
      if (s.wave.march) {
        s.wave.march.t += dt;
        if (s.wave.march.t >= s.wave.march.dur) resolveWave(s);
      } else {
        s.wave.timer -= dt;
        if (s.wave.timer <= 0) spawnWave(s);
      }
    }
    checkGoals(s);
  }

  /* ---------- Ações do jogador ---------- */
  function buyWorker(s, id, n) {
    n = n || 1; let bought = 0;
    const def = WORKERS[id];
    if (!def || !isUnlocked(s, id) || s.mode !== 'play') return 0;
    for (let i = 0; i < n; i++) {
      const cost = costOf(def, s.workers[id]);
      if (!canAfford(s, cost)) break;
      pay(s, cost); s.workers[id]++; bought++;
    }
    return bought;
  }
  function upgradeCost(s, id) { const d = UPGRADES[id]; return d.cost(s.upg[id]); }
  function buyUpgrade(s, id) {
    const d = UPGRADES[id];
    if (!d || !isUnlocked(s, id) || s.mode !== 'play' || s.upg[id] >= d.max) return false;
    const cost = d.cost(s.upg[id]);
    if (!canAfford(s, cost)) return false;
    pay(s, cost); s.upg[id]++;
    if (id === 'lair') { s.dragon.hp = Math.min(mults(s).dragonMax, s.dragon.hp + 25); }
    return true;
  }
  function manual(s, r) {
    if (s.mode !== 'play') return 0;
    const m = mults(s);
    const gain = r === 'wood' ? 2 + s.upg.axes : r === 'fish' ? 2 + s.upg.nets : r === 'stone' ? 1 + Math.floor(s.upg.picks / 2) : 0;
    if (!gain) return 0;
    s.res[r] = Math.min(m.cap, s.res[r] + gain);
    s.stat.clicks++;
    return gain;
  }
  function feedDragon(s) {
    const m = mults(s);
    if (s.mode !== 'play' || s.res.fish < FEED_COST || s.dragon.hp >= m.dragonMax) return false;
    s.res.fish -= FEED_COST;
    s.dragon.hp = Math.min(m.dragonMax, s.dragon.hp + 15 + 5 * s.upg.lair);
    s.stat.fed++;
    return true;
  }
  function useBreath(s) {
    const mar = s.wave.march;
    if (s.mode !== 'play' || !s.breathUnlocked || !mar || mar.breath || s.breath < 100) return false;
    mar.breath = true; s.breath = 0; s.stat.breaths++;
    ev(s, 'breath', 'Brasa sopra fogo sobre a horda! (+' + mults(s).breathPow + ' de defesa)');
    return true;
  }

  /* ---------- Salvamento / offline / retry ---------- */
  function serialize(s) { s.savedAt = Date.now(); return JSON.stringify(Object.assign({}, s, { events: [] })); }
  function deserialize(json) {
    const s = JSON.parse(json);
    if (!s || s.v !== 1) throw new Error('save inválido');
    s.events = s.events || [];
    return s;
  }
  function offline(s, seconds) {
    if (s.mode !== 'play') return null;
    const sec = Math.min(Math.max(0, seconds), 7200);
    if (sec < 30) return null;
    const before = Object.assign({}, s.res);
    const waveOn = s.wave.on, hadMarch = s.wave.march;
    s.wave.on = false; s._off = true;
    for (let i = 0; i < sec && s.mode === 'play'; i++) tick(s, 1);
    s._off = false; s.wave.on = waveOn; s.wave.march = hadMarch;
    const gain = {};
    RES.forEach(r => { gain[r] = Math.floor(s.res[r] - before[r]); });
    return { seconds: Math.floor(sec), gain: gain };
  }
  function retry(s) {
    if (!s.cp) return null;
    const n = JSON.parse(s.cp);
    n.cp = s.cp; n.events = []; n.savedAt = Date.now();
    n.dragon.hp = Math.max(n.dragon.hp, Math.ceil(mults(n).dragonMax * 0.6));
    n.wave.march = null; n.wave.timer = Math.max(n.wave.timer, 60);
    n.mode = 'play'; n.dialog = null;
    return n;
  }
  function drainEvents(s) { const e = s.events; s.events = []; return e; }

  root.BF = {
    RES: RES, RES_INFO: RES_INFO, WORKERS: WORKERS, WORKER_ORDER: WORKER_ORDER,
    UPGRADES: UPGRADES, UPGRADE_ORDER: UPGRADE_ORDER, FEED_COST: FEED_COST, MARCH_TIME: MARCH_TIME,
    newState: newState, tick: tick, advance: advance, mults: mults, rates: rates, goals: goals,
    defense: defense, enemyPower: enemyPower, population: population, totalWorkers: totalWorkers,
    costOf: costOf, canAfford: canAfford, isUnlocked: isUnlocked, upgradeCost: upgradeCost,
    buyWorker: buyWorker, buyUpgrade: buyUpgrade, manual: manual, feedDragon: feedDragon, useBreath: useBreath,
    serialize: serialize, deserialize: deserialize, offline: offline, retry: retry, drainEvents: drainEvents,
    chapterDef: chapterDef
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BF;
})(typeof globalThis !== 'undefined' ? globalThis : window);

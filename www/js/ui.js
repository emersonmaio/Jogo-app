/* Brasafunda — interface, entrada do jogador, salvamento e áudio */
(function () {
  'use strict';
  const $ = (q, el) => (el || document).querySelector(q);
  const $$ = (q, el) => Array.from((el || document).querySelectorAll(q));
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const SAVE_KEY = 'brasafunda.save.v1';
  const SND_KEY = 'brasafunda.sound';
  const RI = BF.RES_INFO;

  let S = null;                 // estado atual
  let speed = 1, tab = 'clan', buyMult = 1;
  let inGame = false;
  let dlgKey = '', typing = null, typingFull = '', hiddenAt = 0;
  const refs = { chips: {}, workers: {}, upg: {}, def: {} };

  /* ---------- Util ---------- */
  function fmt(n) { n = Math.floor(n); return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n); }
  function rate(v) { const a = Math.abs(v); return (v >= 0.005 ? '+' : v <= -0.005 ? '−' : '') + (a < 10 ? a.toFixed(2) : a.toFixed(1)) + '/s'; }
  function clock(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function costHtml(s, cost) {
    return Object.keys(cost).filter(r => cost[r] > 0).map(r => '<i class="' + (s.res[r] + 1e-9 >= cost[r] ? '' : 'no') + '">' + RI[r].icon + ' ' + fmt(cost[r]) + '</i>').join('');
  }

  /* ---------- Áudio (WebAudio simples) ---------- */
  const Snd = {
    ctx: null, on: true,
    init() { if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } },
    tone(f, d, type, vol, slide) {
      if (!this.on || !this.ctx) return;
      try {
        const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
        o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
        g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* ignora */ }
    },
    click() { this.tone(520, 0.06, 'square', 0.03); },
    buy() { this.tone(440, 0.07, 'square', 0.04); setTimeout(() => this.tone(660, 0.09, 'square', 0.04), 70); },
    horn() { this.tone(130, 0.7, 'sawtooth', 0.07, 90); },
    win() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.06), i * 110)); },
    lose() { this.tone(180, 0.5, 'sawtooth', 0.06, 60); },
    roar() { this.tone(110, 0.9, 'sawtooth', 0.08, 40); },
    hatch() { [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'triangle', 0.06), i * 120)); },
    squash() { this.tone(240, 0.07, 'square', 0.04, 90); },
    talk() { this.tone(300 + Math.random() * 120, 0.03, 'square', 0.015); }
  };
  try { Snd.on = localStorage.getItem(SND_KEY) !== '0'; } catch (e) { /* ignora */ }

  /* ---------- Salvamento ---------- */
  function saveGame() { if (!S || !inGame) return; try { localStorage.setItem(SAVE_KEY, BF.serialize(S)); } catch (e) { /* ignora */ } }
  function loadGame() { try { const j = localStorage.getItem(SAVE_KEY); return j ? BF.deserialize(j) : null; } catch (e) { return null; } }
  function hasSave() { return !!loadGame(); }

  /* ---------- Toasts ---------- */
  function toast(text, type) {
    const box = $('#toasts'); if (!box) return;
    const t = mk('div', 'toast ' + (type || ''), text); box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, 4800);
  }

  function handleEvents() {
    BF.drainEvents(S).forEach(e => {
      BFScene.onEvent(e);
      switch (e.type) {
        case 'wave': toast('⚔ ' + e.text, 'wave'); Snd.horn(); break;
        case 'win': toast('🏆 ' + e.text, 'win'); Snd.win(); saveGame(); break;
        case 'lose': toast('💥 ' + e.text, 'lose'); Snd.lose(); break;
        case 'hunger': toast('🍖 ' + e.text, 'hunger'); Snd.lose(); break;
        case 'desert': toast('🚶 ' + e.text, 'desert'); break;
        case 'breath': toast('🔥 ' + e.text, 'breath'); Snd.roar(); break;
        case 'goal': toast('⭐ ' + e.text, 'win'); Snd.win(); break;
        case 'chapter': toast('📖 ' + e.text, ''); break;
        case 'hatch': toast('🐣 ' + e.text, 'win'); Snd.hatch(); saveGame(); break;
        case 'grow': toast('🐲 ' + e.text, 'win'); Snd.hatch(); saveGame(); break;
        case 'pest': Snd.squash(); break;
        case 'over': showGameOver(); break;
        default: if (e.text) toast(e.text, '');
      }
    });
  }

  /* ---------- HUD ---------- */
  function buildHud() {
    const box = $('#res'); box.innerHTML = '';
    BF.RES.forEach(r => {
      const c = mk('div', 'chip', RI[r].icon + '<div><b>0</b><span class="cap"></span><small></small></div>');
      box.appendChild(c); refs.chips[r] = { el: c, v: $('b', c), cap: $('.cap', c), rt: $('small', c) };
    });
    const p = mk('div', 'chip', '👥<div><b>3</b><small></small></div>'); box.appendChild(p); refs.chips.pop = { el: p, v: $('b', p), rt: $('small', p) };
  }
  function updateHud() {
    const rt = BF.rates(S), m = rt.mult;
    BF.RES.forEach(r => {
      const c = refs.chips[r];
      const show = r === 'wood' || r === 'fish' || (r === 'stone' && (BF.isUnlocked(S, 'miner') || S.res.stone >= 1)) || (r === 'iron' && (BF.isUnlocked(S, 'smith') || S.res.iron >= 1));
      c.el.hidden = !show; if (!show) return;
      c.v.textContent = fmt(S.res[r]);
      c.cap.textContent = '/' + fmt(m.cap);
      const v = rt[r];
      c.rt.innerHTML = '<span class="' + (v >= 0 ? 'pos' : 'neg') + '">' + rate(v) + '</span>';
    });
    refs.chips.fish.el.classList.toggle('warn', S.starving || (S.res.fish < 15 && rt.fish < 0));
    refs.chips.pop.v.textContent = rt.pop;
    refs.chips.pop.rt.textContent = 'come ' + rt.demand.toFixed(1) + '/s';
  }

  /* ---------- Painel: Clã ---------- */
  function prodText(id, m) {
    const d = BF.WORKERS[id];
    if (d.smith) return 'Gasta 0.5 🪨 + 0.3 🪵 → +' + (0.25 * m.iron).toFixed(2) + ' 🔩 /s';
    if (id === 'guard') return 'Defesa ' + (6 * m.guard).toFixed(1) + ' cada';
    return Object.keys(d.out).map(r => '+' + (d.out[r] * m[r]).toFixed(2) + ' ' + RI[r].icon).join(' ') + ' /s cada';
  }
  function buildClan() {
    const p = $('#p-clan'); p.innerHTML = ''; refs.workers = {};
    BF.WORKER_ORDER.forEach(id => {
      const d = BF.WORKERS[id];
      const row = mk('div', 'row', '<div class="ico">' + d.icon + '</div><div><div class="nm">' + d.name + ' <span class="n">0</span></div><div class="ds">' + d.desc + '</div><div class="ds pr"></div><div class="cost"></div></div><button class="buy">Contratar</button>');
      row.hidden = true; p.appendChild(row);
      const r = { el: row, n: $('.n', row), pr: $('.pr', row), cost: $('.cost', row), btn: $('.buy', row) };
      r.btn.addEventListener('click', () => { Snd.init(); const n = BF.buyWorker(S, id, buyMult); if (n) { Snd.buy(); BFScene.text(r.el.offsetLeft ? 100 : 100, 280, '+' + n + ' ' + d.name, '#ffd66b'); } else Snd.click(); refresh(true); });
      refs.workers[id] = r;
    });
  }
  function updateClan() {
    const m = BF.mults(S);
    BF.WORKER_ORDER.forEach(id => {
      const r = refs.workers[id], un = BF.isUnlocked(S, id);
      r.el.hidden = !un; if (!un) return;
      r.n.textContent = '×' + S.workers[id];
      r.pr.textContent = prodText(id, m);
      const cost = BF.costOf(BF.WORKERS[id], S.workers[id]);
      r.cost.innerHTML = costHtml(S, cost);
      r.btn.disabled = !BF.canAfford(S, cost) || S.mode !== 'play';
      r.btn.textContent = buyMult > 1 ? 'Contratar ' + buyMult + '×' : 'Contratar';
    });
  }

  /* ---------- Painel: Melhorias ---------- */
  function buildUpg() {
    const p = $('#p-upg'); p.innerHTML = ''; refs.upg = {};
    BF.UPGRADE_ORDER.forEach(id => {
      const d = BF.UPGRADES[id];
      const row = mk('div', 'row', '<div class="ico">' + d.icon + '</div><div><div class="nm">' + d.name + ' <span class="lv"></span></div><div class="ds">' + d.desc + '</div><div class="cost"></div></div><button class="buy">Comprar</button>');
      row.hidden = true; p.appendChild(row);
      const r = { el: row, lv: $('.lv', row), cost: $('.cost', row), btn: $('.buy', row) };
      r.btn.addEventListener('click', () => { Snd.init(); if (BF.buyUpgrade(S, id)) Snd.buy(); else Snd.click(); refresh(true); });
      refs.upg[id] = r;
    });
  }
  function updateUpg() {
    BF.UPGRADE_ORDER.forEach(id => {
      const d = BF.UPGRADES[id], r = refs.upg[id], un = BF.isUnlocked(S, id);
      r.el.hidden = !un; if (!un) return;
      const lv = S.upg[id], maxed = lv >= d.max;
      r.el.classList.toggle('maxed', maxed);
      r.lv.textContent = 'Nv ' + lv + '/' + d.max;
      if (maxed) { r.cost.innerHTML = '<i>Nível máximo</i>'; r.btn.disabled = true; r.btn.textContent = 'MÁX'; return; }
      const cost = BF.upgradeCost(S, id);
      const over = Object.keys(cost).some(k => cost[k] > BF.mults(S).cap);
      r.cost.innerHTML = costHtml(S, cost) + (over ? '<i class="no">⚠ acima da capacidade — melhore o Armazém</i>' : '');
      r.btn.disabled = !BF.canAfford(S, cost) || S.mode !== 'play';
      r.btn.textContent = 'Comprar';
    });
  }

  /* ---------- Painel: Defesa ---------- */
  function buildDef() {
    const p = $('#p-def'); p.innerHTML = '';
    const b1 = mk('div', 'box', ''), b2 = mk('div', 'box', ''), b3 = mk('div', 'box', '');
    p.appendChild(b2); p.appendChild(b1); p.appendChild(b3);
    b2.innerHTML = '<h4 class="dh">🥚 Ovo de Brasa</h4><div class="t"></div><div class="bar"><i class="hp"></i></div>' +
      '<div class="gl" style="margin-top:6px"></div><div class="bar"><i class="gr" style="background:linear-gradient(90deg,#4aa8e0,#9ae0ff)"></i></div>' +
      '<div class="btnrow"><button class="btn warm">Aquecer o ovo</button><button class="btn feed">Cuidar de Brasa</button></div>' +
      '<div class="bt" style="margin-top:8px"></div><div class="bar"><i class="br"></i></div><div class="btnrow"><button class="btn fire fb">🔥 Sopro de fogo</button></div>';
    refs.def = { b1: b1, b3: b3, b2: b2, dh: $('.dh', b2), t: $('.t', b2), hp: $('.hp', b2), gl: $('.gl', b2), gr: $('.gr', b2), warm: $('.warm', b2), feed: $('.feed', b2), bt: $('.bt', b2), br: $('.br', b2), fb: $('.fb', b2) };
    refs.def.warm.addEventListener('click', () => { Snd.init(); if (BF.warmEgg(S)) { Snd.buy(); BFScene.text(400, 360, '🔥', '#ffb040'); } else Snd.click(); refresh(true); });
    refs.def.feed.addEventListener('click', () => { Snd.init(); if (BF.feedDragon(S)) { Snd.buy(); BFScene.text(400, 360, '❤ +', '#ff8a8a'); } else Snd.click(); refresh(true); });
    refs.def.fb.addEventListener('click', () => { Snd.init(); BF.useBreath(S); handleEvents(); refresh(true); });
  }
  const STAGE_ICON = ['🥚', '🐣', '🐲', '🐉'];
  function updateDef() {
    const m = BF.mults(S), w = S.workers, d = refs.def, dr = S.dragon, st = dr.stage, ST = BF.STAGES;
    const gp = w.guard * 6 * m.guard, wp = S.upg.wall * 20, tp = S.upg.tower * 14, total = BF.defense(S);
    const pw = BF.enemyPower(S), bossNext = S.wave.boss && !S.wave.bossDone;
    const ok = total >= pw;
    d.b1.innerHTML = '<h4>🛡️ Defesa da vila</h4>' +
      'Guardas: ' + w.guard + ' × ' + (6 * m.guard).toFixed(1) + ' = <b>' + gp.toFixed(0) + '</b><br>' +
      'Muralha nv ' + S.upg.wall + ' = <b>' + wp + '</b><br>' +
      'Torres nv ' + S.upg.tower + ' = <b>' + tp + '</b><br>' +
      '<b>Total: ' + total.toFixed(0) + '</b>' + (S.breathUnlocked ? ' (+' + m.breathPow + ' com o sopro)' : '') + '<br>' +
      (S.wave.on ? 'Próxima horda' + (bossNext ? ' (<b style="color:#d98cff">Lorde Valdrek</b>)' : '') + ': força <b style="color:' + (ok ? '#6ed06a' : '#e0503c') + '">' + pw + '</b> ' + (ok ? '✔ defesa suficiente' : '⚠ reforce a defesa') + '<br><span style="color:#b9a88c">' + (st < 3 ? 'Brasa ainda é pequena: se a defesa falhar, saqueiam 30% do armazém e soltam bichos na caverna.' : 'Se a defesa falhar, Brasa sofre dano.') + '</span>' : 'As hordas ainda não começaram.');
    const disc = BFScene.discovered(S);
    d.b2.hidden = !disc;
    if (!disc) return;
    const maxhp = m.dragonMax, pests = S.cave.pests.length;
    d.dh.textContent = STAGE_ICON[st] + ' ' + (st === 0 ? 'Ovo de Brasa' : 'Brasa — ' + ST[st].name);
    d.t.textContent = (st === 0 ? 'Casca: ' : 'Vida: ') + Math.ceil(dr.hp) + ' / ' + maxhp + (S.cave.on ? ' · Bichos na caverna: ' + pests : '') + ' — se chegar a zero, a história acaba.';
    d.hp.style.width = Math.max(0, dr.hp / maxhp * 100) + '%';
    // calor / crescimento
    if (st === 0) {
      d.gl.textContent = BF.isUnlocked(S, 'smith') ? 'Calor do choco: ' + Math.floor(dr.inc) + '% — cada ferreiro (até 5) esquenta o ovo.' : 'O ovo está frio demais. Só a forja vai esquentá-lo (capítulo 5).';
      d.gr.style.width = dr.inc + '%'; d.gr.parentNode.hidden = false; d.gl.hidden = false;
    } else if (st < 3) {
      const a = ST[st].xp, b = ST[st + 1].xp, f = Math.max(0, Math.min(1, (dr.xp - a) / (b - a)));
      d.gl.textContent = 'Crescimento até ' + ST[st + 1].name + ': ' + Math.floor(f * 100) + '%' + (f >= 1 ? ' — pronta! Avance na história.' : ' — alimente-a e deixe-a vencer bichos.');
      d.gr.style.width = f * 100 + '%'; d.gr.parentNode.hidden = false; d.gl.hidden = false;
    } else { d.gl.hidden = true; d.gr.parentNode.hidden = true; }
    // botões
    d.warm.hidden = st !== 0; d.feed.hidden = st === 0;
    d.warm.disabled = !S.cave.on || S.res.wood < BF.WARM_COST || S.mode !== 'play';
    d.warm.textContent = 'Aquecer o ovo (−' + BF.WARM_COST + ' 🪵, +cura' + (BF.isUnlocked(S, 'smith') ? ', +calor' : '') + ')';
    const canGrow = st >= 1 && st < 3 && dr.xp < ST[st + 1].xp;
    d.feed.disabled = st < 1 || S.res.fish < BF.FEED_COST || (!canGrow && dr.hp >= maxhp) || S.mode !== 'play';
    d.feed.textContent = 'Alimentar Brasa (−' + BF.FEED_COST + ' 🐟, +' + (15 + 5 * S.upg.lair) + ' vida' + (canGrow ? ', +12 crescimento' : '') + ')';
    // sopro
    d.bt.hidden = d.br.parentNode.hidden = d.fb.parentNode.hidden = !(st >= 1);
    if (S.breathUnlocked) {
      d.bt.textContent = 'Sopro de fogo: ' + Math.floor(S.breath) + '% — dá +' + m.breathPow + ' de defesa durante uma horda.';
      d.br.style.width = S.breath + '%';
      d.fb.disabled = !(S.wave.march && !S.wave.march.breath && S.breath >= 100);
      d.fb.textContent = S.wave.march ? (S.breath >= 100 ? '🔥 SOPRAR AGORA!' : '🔥 Carregando…') : '🔥 Sopro (use durante a horda)';
    } else {
      d.bt.textContent = 'Brasa ainda é pequena demais para soprar fogo. Deixe-a crescer até a fase adulta.';
      d.br.style.width = '0%'; d.fb.disabled = true; d.fb.textContent = '🔒 Bloqueado';
    }
    const rt = BF.rates(S);
    d.b3.innerHTML = '<h4>🍖 Fome</h4>População: <b>' + rt.pop + '</b> · Consumo: <b>' + rt.demand.toFixed(2) + ' 🐟/s</b> (apetite ×' + m.appetite.toFixed(2) + ')<br>Saldo de peixe: <b style="color:' + (rt.fish >= 0 ? '#6ed06a' : '#e0503c') + '">' + rate(rt.fish) + '</b><br><span style="color:#b9a88c">Sem peixe, a produção cai pela metade e anões abandonam a vila.</span>';
  }

  /* ---------- Painel: Diário ---------- */
  let lastLogLen = -1;
  function updateLog() {
    if (S.log.length === lastLogLen) return; lastLogLen = S.log.length;
    const p = $('#p-log'); p.innerHTML = '';
    const hdr = mk('div', 'box', '<h4>Capítulo atual</h4>' + (BF.chapterDef(S) && !S.done ? BF.chapterDef(S).id + '. ' + BF.chapterDef(S).title : 'História concluída 🎉') + '<br><span style="color:#b9a88c">Hordas vencidas: ' + S.wave.won + '</span>');
    p.appendChild(hdr);
    S.log.slice().reverse().slice(0, 40).forEach(l => p.appendChild(mk('div', 'logl', l)));
  }

  /* ---------- Metas / hordas / ações rápidas ---------- */
  function updateGoal() {
    const gb = $('#goalbox'), ch = BF.chapterDef(S);
    if (S.done || !ch) { gb.innerHTML = '<div class="gt">🏆 Modo infinito</div><div class="no">Hordas vencidas: ' + S.wave.won + '</div>'; return; }
    gb.innerHTML = '<div class="gt">Cap. ' + ch.id + ' · ' + ch.title + '</div>' + BF.goals(S).map(g => '<div class="' + (g.ok ? 'ok' : 'no') + '">' + (g.ok ? '✔' : '○') + ' ' + g.label + ' ' + Math.min(g.cur, g.need) + '/' + g.need + '</div>').join('');
  }
  let waveBtn = null;
  function updateWave() {
    const wb = $('#wavebox'), w = S.wave;
    if (!w.on && !S.breathUnlocked) { wb.hidden = true; return; }
    wb.hidden = false;
    wb.classList.toggle('alert', !!w.march);
    if (!waveBtn) {
      wb.innerHTML = '<div class="wt"></div><button class="wbtn" hidden></button>';
      waveBtn = $('.wbtn', wb);
      waveBtn.addEventListener('click', () => { Snd.init(); BF.useBreath(S); handleEvents(); refresh(true); });
    }
    const wt = $('.wt', wb);
    if (w.march) wt.innerHTML = '⚔ <b>' + (w.march.boss ? 'VALDREK!' : 'HORDA!') + '</b> chega em ' + Math.ceil(w.march.dur - w.march.t) + 's';
    else if (w.on) wt.innerHTML = '⚔ Próxima horda em <b>' + clock(w.timer) + '</b>' + (S.wave.boss && !S.wave.bossDone ? ' 👑' : '');
    else wt.textContent = '';
    waveBtn.hidden = !S.breathUnlocked;
    if (S.breathUnlocked) {
      const can = !!w.march && !w.march.breath && S.breath >= 100;
      waveBtn.disabled = !can;
      waveBtn.textContent = '🔥 Sopro ' + Math.floor(S.breath) + '%';
    }
  }
  function updateQuick() {
    $('#q-stone').hidden = !BF.isUnlocked(S, 'miner');
    const dr = S.dragon, m = BF.mults(S);
    $('#q-warm').hidden = !(dr.stage === 0 && S.cave.on);
    $('#q-warm').disabled = S.res.wood < BF.WARM_COST;
    const canGrow = dr.stage >= 1 && dr.stage < 3 && dr.xp < BF.STAGES[dr.stage + 1].xp;
    $('#q-feed').hidden = !(dr.stage >= 1 && (canGrow || dr.hp < m.dragonMax));
    $('#q-feed').disabled = S.res.fish < BF.FEED_COST;
  }

  function refresh(force) {
    if (!S) return;
    updateHud(); updateGoal(); updateWave(); updateQuick();
    if (tab === 'clan') updateClan(); else if (tab === 'upg') updateUpg(); else if (tab === 'def') updateDef(); else updateLog();
    if (force) { /* nada extra */ }
  }

  /* ---------- Diálogos ---------- */
  function showDialogIfNeeded() {
    const dlg = $('#dialog');
    if (S.mode !== 'dialog' || !S.dialog) { dlg.hidden = true; dlgKey = ''; return; }
    const d = S.dialog, key = S.ch + ':' + d.then + ':' + d.i;
    dlg.hidden = false;
    if (key === dlgKey) return;
    dlgKey = key;
    const line = d.lines[d.i], sp = BF_STORY.speakers[line.who] || BF_STORY.speakers.narrador;
    $('#dlg-portrait').textContent = sp.icon; $('#dlg-portrait').style.borderColor = sp.color;
    $('#dlg-name').textContent = sp.name; $('#dlg-name').style.color = sp.color;
    typingFull = line.text; $('#dlg-text').textContent = '';
    clearInterval(typing); let i = 0;
    typing = setInterval(() => {
      i += 2; $('#dlg-text').textContent = typingFull.slice(0, i);
      if (i % 6 === 0) Snd.talk();
      if (i >= typingFull.length) { clearInterval(typing); typing = null; }
    }, 22);
    if (line.who === 'brasa') Snd.roar();
  }
  function onDialogTap() {
    Snd.init();
    if (typing) { clearInterval(typing); typing = null; $('#dlg-text').textContent = typingFull; return; }
    BF.advance(S); Snd.click(); handleEvents(); saveGame(); showDialogIfNeeded(); refresh(true);
  }

  /* ---------- Modais ---------- */
  function openModal(html) { $('#modal-box').innerHTML = html; $('#modal').hidden = false; }
  function closeModal() { $('#modal').hidden = true; }
  function showMenu() {
    openModal('<h3>Menu</h3><button class="btn" id="m-resume">▶ Continuar jogando</button><button class="btn dim" id="m-snd">' + (Snd.on ? '🔊 Som: ligado' : '🔇 Som: desligado') + '</button><button class="btn dim" id="m-save">💾 Salvar agora</button><button class="btn dim" id="m-retry">↺ Recomeçar este capítulo</button><button class="btn dim" id="m-title">🏠 Tela inicial</button>');
    $('#m-resume').onclick = closeModal;
    $('#m-snd').onclick = () => { Snd.on = !Snd.on; try { localStorage.setItem(SND_KEY, Snd.on ? '1' : '0'); } catch (e) { /* ignora */ } Snd.init(); Snd.click(); showMenu(); };
    $('#m-save').onclick = () => { saveGame(); toast('Jogo salvo.'); closeModal(); };
    $('#m-retry').onclick = () => {
      openModal('<h3>Recomeçar capítulo?</h3><p>Você volta ao estado de quando o capítulo atual começou. O progresso deste capítulo será perdido.</p><button class="btn" id="m-yes">Sim, recomeçar</button><button class="btn dim" id="m-no">Cancelar</button>');
      $('#m-no').onclick = closeModal;
      $('#m-yes').onclick = () => { const n = BF.retry(S); if (n) { S = n; saveGame(); } closeModal(); refresh(true); };
    };
    $('#m-title').onclick = () => { saveGame(); closeModal(); goTitle(); };
  }
  function showGameOver() {
    saveGame();
    openModal('<h3>🐉 Brasa caiu…</h3><p>A horda rompeu as defesas e a dragoa não resistiu. Mas os anões de Pedrafria nunca desistem de um chão que amam.</p><p style="color:#b9a88c;font-size:12px">Dica: reforce muralha, torres e guardas, mantenha o peixe alto e use o Sopro de fogo no momento certo.</p><button class="btn" id="g-retry">↺ Tentar de novo (início do capítulo)</button><button class="btn dim" id="g-title">🏠 Tela inicial</button>');
    $('#g-retry').onclick = () => { const n = BF.retry(S); if (n) { S = n; saveGame(); } closeModal(); refresh(true); };
    $('#g-title').onclick = () => { closeModal(); goTitle(); };
  }

  /* ---------- Fluxo: título / jogo ---------- */
  let demo = null;
  function goTitle() {
    inGame = false; $('#title').hidden = false; $('#btn-continue').hidden = !hasSave();
    demo = BF.newState(); demo.mode = 'play';
    demo.workers = { lumber: 6, fisher: 5, gatherer: 2, miner: 3, smith: 2, guard: 7 };
    demo.upg.wall = 5; demo.upg.tower = 3; demo.upg.axes = 3; demo.breathUnlocked = true; demo.dragon.stage = 3; demo.dragon.hp = 125;
    ['miner', 'smith', 'guard', 'wall', 'tower'].forEach(x => demo.unlocked.push(x));
    demo.t = 20;
  }
  function enterGame() {
    $('#title').hidden = true; inGame = true; dlgKey = ''; lastLogLen = -1; waveBtn = null; $('#wavebox').innerHTML = '';
    buildHud(); buildClan(); buildUpg(); buildDef(); setTab('clan');
    showDialogIfNeeded(); refresh(true);
    if (S.mode === 'over') showGameOver();
  }
  function newGame() { Snd.init(); S = BF.newState(); enterGame(); saveGame(); }
  function continueGame() {
    Snd.init(); const s = loadGame(); if (!s) { newGame(); return; }
    S = s;
    const away = (Date.now() - (S.savedAt || Date.now())) / 1000, before = Object.assign({}, S.res);
    const off = BF.offline(S, away);
    enterGame();
    if (off) {
      const g = off.gain, parts = BF.RES.filter(r => g[r] > 0).map(r => '+' + g[r] + ' ' + RI[r].icon);
      toast('Você ficou fora ' + Math.max(1, Math.round(off.seconds / 60)) + ' min. ' + (parts.join(' ') || 'A vila descansou.'));
    }
  }

  function setTab(t) {
    tab = t;
    $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    ['clan', 'upg', 'def', 'log'].forEach(k => { $('#p-' + k).hidden = k !== t; });
    $('#buymult').hidden = t !== 'clan';
    lastLogLen = -1; refresh(true);
  }

  /* ---------- Entradas ---------- */
  function bind() {
    $$('.tab').forEach(b => b.addEventListener('click', () => { Snd.init(); Snd.click(); setTab(b.dataset.tab); }));
    $$('#buymult button').forEach(b => b.addEventListener('click', () => { buyMult = +b.dataset.m; $$('#buymult button').forEach(x => x.classList.toggle('on', x === b)); Snd.click(); refresh(true); }));
    $('#btn-speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('#btn-speed').textContent = '⏩ ' + speed + '×'; Snd.init(); Snd.click(); });
    $('#btn-menu').addEventListener('click', () => { Snd.init(); showMenu(); });
    $('#dialog').addEventListener('click', onDialogTap);
    $('#btn-new').addEventListener('click', () => {
      if (hasSave()) {
        openModal('<h3>Novo jogo?</h3><p>Já existe um jogo salvo. Começar um novo apagará o progresso anterior.</p><button class="btn" id="n-yes">Apagar e começar</button><button class="btn dim" id="n-no">Cancelar</button>');
        $('#n-no').onclick = closeModal; $('#n-yes').onclick = () => { closeModal(); newGame(); };
      } else newGame();
    });
    $('#btn-continue').addEventListener('click', continueGame);
    const quick = (id, res, x, y) => $(id).addEventListener('click', () => { Snd.init(); const g = BF.manual(S, res); if (g) { BFScene.text(x, y, '+' + g, '#ffe08a'); Snd.click(); } refresh(true); });
    $('#q-warm').addEventListener('click', () => { Snd.init(); if (BF.warmEgg(S)) { Snd.buy(); BFScene.text(400, 360, '🔥', '#ffb040'); } refresh(true); });
    $('#q-feed').addEventListener('click', () => { Snd.init(); if (BF.feedDragon(S)) { Snd.buy(); BFScene.text(400, 360, '❤ +', '#ff8a8a'); } refresh(true); });
    $('#cv').addEventListener('pointerdown', ev => {
      if (!inGame || !S || S.mode !== 'play' || !S.cave.on) return;
      Snd.init();
      const r = $('#cv').getBoundingClientRect(), sc = Math.min(r.width / BFScene.W, r.height / BFScene.H);
      const gx = (ev.clientX - r.left - (r.width - BFScene.W * sc) / 2) / sc, gy = (ev.clientY - r.top - (r.height - BFScene.H * sc) / 2) / sc;
      const pest = BFScene.pickPest(S, gx, gy);
      if (!pest) return;
      const res = BF.hitPest(S, pest.id);
      if (res && !res.killed) { Snd.squash(); BFScene.text(gx, gy - 10, '💥', '#fff'); }
      handleEvents(); refresh(true);
    });
    quick('#q-wood', 'wood', 110, 270); quick('#q-fish', 'fish', 250, 285); quick('#q-stone', 'stone', 570, 270);
    document.addEventListener('visibilitychange', () => {
      if (!inGame || !S) return;
      if (document.hidden) { hiddenAt = Date.now(); saveGame(); }
      else if (hiddenAt) {
        const away = (Date.now() - hiddenAt) / 1000; hiddenAt = 0;
        const off = BF.offline(S, away);
        if (off) { const g = off.gain; toast('Bem-vindo de volta! ' + BF.RES.filter(r => g[r] > 0).map(r => '+' + g[r] + ' ' + RI[r].icon).join(' ')); }
      }
    });
    window.addEventListener('pagehide', saveGame);
    window.addEventListener('beforeunload', saveGame);
  }

  /* ---------- Canvas e laço principal ---------- */
  const cv = $('#cv'), ctx = cv.getContext('2d'), tcv = $('#title-cv'), tctx = tcv.getContext('2d');
  const SC = (window.devicePixelRatio || 1) >= 2 ? 1.5 : 1;
  [cv, tcv].forEach(c => { c.width = 800 * SC; c.height = 450 * SC; });
  ctx.scale(SC, SC); tctx.scale(SC, SC);

  let last = performance.now(), acc = 0, lastDraw = 0, lastRefresh = 0, lastSave = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (inGame && S) {
      if (S.mode === 'play') {
        acc += dt * speed; let n = 0;
        while (acc >= 0.05 && n++ < 40) { BF.tick(S, 0.05); acc -= 0.05; }
        if (acc > 1) acc = 0;
        handleEvents();
      }
      showDialogIfNeeded();
      if (now - lastRefresh > 250) { lastRefresh = now; refresh(); }
      if (now - lastSave > 10000) { lastSave = now; saveGame(); }
      if (now - lastDraw > 30) { BFScene.draw(ctx, S, (now - lastDraw) / 1000 * 1); lastDraw = now; }
    } else if (!$('#title').hidden && demo) {
      if (now - lastDraw > 30) { demo.t += (now - lastDraw) / 1000; BFScene.draw(tctx, demo, (now - lastDraw) / 1000); lastDraw = now; }
    }
    requestAnimationFrame(frame);
  }

  bind();
  goTitle();
  requestAnimationFrame(frame);

  // Hook para testes automatizados
  window.__BF_DEBUG = { get state() { return S; }, newGame: newGame };
})();

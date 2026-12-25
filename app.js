/* Hôtel des Trois Minuits — écran, doigt, bulles et animations.
 * Les règles sont dans game.js, l'histoire dans data.js, le dessin dans art.js.
 */
(function () {
  'use strict';
  var APP_VERSION = 'v1.0.0';
  const E = window.AppEngine, D = window.APP_DATA, Art = window.Art, Son = window.Son, A = window.Aventure.create(D);
  const $ = (id) => document.getElementById(id);

  E.boot({ id: 'hotel-des-trois-minuits', version: APP_VERSION, updateWhen: true, install: { snoozeDays: 7 } });

  /* ---------------------------------------------------------------- État */
  let s = null, room = '', busy = false, sel = null, reveal = false, tok = 0, tap = null, fade = 0, talker = null, peek = false;
  let started = 0, spent = 0, session = 0; // session : un script d'une partie quittée s'arrête
  const act = {}; for (const w of A.cast) act[w] = { x: 0, y: 0, dir: 1, f: 0 };
  const COLOR = { anselme: '#ffb08a', mado: '#ffb84a', fantome: '#bfe0ff', octavie: '#d8c8f0', gaspard: '#fff0c8', celestin: '#c8e8a0', lucie: '#8fd0ff', lucie76: '#7fe0d4', josiane: '#e4ec8a', pommeroy: '#f0b0d0', thierry: '#ffe07a', thierry26: '#b8c8e8', samia: '#ff9a5a' };
  const NOM = { octavie: 'Madame Octavie, 1926', gaspard: 'Gaspard, 1926', celestin: 'Célestin, 1926', lucie: 'Lucie, 1926', lucie76: 'Lucie, 1976', josiane: 'Josiane, 1976', pommeroy: 'M. Pommeroy, 1976', thierry: 'Thierry, 1976', thierry26: 'Thierry, 2026', samia: 'Samia, 2026' };
  for (const w of A.cast) NOM[w] = D.cast[w].n + ', ' + D.cast[w].an;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const typo = (t) => t.replace(/'/g, '’').replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/\.\.\./g, '…');
  const place = (r) => (r === 'cabine' ? 'cabine' : r.slice(0, -1));
  const era = (r) => (r === 'cabine' ? 0 : r === 'hallC' && s.f.ouvert ? 3 : 'ABC'.indexOf(r.slice(-1)));

  function save() {
    for (const w in act) s.pos[w] = [Math.round(act[w].x), Math.round(act[w].y)];
    spent += Date.now() - started; started = Date.now();
    E.store.save('partie', s); E.store.save('temps', spent);
  }

  /* ------------------------------------------------------------- Affichage */
  const cv = $('view'), cx = cv.getContext('2d'), stage = $('stage');
  let scale = 2, vw = 300, camX = 0, pan = null, bgKey = '', bg = null, focusX = null;
  const effects = [];
  const W = () => D.rooms[room].w;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function size() {
    if (!room) return;
    const portrait = innerHeight > innerWidth;
    const w = stage.clientWidth || innerWidth, h = portrait ? innerHeight * 0.56 : stage.clientHeight;
    if (!w || !h) return;
    scale = Math.min(h / 180, w / 200);
    vw = Math.min(W(), Math.ceil(w / scale));
    if (cv.width !== vw || cv.height !== 180) { cv.width = vw; cv.height = 180; }
    cv.style.width = vw * scale + 'px'; cv.style.height = 180 * scale + 'px';
    stage.style.height = portrait ? 180 * scale + 'px' : '';
    camX = clamp(camX, 0, W() - vw);
  }
  const offX = () => (stage.clientWidth - vw * scale) / 2;
  const toX = (x) => (x - Math.round(camX)) * scale + offX(), toY = (y) => y * scale;

  function paintBg() {
    const k = room + Object.keys(s.f).sort().join();
    if (k === bgKey) return; bgKey = k;
    bg = Art.mk(W(), 180); Art.places[place(room)].bg(Art.pen(bg.getContext('2d')), s, era(room));
  }
  const npcList = () => A.npcs(s, room);
  function drawRoom(ctx, t, x) {
    const R = Art.places[place(room)], e = era(room), p = Art.pen(ctx);
    let q = 0; for (const f of effects) if (f.shake) q = Math.round(Math.sin(t / 22) * 3 * (1 - (t - f.t) / f.d));
    ctx.setTransform(1, 0, 0, 1, -x + q, 0); ctx.drawImage(bg, 0, 0);
    if (R.anim) R.anim(p, s, e, t);
    for (const f of effects) if (!f.front && f.draw) f.draw(p, (t - f.t) / f.d, t);
    const L = npcList().map(([id, nx, ny, o]) => ({ id, x: nx, y: ny, dir: 1, o: Object.assign({ t, louche: !!s.f.gotManivelle, joie: !!s.f.etes }, o) }));
    for (const w of A.cast) if (s.room[w] === room) { const c = act[w]; L.push({ id: w, x: c.x, y: c.y + (c.dy || 0), dir: c.dir, f: c.f, o: { t, nom: !!s.f.nom } }); }
    L.sort((a, b) => a.y - b.y);
    let mid = false;
    for (const c of L) {
      if (R.mid && !mid && c.y > 113) { R.mid(p, s, e); mid = true; }
      if (c.y > 130) p.a(c.id === 'fantome' ? 0.14 : 0.32, () => p.e(c.x, c.y, c.id === 'lucie' ? 8 : 12, 2, '#08050e'));
      Art.person(ctx, c.id, c.x, c.y, c.dir, c.f || 0, talker === c.id && Math.floor(t / 130) % 2 === 0, c.o);
      if (c.id === 'fantome') p.glow(c.x, c.y - 30, 36, '#101c34', 0.4);
    }
    if (R.mid && !mid) R.mid(p, s, e);
    if (R.front) R.front(p, s, e, t);
    for (const f of effects) if (f.front) f.draw(p, (t - f.t) / f.d, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(50, now - last); last = now;
    if (!s || !room || E.screens.current() !== 'screen-play' || document.hidden) return;
    for (const w in act) move(act[w], dt, w);
    for (let i = effects.length; i--;) if (now - effects[i].t > effects[i].d) effects.splice(i, 1);
    const cible = focusX != null ? focusX : peek ? camX + vw / 2 : act[s.who].x;
    if (pan == null) camX += (clamp(cible - vw / 2, 0, W() - vw) - camX) * Math.min(1, dt / 260);
    paintBg(); drawRoom(cx, now, Math.round(camX));
    if (fade > 0) { cx.fillStyle = 'rgba(10,7,18,' + fade + ')'; cx.fillRect(0, 0, vw, 180); }
    if (!$('speech').hidden) placeSpeech();
    if (reveal) placeDots();
  }

  function move(c, dt, w) {
    if (c.tx == null) { c.f = 0; return; }
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), v = (c.fast ? 0.3 : 0.14) * dt;
    if (d <= v) { c.x = c.tx; c.y = c.ty; c.tx = null; c.f = 0; const r = c.done; c.done = null; if (r) r(true); return; }
    c.x += dx / d * v; c.y += dy / d * v; if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1;
    c.ph = (c.ph || 0) + v; const f = 1 + Math.floor(c.ph / 7) % 4; if (f !== c.f && f % 2 && w !== 'fantome') Son.play('step'); c.f = f;
  }
  function walk(w, x, y) {
    const c = act[w], t = performance.now(), twice = c.tx != null && t - c.t0 < 450; if (c.done) c.done(false);
    c.tx = clamp(x, 14, W() - 14); c.ty = clamp(y, 144, 172); c.fast = twice; c.t0 = t; pan = null; // deux appuis : on court
    return new Promise((r) => { c.done = r; });
  }

  /* ---------------------------------------------------------------- Bulles */
  let speechX = null, speechY = 0;
  const HAUT = { lucie: 46, thierry: 46, pommeroy: 60, gaspard: 76, fantome: 72, celestin: 66 };
  function head(who) {
    if (act[who]) return s.room[who] === room ? [act[who].x, act[who].y - (HAUT[who] || 64)] : null;
    const n = npcList().find((q) => q[0] === who);
    return n ? [n[1], n[2] - (HAUT[who] || 68)] : null;
  }
  function placeSpeech() {
    const el = $('speech'), w = el.offsetWidth, h = el.offsetHeight, sw = stage.clientWidth, sh = stage.clientHeight;
    if (speechX == null) { el.style.left = (sw - w) / 2 + 'px'; el.style.top = (peek ? sh - h - 8 : Math.max(6, sh * 0.1)) + 'px'; return; }
    el.style.left = clamp(toX(speechX) - w / 2, 4, Math.max(4, sw - w - 4)) + 'px';
    el.style.top = clamp(toY(speechY) - h - 2, 4, sh - h - 4) + 'px';
  }
  async function speak(who, t) {
    const el = $('speech'), p = who === 'narr' ? null : head(who), loin = !p && who !== 'narr';
    el.replaceChildren(); if (loin) { const k = document.createElement('small'); k.textContent = NOM[who]; el.append(k); }
    el.append(typo(t)); el.className = 'speech' + (p ? '' : loin ? ' far' : ' narr'); el.style.color = who === 'narr' ? '' : COLOR[who];
    speechX = p ? p[0] : null; speechY = p ? p[1] : 0; if (!peek) focusX = p ? p[0] : null; talker = who;
    if (p && act[who] && who !== s.who) act[who].dir = act[s.who].x > act[who].x ? 1 : -1;
    el.hidden = false; placeSpeech(); Son.play('talk');
    setTimeout(() => { if (talker === who) talker = null; }, Math.min(2600, 300 + t.length * 32));
    await new Promise((r) => { const t0 = performance.now(); tap = () => { if (performance.now() - t0 > 160) r(); }; });
    tap = null; talker = null; el.hidden = true; if (!peek) focusX = null;
  }
  function choose(list) {
    return new Promise((r) => {
      const el = $('choices'); el.replaceChildren();
      list.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = typo(o.t); if (o.seen) b.className = 'seen'; b.onclick = () => { el.hidden = true; r(i); }; el.append(b); });
      el.hidden = false; el.scrollTop = 0; if (matchMedia('(hover:hover)').matches) el.firstChild.focus({ preventScroll: true });
    });
  }
  let bannerT = 0;
  function banner() {
    const r = D.rooms[room], el = $('place'); if (!r.an || peek) { el.classList.remove('on'); return; }
    el.textContent = (s.f.ouvert && room === 'hallC' ? '2027' : r.an) + ' · ' + r.n; el.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => el.classList.remove('on'), 1700);
  }

  /* ------------------------------------------------------------ Effets */
  function effect(n, x, y) {
    const t = performance.now(), add = (d, draw, front, o) => effects.push(Object.assign({ t, d, draw, front }, o));
    const me = act[s.who];
    if (n === 'poof') add(1300, (p, k) => p.a(1 - k, () => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (10 + (i % 5) * 9) * (0.4 + k * 1.3); p.r(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 - k * 12, i % 3 ? 2 : 3, i % 3 ? 2 : 3, ['#ffe08a', '#fff', '#ff9a6a'][i % 3]); } }), true);
    if (n === 'flash') add(E.reduceMotion ? 1 : 800, (p, k) => p.a(1 - k, () => p.r(0, 0, 560, 180, '#fffbe6')), true);
    if (n === 'noir') add(1500, (p, k) => p.a(k < 0.85 ? 0.85 : (1 - k) * 5, () => p.r(0, 0, 560, 180, '#05040c')), true);
    if (n === 'secousse') add(E.reduceMotion ? 1 : 1400, null, false, { shake: true });
    if (n === 'glisse') { const c = me, x0 = c.x, d = 900; add(d, (p, k) => { c.x = x0 + Math.sin(k * Math.PI) * 34; c.dy = -Math.abs(Math.sin(k * 9)) * 10; c.dir = Math.floor(k * 8) % 2 ? 1 : -1; }); setTimeout(() => { c.dy = 0; c.x = x0; }, d + 40); }
    if (n === 'vin') add(600, (p, k) => { for (let i = 0; i < 14; i++) p.r(me.x + (240 - me.x) * k + Math.sin(i * 5) * 20 * k, 100 - Math.sin(k * 2.4) * 34 + Math.cos(i * 3) * 14 * k, 3, 3, '#7c1430'); }, true);
    if (n === 'poussiere') add(1300, (p, k) => { for (let i = 0; i < 24; i++) { const a = (k * 1.4 + i / 24) % 1; p.a(1 - a, () => p.e(86 + (me.x - 86) * a + Math.sin(i * 7) * 16 * (1 - a), 74 + 52 * a + Math.cos(i * 5) * 16 * (1 - a), 4 - a * 3, 4 - a * 3, i % 2 ? '#a8967c' : '#8a7a64')); } }, true);
    if (n === 'loupe') add(1500, (p, k) => { const X = 384 + k * 22, Y = 66 - Math.sin(k * 3) * 6; p.ring(X, Y, 15, 15, '#d6a347', 2); p.a(0.35, () => p.e(X, Y, 14, 14, '#dff4ff')); p.r(X - 1, Y - 5, 3, 11, '#ffe08a').r(X - 5, Y - 1, 11, 3, '#ffe08a').line(X + 11, Y + 11, X + 19, Y + 19, '#6b4420', 3); }, true);
  }
  async function fadeTo(v) { const a = fade, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / 200); fade = a + (v - a) * k; if (k >= 1) return; await sleep(16); } }

  /* --------------------------------------------------------- Changer de lieu */
  function view(r, x) { room = r; bgKey = ''; pan = null; effects.length = 0; $('play-title').textContent = D.rooms[r].n + ' ' + D.rooms[r].an; size(); camX = clamp(x - vw / 2, 0, W() - vw); music(); banner(); }
  function sit(w) { const c = act[w]; if (c.done) c.done(false); c.done = null; c.tx = null; c.dy = 0; c.x = s.pos[w][0]; c.y = s.pos[w][1]; }
  function enterRoom() { focusX = null; peek = false; view(s.room[s.who], act[s.who].x); refresh(); }
  function music() { Son.theme(s.f.ouvert ? 'a' : room === 'cabine' ? 'c' : room.slice(-1).toLowerCase()); }

  /* ------------------------------------------------------ Dérouler un script */
  async function exec(cmds) {
    busy = true; tok++; closeMenu(); select(null); setReveal(false); document.body.classList.add('busy');
    const mine = session, g = A.run(s, cmds); let r = g.next(), end = false;
    while (!r.done) {
      const c = r.value; let v;
      if (c.say) await speak(c.say, c.t);
      else if (c.choose) v = await choose(c.choose);
      else if (c.wait) await sleep(c.wait);
      else if (c.sfx) Son.play(c.sfx);
      else if (c.fx) effect(c.fx);
      else if (c.give) { refresh(c.give); Son.play('ok'); }
      else if (c.drop) refresh();
      else if (c.move) { Son.play('send'); refresh(null, c.to); }
      else if (c.peek) { await sleep(250); await fadeTo(1); if (mine !== session) return; peek = true; focusX = c.x; view(c.peek, c.x); await fadeTo(0); await sleep(500); }
      else if (c.poof) { effect('poof', c.x, c.y); Son.play('temps'); await sleep(700); }
      else if (c.unpeek) { await fadeTo(1); if (mine !== session) return; enterRoom(); await fadeTo(0); }
      else if (c.place) { await fadeTo(1); if (mine !== session) return; for (const w in c.place) { sit(w); act[w].dir = 1; } enterRoom(); await fadeTo(0); }
      else if (c.go) { await fadeTo(1); if (mine !== session) return; sit(s.who); act[s.who].dir = act[s.who].x < D.rooms[c.go].w / 2 ? 1 : -1; enterRoom(); await fadeTo(0); }
      else if (c.who) { await fadeTo(1); if (mine !== session) return; enterRoom(); await fadeTo(0); }
      else if (c.end) end = true;
      if (mine !== session) return;
      music();
      r = g.next(v);
    }
    busy = false; document.body.classList.remove('busy'); refresh();
    if (end) return finish();
    save();
  }

  /* --------------------------------------------------------------- Actions */
  async function doVerb(h, verb, item) {
    const my = ++tok; closeMenu(); select(null); setReveal(false);
    const ok = verb === 'look' ? true : await walk(s.who, h.at[0], h.at[1]);
    if (!ok || my !== tok || busy) return;
    const c = act[s.who], m = h.x + h.w / 2; if (Math.abs(m - c.x) > 5) c.dir = m > c.x ? 1 : -1;
    save(); exec(A.act(s, h.id, verb, item));
  }
  function hit(px, py) {
    const x = (px - offX()) / scale + Math.round(camX), y = py / scale; let best = null, bd = 7;
    for (const h of A.spots(s)) {
      const dx = Math.max(h.x - x, 0, x - h.x - h.w), dy = Math.max(h.y - y, 0, y - h.y - h.h), d = Math.hypot(dx, dy) + (h.w * h.h) / 1e5;
      if (d < bd) { bd = d; best = h; }
    }
    return { x, y, h: best };
  }
  function openMenu(h) {
    const el = $('menu'); el.replaceChildren();
    const p = document.createElement('p'); p.textContent = typo(A.name(h, s)); const d = document.createElement('div');
    const verbs = h.person ? [['look', 'Regarder'], ['talk', 'Parler'], ['take', 'Prendre']] : [['look', 'Regarder'], ...(h.talk && A.val(h.talk, s) ? [['talk', 'Parler']] : []), ['take', 'Prendre'], ['use', 'Utiliser']];
    if (h.exit) { verbs.length = 1; verbs.push(['exit', 'Y aller']); }
    for (const [v, n] of verbs) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = n; b.onclick = () => doVerb(h, v); d.append(b); }
    el.append(p, d); el.hidden = false;
    const w = el.offsetWidth, hh = el.offsetHeight;
    el.style.left = clamp(toX(h.x + h.w / 2) - w / 2, 4, Math.max(4, stage.clientWidth - w - 4)) + 'px';
    const above = toY(h.y) - hh - 8; el.style.top = (above > 4 ? above : clamp(toY(h.y + h.h) + 8, 4, stage.clientHeight - hh - 4)) + 'px';
    if (matchMedia('(hover:hover)').matches) d.firstChild.focus({ preventScroll: true });
  }
  function closeMenu() { $('menu').hidden = true; $('hover').hidden = true; }

  function onTap(px, py) {
    if (tap) return tap();
    if (busy) return;
    if (!$('menu').hidden) return closeMenu();
    const q = hit(px, py);
    if (q.h) { if (sel) return doVerb(q.h, 'with', sel); if (q.h.exit) return doVerb(q.h, 'exit'); return openMenu(q.h); }
    tok++; walk(s.who, q.x, q.y).then((ok) => { if (ok && !busy) save(); });
  }
  let down = null, dragged = false;
  stage.addEventListener('pointerdown', (e) => { dragged = false; if (e.target.closest('.menu,.dot')) return; Son.wake(); down = { x: e.clientX, cam: camX, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (down) { const dx = e.clientX - down.x; if (!busy && Math.abs(dx) > 12) down.moved = true; if (down.moved) { pan = true; camX = clamp(down.cam - dx / scale, 0, W() - vw); closeMenu(); } return; }
    if (e.pointerType === 'mouse' && s && room && !busy && e.target === cv) { const r = stage.getBoundingClientRect(), q = hit(e.clientX - r.left, e.clientY - r.top); $('hover').hidden = !q.h || !$('menu').hidden || !!sel; if (q.h) $('hover').textContent = typo(A.name(q.h, s)); }
  });
  // Un appui se traite au « click », jamais au relâchement : sinon le clic qui suit tombe sur ce qui vient d'apparaître.
  addEventListener('pointerup', () => { dragged = !!(down && down.moved); down = null; });
  addEventListener('pointercancel', () => { down = null; });
  stage.addEventListener('click', (e) => {
    if (e.target.closest('.menu,.dot')) return;
    if (dragged) { dragged = false; return; }
    const r = stage.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top);
  });
  addEventListener('keydown', (e) => {
    if (E.screens.current() !== 'screen-play') return;
    if (e.key === 'Escape') { if (!$('notes').hidden) closeNotes(); else { closeMenu(); select(null); setReveal(false); } }
    if ((e.key === 'Enter' || e.key === ' ') && tap) { e.preventDefault(); tap(); }
  });

  /* ------------------------------------------------- Inventaire et portraits */
  function refresh(fresh, to) {
    const el = $('inv'); el.replaceChildren();
    for (const it of s.inv[s.who]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'slot' + (it === sel ? ' sel' : '') + (it === fresh ? ' new' : ''); b.setAttribute('aria-label', typo(A.name(D.items[it], s))); b.title = typo(A.name(D.items[it], s));
      b.append(Art.icon(it, s)); b.onclick = () => tapItem(it); el.append(b); if (it === fresh) b.scrollIntoView({ block: 'nearest' });
    }
    for (const b of $('cast').children) { b.setAttribute('aria-pressed', b.dataset.w === s.who); if (b.dataset.w === to && !E.reduceMotion) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 450); }
    $('cast').classList.toggle('sending', !!sel && A.canSend(s));
  }
  for (const w of A.cast) {
    const b = document.createElement('button'), y = document.createElement('b'), c = Art.mk(26, 26), g = c.getContext('2d'); b.type = 'button'; b.className = 'who'; b.dataset.w = w; b.setAttribute('aria-label', NOM[w]);
    g.translate(w === 'mado' ? 14 : 12, w === 'fantome' ? 66 : w === 'mado' ? 60 : 59); Art.person(g, w, 0, 0, 1, 0, false, { t: 0 }); y.textContent = D.cast[w].an; b.append(c, y); b.onclick = () => tapWho(w); $('cast').append(b);
  }
  function tapWho(w) {
    if (tap) return tap(); if (busy || !s) return;
    if (!sel) return switchTo(w);
    if (w === s.who) return select(null);
    const it = sel;
    if (!A.canSend(s)) { select(null); return exec([{ say: 'narr', t: "Pas encore : il faut d'abord remettre en marche le monte-plats, aux trois époques." }]); }
    exec(A.send(s, it, w));
  }
  function select(it) {
    sel = it; const h = $('hold'); h.hidden = !it; if (s) refresh();
    if (!it) return;
    h.replaceChildren(); const t = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button');
    t.textContent = typo(A.name(D.items[it], s)) + (A.canSend(s) ? ' : sur quoi, ou pour qui ?' : ' avec…'); b.type = x.type = 'button'; b.textContent = 'Regarder'; x.textContent = '✕'; x.setAttribute('aria-label', 'Reposer');
    b.onclick = () => exec(A.lookItem(s, it)); x.onclick = () => select(null); h.append(t, b, x);
  }
  function tapItem(it) {
    if (tap) return tap(); if (busy) return; closeMenu();
    if (!sel) return select(it);
    if (sel === it) return select(null);
    const a = sel; exec(A.combine(s, a, it));
  }
  async function switchTo(w) {
    if (w === s.who) { pan = null; return; }
    tok++; closeMenu(); setReveal(false); save(); busy = true;
    const mine = session; await fadeTo(1); if (mine !== session) return; s.who = w; enterRoom(); await fadeTo(0); if (mine !== session) return;
    busy = false; save();
  }
  function setReveal(v) { reveal = v; $('reveal-btn').setAttribute('aria-pressed', v); const d = $('dots'); d.replaceChildren(); if (!v) return; for (const h of A.spots(s)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', typo(A.name(h, s))); b.h = h; b.onclick = () => { if (busy) return; if (sel) doVerb(h, 'with', sel); else openMenu(h); }; d.append(b); } placeDots(); }
  function placeDots() { for (const b of $('dots').children) { const h = b.h, x = toX(h.x + h.w / 2); b.style.left = x + 'px'; b.style.top = toY(h.y + h.h / 2) + 'px'; b.style.visibility = x < 0 || x > stage.clientWidth ? 'hidden' : ''; } }

  /* ---------------------------------------------------------------- Carnet */
  function openNotes() {
    if (busy) return; closeMenu(); const el = $('goals'), top = el.parentNode.scrollTop; el.replaceChildren();
    for (const g of A.goals(s)) {
      const d = document.createElement('div'); d.className = 'goal'; const b = document.createElement('b'); b.textContent = typo(g.t); d.append(b);
      const n = s.hints[g.id] || 0; g.h.slice(0, n).forEach((t) => { const p = document.createElement('p'); p.textContent = typo(t); d.append(p); });
      if (n < g.h.length) { const q = document.createElement('button'); q.type = 'button'; q.textContent = n === 0 ? 'Un indice' : n === g.h.length - 1 ? 'La solution' : 'Un autre indice'; q.onclick = () => { s.hints[g.id] = n + 1; save(); openNotes(); }; const w = document.createElement('div'); w.append(q); d.append(w); }
      el.append(d);
    }
    if ($('notes').hidden) { $('notes').hidden = false; el.parentNode.scrollTop = 0; $('notes-title').focus({ preventScroll: true }); } else el.parentNode.scrollTop = top;
  }
  function closeNotes() { $('notes').hidden = true; $('notes-btn').focus({ preventScroll: true }); }
  function sound(v) { Son.set(v); E.store.save('son', v); for (const i of ['sound-btn', 'home-sound']) { $(i).textContent = 'Son : ' + (v ? 'oui' : 'non'); $(i).setAttribute('aria-pressed', v); } }

  /* ---------------------------------------------------- Début, fin, accueil */
  const partie = E.leaveGuard({ button: '#quit-btn', when: () => false, leave: () => { if (!busy && s) save(); home(); } });
  function play(st, fresh) {
    s = st; sel = null; spent = fresh ? 0 : E.store.load('temps', 0); started = Date.now(); Son.wake(); E.history.bumpStreak();
    E.screens.show('screen-play'); partie.enter(); fade = 0; for (const w in act) { sit(w); act[w].dir = 1; }
    if (fresh) { s.room.anselme = 'cabine'; s.pos.anselme = [96, 150]; sit('anselme'); }
    enterRoom();
    if (fresh) exec(D.intro);
  }
  function finish() {
    spent += Date.now() - started; const m = Math.max(1, Math.round(spent / 60000));
    E.store.remove('partie'); E.store.save('fini', true); $('done-sub').textContent = typo("L'hôtel a retrouvé son nom, et ses clients, en " + m + ' min. Merci de votre séjour. N’oubliez pas votre clé.');
    backdrop('done-art', 3); E.screens.show('screen-done'); s = null; room = '';
  }
  function home() {
    session++; tok++; s = null; room = ''; busy = false; tap = null; talker = null; sel = null; peek = false; document.body.classList.remove('busy');
    for (const i of ['speech', 'choices', 'menu', 'hold', 'notes']) $(i).hidden = true; $('dots').replaceChildren(); reveal = false; $('place').classList.remove('on'); $('cast').classList.remove('sending');
    const p = saved(); $('continue-btn').hidden = !p; $('start-btn').classList.toggle('main', !p); Son.theme('c'); E.screens.show('screen-home');
  }
  // Accueil : le même hall, coupé en trois époques.
  function backdrop(id, mode) {
    const c = $(id), P = Art.places.hall; c.width = 400; c.height = 180; const g = c.getContext('2d');
    const layer = (e, f, who) => { const o = Art.mk(560, 180), q = Art.pen(o.getContext('2d')), st = { f }; P.bg(q, st, e); P.anim(q, st, e, 2000); P.mid(q, st, e); who(q); P.front(q, st, e, 2000); return o; };
    const all = { photo: 1, etes: 1, horloge: 1, ouvert: 1, fini: 1 }, none = () => {};
    if (mode === 3) { g.drawImage(layer(3, all, (q) => { Art.person(q.ctx, 'samia', 474, 158, -1, 0, false); Art.person(q.ctx, 'thierry26', 404, 154, 1, 0, false, { train: 1 }); Art.person(q.ctx, 'fantome', 340, 160, 1, 0, false, { t: 0, nom: 1 }); }), -160, 0); return; }
    const L = [layer(0, {}, none), layer(1, {}, none), layer(2, {}, none)], X = [[-10, 176, 150], [176, 262, 236], [262, 420, 420]];
    L.forEach((o, i) => { const [a, b, b2] = X[i], a2 = i ? X[i - 1][2] : -10; g.save(); g.beginPath(); g.moveTo(a, 0); g.lineTo(b, 0); g.lineTo(b2, 180); g.lineTo(a2, 180); g.clip(); g.drawImage(o, -132, 0); g.restore(); });
    const q = Art.pen(g); q.line(176, 0, 150, 180, '#ffe09a', 2).line(262, 0, 236, 180, '#ffe09a', 2); Art.person(g, 'anselme', 136, 164, 1, 0, false); Art.person(g, 'mado', 198, 166, 1, 0, false); Art.person(g, 'fantome', 276, 164, 1, 0, false, { t: 0 });
  }
  function saved() { const p = E.store.load('partie', null); return p && p.v === 1 ? p : null; }
  function fresh() { play(A.newState(), true); }
  $('continue-btn').onclick = () => play(saved(), false);
  E.confirmTap($('start-btn'), fresh, { when: () => !!saved(), label: 'Effacer et recommencer ?' });
  $('again-btn').onclick = fresh; $('home-btn').onclick = () => partie.leave();
  $('notes-btn').onclick = openNotes; $('notes-close').onclick = closeNotes; $('reveal-btn').onclick = () => { if (!busy) { closeMenu(); setReveal(!reveal); } };
  $('sound-btn').onclick = $('home-sound').onclick = () => sound(!Son.on);
  (function tools() {
    const put = (id, f) => { const c = Art.mk(18, 18); f(Art.pen(c.getContext('2d'))); $(id).append(c); };
    put('quit-btn', (p) => p.r(3, 2, 9, 14, '#8a5a3c').r(4, 3, 7, 12, '#6b4030').r(9, 9, 1, 2, '#e8bb45').r(11, 8, 5, 2, '#f3ead2').r(13, 6, 2, 6, '#f3ead2').r(15, 7, 1, 4, '#f3ead2'));
    put('notes-btn', (p) => p.r(3, 2, 12, 14, '#efe3c2').r(3, 2, 3, 14, '#a33c3c').r(8, 5, 5, 1, '#6b4a2a').r(8, 8, 5, 1, '#6b4a2a').r(8, 11, 3, 1, '#6b4a2a'));
    put('reveal-btn', (p) => p.poly([1, 9, 6, 4, 12, 4, 17, 9, 12, 14, 6, 14], '#f3ead2').e(9, 9, 4, 4, '#3f8590').r(8, 8, 2, 2, '#0b0e18').r(7, 6, 2, 2, '#fff'));
  })();
  sound(E.store.load('son', true)); backdrop('home-art', 0);
  addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 200));
  document.addEventListener('visibilitychange', () => { Son.pause(document.hidden); if (s && !busy && room) { if (document.hidden) save(); else started = Date.now(); } });
  home(); requestAnimationFrame(frame);
})();

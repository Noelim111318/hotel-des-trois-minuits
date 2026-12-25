'use strict';
const test = require('node:test');
const assert = require('node:assert');
require('../data.js'); require('../game.js');
const D = globalThis.APP_DATA, A = globalThis.Aventure.create(D);

// Joue un script ; pick(choix) renvoie l'indice choisi.
function play(s, cmds, pick) {
  const g = A.run(s, cmds); let r = g.next(), end = false, k = 0;
  while (!r.done) {
    const c = r.value;
    assert.ok(c && typeof c === 'object', 'commande inconnue : ' + c);
    if (c.say) assert.ok(typeof c.t === 'string' && c.t.length > 0 && c.t.length < 200 && !/undefined|\[object/.test(c.t), 'réplique invalide : ' + JSON.stringify(c));
    if (c.choose) for (const o of c.choose) assert.ok(typeof o.t === 'string', 'choix invalide');
    if (c.end) end = true;
    assert.ok(k++ < 3000, 'boucle');
    r = g.next(c.choose ? pick(c) : undefined);
  }
  return end;
}
const bye = (c) => c.choose.length - 1;
const say = (...txt) => { let n = 0; return (c) => { const i = txt[n] ? c.choose.findIndex((o) => o.t.includes(txt[n])) : -1; if (i >= 0) { n++; return i; } return bye(c); }; };

/* Un joueur qui connaît la solution, et qui reprend n'importe quelle partie en cours. */
function solver(s) {
  let end = false;
  const at = (w, room, id, v, it, p) => {
    s.who = w; const E = { anselme: 'A', mado: 'B', fantome: 'C' }[w];
    if (it && !s.inv[w].includes(it)) { assert.ok(s.f.mp, 'envoi impossible : ' + it); const o = A.owner(s, it); assert.ok(o, 'objet perdu : ' + it); s.who = o; play(s, A.send(s, it, w), bye); s.who = w; assert.ok(s.inv[w].includes(it), it + ' non envoyé'); }
    if (s.room[w] !== room + E) { if (s.room[w] !== 'hall' + E) play(s, A.act(s, A.spots(s).find((h) => h.exit).id, 'exit'), bye); if (room !== 'hall') play(s, A.act(s, A.spots(s).find((h) => h.exit === room + E).id, 'exit'), bye); }
    assert.strictEqual(s.room[w], room + E); assert.ok(A.spot(s, id), id + ' absent de ' + s.room[w]);
    end = play(s, A.act(s, id, v, it), p || bye) || end;
  };
  const mix = (w, a, b) => { for (const i of [a, b]) if (!s.inv[w].includes(i)) { s.who = A.owner(s, i); play(s, A.send(s, i, w), bye); } s.who = w; play(s, A.combine(s, a, b), bye); };
  const f = s.f, a = 'anselme', m = 'mado', g = 'fantome';
  const steps = [
    [() => !f.gotLouche, () => at(a, 'jardin', 'enfant', 'with', 'sifflet')], [() => !f.gotManivelle, () => at(a, 'cuisine', 'cuisinier', 'with', 'louche')], [() => !f.mpA, () => at(a, 'cuisine', 'monteplats', 'with', 'manivelle')],
    [() => !f.prise, () => at(m, 'cuisine', 'cuisinier', 'talk', null, say('prise', 'moderne'))], [() => !f.mpB, () => at(m, 'cuisine', 'monteplats', 'with', 'aspirateur')],
    [() => !f.plombs, () => at(g, 'machinerie', 'tableau', 'use')], [() => !f.gotBiche, () => at(g, 'cuisine', 'prise', 'take')], [() => !f.mpC, () => { at(g, 'cuisine', 'monteplats', 'with', 'piedbiche'); assert.ok(f.mp); }],
    [() => !f.knowPanne, () => at(a, 'machinerie', 'ingenieur', 'talk', null, say('Que manque'))], [() => !f.gotCube, () => at(m, 'chambre', 'chevet', 'take')], [() => !f.photo, () => at(a, 'jardin', 'coin', 'with', 'cube')],
    [() => !f.gotLoupe, () => at(a, 'machinerie', 'outil', 'take')], [() => !f.vuEtoile, () => at(m, 'hall', 'photo', 'with', 'loupe')],
    [() => !f.gotOurs, () => at(g, 'chambre', 'armoire', 'take')], [() => !f.gotLettre, () => at(m, 'hall', 'reception', 'with', 'ours')], [() => !f.etes, () => at(a, 'jardin', 'enfant', 'with', 'lettre')], [() => !f.regul, () => at(a, 'machinerie', 'regulateur', 'with', 'etoile')],
    [() => !f.gotAvocat, () => at(m, 'cuisine', 'plat', 'take')], [() => A.has(s, 'avocat'), () => at(m, 'chambre', 'critique', 'with', 'avocat')], [() => !f.arbre, () => at(a, 'jardin', 'pot', 'with', 'noyau')],
    [() => !f.cire, () => at(a, 'chambre', 'parquet', 'with', 'cire')], [() => !f.gotVin, () => at(a, 'cuisine', 'bout', 'take')], [() => !f.tache, () => at(a, 'chambre', 'mur', 'with', 'vin')],
    [() => !f.knowRevue, () => at(m, 'chambre', 'revue', 'look')], [() => !f.oeuvre, () => at(m, 'chambre', 'critique', 'talk', null, say('tache', 'Bolduc'))],
    [() => !f.gotTrain, () => at(g, 'jardin', 'coin', 'take')], [() => !f.gotCle, () => at(a, 'machinerie', 'ingenieur', 'talk', null, say('petite clé'))], [() => A.has(s, 'train'), () => mix(m, 'train', 'cletrain')], [() => !f.train, () => at(m, 'jardin', 'enfant', 'with', 'trainok')],
    [() => !f.gotOrdre, () => at(g, 'hall', 'thierry', 'talk', null, say('raser ?'))], [() => !f.sauve, () => at(g, 'machinerie', 'samia', 'with', 'ordre')], [() => !f.levier, () => at(a, 'machinerie', 'levier', 'with', 'antirouille')],
    [() => !f.knowMoteur, () => at(m, 'machinerie', 'moteur', 'look')], [() => !f.gotTournevis, () => at(m, 'machinerie', 'outil', 'take')], [() => A.has(s, 'aspirateur'), () => mix(m, 'aspirateur', 'tournevis')], [() => !f.moteur, () => at(m, 'machinerie', 'moteur', 'with', 'courroie')],
    [() => !f.knowArgent, () => at(a, 'cuisine', 'fond', 'take')], [() => !f.autorise, () => at(a, 'hall', 'reception', 'talk', null, say('fourchette', 'siècle'))], [() => !f.gotCouverts, () => at(a, 'cuisine', 'fond', 'take')], [() => !f.horloge, () => at(g, 'hall', 'horloge', 'with', 'couverts')],
    [() => !f.fini, () => at(g, 'machinerie', 'levier', 'use', null, say('De personne'))],
  ];
  for (const [need, go] of steps) if (need()) { assert.ok(A.goals(s).length, 'aucun objectif affiché'); go(); }
  assert.ok(end, 'fin non atteinte'); assert.deepStrictEqual(A.goals(s).map((x) => x.id), []);
}
const depart = () => { const s = A.newState(); play(s, D.intro, bye); return s; };
test('la solution mène à la fin', () => solver(depart()));

test('aucune impasse : 400 débuts de partie au hasard peuvent tous être terminés', () => {
  let q = 1; const rnd = (n) => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
  const vus = {}; let finis = 0;
  for (let p = 0; p < 400; p++) {
    const s = depart(); let end = false;
    for (let n = rnd(4) ? rnd(6000) : 40000; n > 0 && !end; n--) {
      const inv = s.inv[s.who], r = rnd(12);
      if (r === 0) { s.who = A.cast[rnd(3)]; continue; }
      if (r === 1 && inv.length > 1) { const a = inv[rnd(inv.length)], b = inv[rnd(inv.length)]; if (a !== b) play(s, A.combine(s, a, b), bye); continue; }
      if (r === 2 && inv.length && A.canSend(s)) { const to = A.cast[rnd(3)]; if (to !== s.who) play(s, A.send(s, inv[rnd(inv.length)], to), bye); continue; }
      if (r === 3 && inv.length) { play(s, A.lookItem(s, inv[rnd(inv.length)]), bye); continue; }
      const h = A.spots(s), x = h[rnd(h.length)]; let v = x.exit && rnd(2) ? 'exit' : ['look', 'take', 'use', 'talk', 'with', 'with'][rnd(6)], k = 0; const it = inv[rnd(inv.length || 1)];
      if (v === 'with' && !it) v = 'look';
      end = play(s, A.act(s, x.id, v, it), (c) => (c.loop && k++ > 3 ? bye(c) : rnd(c.choose.length)));
      if (!end) assert.ok(A.goals(s).length, 'aucun objectif affiché : ' + JSON.stringify(s.f));
      for (const i of Object.values(s.inv).flat()) vus[i] = 1;
      assert.strictEqual(new Set(Object.values(s.inv).flat()).size, Object.values(s.inv).flat().length, 'objet en double');
    }
    if (end) finis++; else solver(s);
  }
  console.log('parties finies au hasard :', finis, '· objets rencontrés :', Object.keys(vus).length, '/', Object.keys(D.items).length);
});

test('objets, emplacements et objectifs sont complets', () => {
  const s = A.newState();
  for (const [k, o] of Object.entries(D.items)) for (const w of A.cast) { s.who = w; assert.ok(A.name(o, s), k); assert.ok(A.lookItem(s, k) && A.lookItem(s, k)[0], k); }
  for (const [id, r] of Object.entries(D.rooms)) for (const h of r.spots) { assert.ok(h.x >= 0 && h.x + h.w <= r.w, id + '.' + h.id); assert.ok(h.look, id + '.' + h.id + ' sans description'); if (h.exit) assert.ok(D.rooms[h.exit], h.exit); }
  for (const g of D.goals) assert.ok(g.h.length >= 2, g.id);
});

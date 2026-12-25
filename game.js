/* Règles du jeu, sans aucun affichage : trois personnages, trois époques.
 * Un script est une liste de commandes. run() est un générateur : il modifie
 * l'état et rend la main (yield) pour tout ce qui doit se voir ou s'entendre.
 */
(function (root) {
  'use strict';

  function create(data) {
    const cast = Object.keys(data.cast);

    function newState() {
      const s = { v: 1, who: cast[0], n: 0, f: {}, seen: {}, hints: {}, room: {}, pos: {}, inv: {} };
      for (const w of cast) { const c = data.cast[w]; s.room[w] = c.room; s.pos[w] = c.pos.slice(); s.inv[w] = c.inv.slice(); }
      return s;
    }
    // Un contenu : une valeur, une fonction de l'état, un nom de scène, ou un objet par personnage.
    function val(v, s) {
      for (let i = 0; i < 9; i++) {
        if (typeof v === 'function') v = v(s);
        else if (typeof v === 'string' && data.scenes[v]) v = data.scenes[v];
        else if (v && !Array.isArray(v) && typeof v === 'object' && cast.some((w) => w in v)) v = v[s.who];
        else break;
      }
      return v;
    }
    const list = (v, s) => { v = val(v, s); return v == null ? null : Array.isArray(v) ? v : [v]; };
    const name = (o, s) => val(o.n, s);
    const owner = (s, it) => cast.find((w) => s.inv[w].includes(it));
    const has = (s, it) => !!owner(s, it);
    const spots = (s) => data.rooms[s.room[s.who]].spots.filter((h) => !h.if || h.if(s));
    const spot = (s, id) => spots(s).find((h) => h.id === id);
    const npcs = (s, room) => (data.rooms[room].npcs ? data.rooms[room].npcs(s) : []);

    function fallback(s, kind) {
      const l = data.fallback[s.who][kind];
      return [l[s.n++ % l.length]];
    }
    // verb : look | take | use | talk | with | exit
    function act(s, id, verb, item) {
      const h = spot(s, id);
      if (!h) return [];
      if (verb === 'exit') return (h.no && list(h.no, s)) || [{ go: h.exit, at: h.to }];
      if (verb === 'with') return (h.with && list(h.with[item], s)) || (h.with && list(h.with['*'], s)) || fallback(s, 'with');
      return list(h[verb], s) || fallback(s, verb);
    }
    function combine(s, a, b) {
      const c = data.combine[[a, b].sort().join('+')];
      return (c && list(c, s)) || fallback(s, 'with');
    }
    const lookItem = (s, it) => list(data.items[it].look, s);

    // Le monte-plats : envoyer un objet à quelqu'un d'une autre époque.
    const canSend = (s) => !!s.f.mp;
    function send(s, it, to) {
      const no = list(data.items[it].fixed, s);
      if (no) return no;
      return [{ move: it, to }];
    }

    function* run(s, cmds) {
      for (let c of cmds || []) {
        if (typeof c === 'function' || data.scenes[c]) { yield* run(s, list(c, s)); continue; }
        if (c == null || c === false) continue;
        if (Array.isArray(c)) { yield* run(s, c); continue; }
        if (typeof c === 'string') c = { say: s.who, t: c };
        if (c.peek) {               // montrer une autre pièce au moment où elle change
          yield { peek: c.peek, x: c.x };
          if (c.set) for (const k of [].concat(c.set)) s.f[k] = 1;
          yield { poof: 1, x: c.x, y: c.y || 80 };
          if (c.t) yield { say: 'narr', t: c.t };
          yield { unpeek: 1 };
        } else if (c.set) for (const k of [].concat(c.set)) s.f[k] = 1;
        else if (c.unset) delete s.f[c.unset];
        else if (c.val) Object.assign(s.f, c.val);
        else if (c.give) {
          const w = c.to || s.who;
          if (!has(s, c.give)) s.inv[w].push(c.give);
          yield c;
        } else if (c.move) {
          for (const w of cast) s.inv[w] = s.inv[w].filter((i) => i !== c.move);
          s.inv[c.to].push(c.move); yield c;
        } else if (c.drop) {
          for (const w of cast) s.inv[w] = s.inv[w].filter((i) => i !== c.drop);
          yield c;
        } else if (c.place) {
          for (const w in c.place) { s.room[w] = c.place[w][0]; s.pos[w] = c.place[w].slice(1, 3); }
          yield c;
        } else if (c.go) {
          s.room[s.who] = c.go; s.pos[s.who] = c.at.slice(); yield c;
          const e = data.rooms[c.go].enter;
          if (e) yield* run(s, list(e, s));
        } else if (c.who) { s.who = c.who; yield c; }
        else if (c.talk) yield* talk(s, c.talk);
        else if (c.choose) {
          const o = c.choose.filter((x) => !x.if || x.if(s));
          const i = yield { choose: o.map((x) => ({ t: val(x.t, s) })) };
          if (!c.mute) yield { say: s.who, t: val(o[i].t, s) };
          yield* run(s, list(o[i].do, s));
        } else yield c;
      }
    }
    function* talk(s, id) {
      const d = data.talks[id];
      if (d.hello) yield* run(s, list(d.hello, s));
      for (;;) {
        const o = d.topics.filter((x) => !x.if || x.if(s));
        o.push({ id: 'bye', t: d.byeText || data.cast[s.who].bye, bye: true, do: d.bye });
        const i = yield { choose: o.map((x) => ({ t: val(x.t, s), seen: !x.bye && !!s.seen[id + '.' + x.id], bye: x.bye })), loop: true };
        const x = o[i];
        s.seen[id + '.' + x.id] = 1;
        yield { say: s.who, t: val(x.t, s) };
        yield* run(s, list(x.do, s));
        if (x.bye || x.end) return;
      }
    }
    const goals = (s) => data.goals.filter((g) => g.when(s) && !g.done(s));

    return { newState, cast, spots, spot, npcs, act, combine, lookItem, canSend, send, run, goals, name, has, owner, val, data };
  }
  root.Aventure = { create };
})(typeof window !== 'undefined' ? window : globalThis);

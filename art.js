/* Tout le dessin : cinq lieux à trois époques, personnages, icônes. Aucune image externe.
 * Chaque forme est posée au pixel près sur un canvas de 180 pixels de haut.
 */
(function (root) {
  'use strict';
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function pen(ctx) {
    const p = {
      ctx,
      r(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return p; },
      line(x0, y0, x1, y1, c, t) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); t = t || 1; ctx.fillStyle = c;
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
        for (;;) { ctx.fillRect(x0, y0, t, t); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
        return p;
      },
      poly(pts, c) {
        ctx.fillStyle = c; let a = 1e9, b = -1e9;
        for (let i = 1; i < pts.length; i += 2) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); }
        for (let y = Math.floor(a); y < b; y++) {
          const X = [], v = y + 0.5;
          for (let i = 0; i < pts.length; i += 2) {
            const j = (i + 2) % pts.length, y0 = pts[i + 1], y1 = pts[j + 1];
            if ((y0 <= v) !== (y1 <= v)) X.push(pts[i] + (v - y0) / (y1 - y0) * (pts[j] - pts[i]));
          }
          X.sort((m, n) => m - n);
          for (let i = 0; i + 1 < X.length; i += 2) { const l = Math.round(X[i]), r = Math.round(X[i + 1]); if (r > l) ctx.fillRect(l, y, r - l, 1); }
        }
        return p;
      },
      e(cx, cy, rx, ry, c) {
        ctx.fillStyle = c; ry = ry || rx;
        for (let y = -Math.floor(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.4) * (ry + 0.4))))); if (w > 0) ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1); }
        return p;
      },
      ring(cx, cy, rx, ry, c, t) {
        const n = Math.ceil((rx + ry) * 4); ctx.fillStyle = c;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), t || 1, t || 1); }
        return p;
      },
      // Dégradé vertical tramé entre plusieurs couleurs.
      grad(x, y, w, h, cols) {
        const n = cols.length - 1;
        for (let j = 0; j < h; j++) {
          const v = j / h * n, k = Math.min(n - 1, Math.floor(v)), f = (v - k) * 16;
          ctx.fillStyle = cols[k]; ctx.fillRect(x, y + j, w, 1); ctx.fillStyle = cols[k + 1];
          for (let i = 0; i < w; i++) if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < f) ctx.fillRect(x + i, y + j, 1, 1);
        }
        return p;
      },
      // Taches éparses, toujours les mêmes.
      speck(x, y, w, h, c, n, seed, sw) {
        let q = seed || 7; const R = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; ctx.fillStyle = c;
        for (let i = 0; i < n; i++) ctx.fillRect(Math.round(x + R() * w), Math.round(y + R() * h), sw ? 1 + Math.floor(R() * sw) : 1, 1);
        return p;
      },
      glow(x, y, rad, c, a) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.globalAlpha = a * 0.6; for (let i = 7; i > 0; i--) p.e(x, y, rad * i / 7, rad * i / 7, c);
        ctx.restore(); return p;
      },
      a(v, f) { ctx.save(); ctx.globalAlpha = v; f(); ctx.restore(); return p; },
    };
    return p;
  }

  /* ------------------------------------------------------- Personnages */
  const LEG = [[0, 0], [-4, 4], [-1, 1], [4, -4], [1, -1]];
  const INK = '#22283c';
  // Tête simple : peau, ombre, yeux, bouche. x, y = bas du visage.
  function face(p, x, y, sk, sh, talk, o) {
    o = o || {}; const w = o.w || 11, h = o.h || 12;
    p.r(x - 5, y - h, w, h, sk).r(x - 5, y - h, 3, h, sh).r(x + w - 5, y - h + 5, 2, 2, sk);
    p.r(x + 2, y - h + 4, 2, 2, INK).r(x - 2, y - h + 4, 2, 2, INK);
    p.r(x, y - 3, 4, talk ? 2 : 1, talk ? '#7a2530' : '#a85548');
  }
  const people = {
    anselme(p, f, talk) {
      const l = LEG[f], b = f === 2 || f === 4 ? -1 : 0;
      p.r(-5 + l[0], -18, 5, 16, '#1f2136').r(1 + l[1], -18, 5, 16, '#2a2d48').r(-3 + l[0], -18, 1, 15, '#d6a347').r(3 + l[1], -18, 1, 15, '#d6a347').r(-5 + l[0], -3, 7, 3, '#0e0f1a').r(1 + l[1], -3, 7, 3, '#14162a');
      p.poly([-7, -38 + b, 7, -38 + b, 8, -17 + b, -8, -17 + b], '#c23a30').poly([-7, -38 + b, -3, -38 + b, -4, -17 + b, -8, -17 + b], '#96281f').r(-8, -19 + b, 16, 2, '#d6a347');
      for (let i = 0; i < 4; i++) p.r(0, -36 + i * 4 + b, 1, 2, '#f4d27a').r(5, -36 + i * 4 + b, 1, 2, '#f4d27a');
      p.r(-8, -39 + b, 5, 2, '#f4d27a').r(4, -39 + b, 5, 2, '#f4d27a').r(-4, -41 + b, 8, 3, '#c23a30').r(-4, -39 + b, 8, 1, '#f4d27a');
      face(p, 0, -41 + b, '#f7cfa8', '#dca57e', talk); p.r(3, -46 + b, 1, 1, '#d98a62').r(5, -45 + b, 1, 1, '#d98a62').r(-6, -52 + b, 3, 7, '#a8552c').r(-5, -53 + b, 12, 2, '#a8552c');
      p.r(-5, -58 + b, 11, 5, '#c23a30').r(-5, -58 + b, 3, 5, '#96281f').r(-5, -54 + b, 11, 1, '#f4d27a').r(-4, -59 + b, 9, 1, '#d8574a').line(-5, -53 + b, 1, -41 + b, '#2a2d48');
      p.poly([-3, -36 + b, 2, -36 + b, 5, -22 + b, 0, -21 + b], '#d8574a').r(1, -23 + b, 5, 2, '#f4d27a').r(1, -21 + b, 5, 4, '#f6f2e6');
    },
    mado(p, f, talk, o) {
      const l = LEG[f], b = f === 2 || f === 4 ? -1 : 0;
      p.poly([-6, -20, 0, -20, 1 + l[0], -3, -9 + l[0], -3], '#c9581c').poly([0, -20, 7, -20, 10 + l[1], -3, 1 + l[1], -3], '#e06a22').r(-7 + l[0], -3, 8, 3, '#f3ead2').r(2 + l[1], -3, 9, 3, '#fff8e6');
      p.poly([-7, -38 + b, 7, -38 + b, 6, -28 + b, 8, -17 + b, -7, -17 + b, -5, -28 + b], '#f07a28').poly([-7, -38 + b, -2, -38 + b, -2, -17 + b, -7, -17 + b, -5, -28 + b], '#c9581c').r(-6, -27 + b, 12, 2, '#3b2a4a').r(0, -27 + b, 3, 2, '#f4d27a');
      p.poly([-3, -39 + b, 5, -39 + b, 2, -31 + b], '#f6d3b0').poly([-8, -39 + b, -3, -39 + b, 0, -33 + b], '#fff0c8').poly([4, -39 + b, 9, -39 + b, 3, -32 + b], '#fff0c8');
      p.e(-2, -50 + b, 10, 10, '#4a2a22').e(-6, -44 + b, 6, 7, '#3b201b').e(1, -57 + b, 7, 5, '#5e382c'); face(p, 1, -41 + b, '#f6d3b0', '#d9a883', talk); p.r(-4, -53 + b, 12, 3, '#4a2a22');
      p.r(2, -50 + b, 4, 1, '#3aa39a').r(-2, -50 + b, 3, 1, '#3aa39a').r(-1, -58 + b, 10, 4, '#2a2036').r(1, -57 + b, 3, 2, '#d96aa0').r(6, -57 + b, 2, 2, '#d96aa0').r(-5, -43 + b, 3, 3, '#f4d27a').r(2, -44 + b, 4, talk ? 2 : 1, '#c2304a');
      p.poly([-3, -36 + b, 2, -36 + b, 4, -21 + b, -2, -20 + b], '#ff9440').r(-1, -21 + b, 4, 3, '#f6d3b0');
      if (!o || o.bag !== false) p.r(-7, -17 + b, 13, 9, '#6b4a9a').r(-7, -17 + b, 13, 2, '#8a66bc').r(-2, -19 + b, 5, 2, '#d6a347').r(-1, -13 + b, 3, 2, '#f4d27a');
    },
    fantome(p, f, talk, o) {
      const t = (o && o.t) || 0, w = Math.sin(t / 240) * 2, y = Math.round(Math.sin(t / 420) * 2) - 5, c = '#cfe2f2', d = '#9db8d6';
      p.poly([-9, -38 + y, 9, -38 + y, 12, -14 + y, 10 + w, -1 + y, 6, -7 + y, 2 - w, 1 + y, -2, -7 + y, -6 + w, 0 + y, -9, -7 + y, -12 - w, -2 + y, -12, -16 + y], c);
      p.poly([-9, -38 + y, -3, -38 + y, -5, -10 + y, -9, -7 + y, -12 - w, -2 + y, -12, -16 + y], d);
      p.r(-8, -50 + y, 17, 14, c).r(-8, -50 + y, 5, 14, d);                                  // façade
      // Capuche vaporeuse ; une fois son nom retrouvé, c'est un vrai toit, avec sa cheminée.
      if (o && o.nom) p.poly([-12, -49 + y, 0, -60 + y, 12, -49 + y], '#e0705a').poly([-12, -49 + y, 0, -60 + y, 0, -49 + y], '#b8503e').r(5, -61 + y, 3, 7, '#b8503e');
      else p.e(0, -50 + y, 8, 6, c).e(-3, -50 + y, 6, 6, d).poly([-6, -53 + y, 1, -60 + y, 5, -52 + y], c);
      const s = (t / 450) % 5; p.a(0.5, () => p.r(6 + Math.sin(s) * 1.5, -64 + y - s, 2, 2, '#e6f0fa'));
      p.r(-3, -47 + y, 5, 6, '#5a7096').r(4, -47 + y, 5, 6, '#5a7096').r(-2, -46 + y, 3, 4, '#ffdf86').r(5, -46 + y, 3, 4, '#ffdf86').r(-1, -46 + y, 1, 4, '#c99a4a').r(6, -46 + y, 1, 4, '#c99a4a');
      p.r(0, -39 + y, 5, talk ? 3 : 1, '#5a7096'); p.r(-2, -30 + y, 7, 9, '#b98a3c').r(-1, -29 + y, 5, 7, '#e0b45a').line(-5, -36 + y, 1, -30 + y, '#7a5a2c');
      const g = o && o.dir < 0 ? [2, -1, -1] : [0, 2, 3]; p.r(g[0], -28 + y, 1, 5, '#5a3a1c').r(g[2], -28 + y, 1, 5, '#5a3a1c'); for (const k of [0, 2, 4]) p.r(g[1], -28 + k + y, 2, 1, '#5a3a1c');   // le 13 reste lisible dans les deux sens
      p.poly([6, -34 + y, 10, -32 + y, 14, -24 + y + w, 9, -24 + y + w], d);
    },
    octavie(p, f, talk) {
      p.poly([-8, -40, 8, -40, 12, 0, -12, 0], '#2b2438').poly([-8, -40, -3, -40, -4, 0, -12, 0], '#1d1828').r(-4, -43, 8, 5, '#f3ead2').r(-1, -40, 3, 3, '#4fb0a0');
      for (let i = 0; i < 5; i++) p.r(-5 + i * 2, -36 + (i % 4 ? 2 : 0), 1, 1, '#fff');
      face(p, 0, -43, '#eec6a4', '#c99a78', talk); p.e(-1, -56, 9, 5, '#9a94a4').r(-7, -56, 4, 9, '#7d778a').e(-1, -62, 5, 4, '#b4aebe').r(-3, -52, 4, 1, '#5a5466').r(2, -52, 4, 1, '#5a5466').ring(3, -50, 2, 2, '#f4d27a').line(5, -48, 8, -38, '#f4d27a').r(0, -46, 5, 1, '#9a4a4a');
    },
    gaspard(p, f, talk, o) {
      p.r(-9, -10, 8, 9, '#2f3550').r(2, -10, 8, 9, '#3b4262').r(-10, -2, 10, 2, '#14162a').r(2, -2, 10, 2, '#14162a');
      p.poly([-12, -40, 12, -40, 16, -10, -16, -10], '#f3efe2').poly([-12, -40, -5, -40, -8, -10, -16, -10], '#cdc6b2').poly([-9, -26, 13, -26, 15, -8, -12, -8], '#fffaf0'); for (let i = 0; i < 4; i++) p.r(2, -38 + i * 4, 1, 1, '#8c8570').r(7, -38 + i * 4, 1, 1, '#8c8570');
      p.poly([-7, -42, 9, -42, 6, -36, -4, -36], '#c23a30'); face(p, 0, -41, '#f2b490', '#cf8c6a', talk, { w: 13, h: 13 }); p.r(-4, -45, 13, 3, '#4a2a1c').r(-6, -46, 3, 2, '#4a2a1c').r(8, -46, 3, 2, '#4a2a1c').r(5, -48, 4, 3, '#e08a6a').r(-2, -52, 4, 1, '#4a2a1c').r(3, -52, 4, 1, '#4a2a1c');
      p.r(-6, -60, 14, 7, '#f3efe2').e(1, -64, 10, 6, '#fffaf0').e(-6, -62, 5, 5, '#e2dcc8').r(-6, -55, 14, 1, '#cdc6b2');
      p.poly([-14, -38, -8, -38, -12, -22, -20, -26], '#e2dcc8').r(-22, -28, 5, 5, '#f2b490');
      if (o && o.louche) p.line(-20, -26, -26, -6, '#c8ccd8', 2).e(-27, -4, 4, 3, '#9aa0b0'); else p.line(-20, -28, -26, -14, '#8a8fa0', 3).line(-26, -14, -34, -14, '#8a8fa0', 3).r(-36, -16, 4, 8, '#7a4a2a');
    },
    celestin(p, f, talk) {
      p.r(-5, -18, 5, 16, '#4a4238').r(1, -18, 5, 16, '#5c5246').r(-6, -2, 7, 2, '#1c1814').r(1, -2, 7, 2, '#1c1814');
      p.poly([-7, -40, 7, -40, 8, -16, -8, -16], '#e8dfc6').poly([-7, -40, -2, -40, -3, -16, -8, -16], '#c4b898').poly([-5, -34, 6, -34, 8, -10, -7, -10], '#7a4a2a').r(-5, -40, 2, 7, '#5c361e').r(4, -40, 2, 7, '#5c361e').r(-3, -22, 7, 5, '#5c361e').r(0, -25, 1, 5, '#c8ccd8');
      face(p, 0, -41, '#f0c8a2', '#cb9a74', talk); p.e(-3, -54, 9, 5, '#d8d2c4').r(-9, -53, 5, 9, '#b8b0a0').r(-10, -57, 3, 4, '#d8d2c4').r(5, -58, 4, 4, '#d8d2c4').r(-1, -60, 4, 3, '#eee8da'); p.r(-6, -53, 13, 4, '#5c361e').e(-1, -51, 3, 2, '#7ac0c8').e(5, -51, 3, 2, '#7ac0c8'); p.r(0, -44, 6, 1, '#b8b0a0').r(-2, -47, 2, 1, '#a88a7a').r(2, -47, 2, 1, '#a88a7a');
      p.line(-2, -38, 1, -32, '#d6a347').r(0, -32, 2, 4, '#f4d27a').poly([4, -38, 8, -38, 12, -26, 8, -24], '#e8dfc6').r(9, -27, 4, 4, '#f0c8a2').r(12, -31, 6, 6, '#f3ead2').r(18, -30, 2, 3, '#f3ead2').r(13, -31, 4, 1, '#4a2a1c');
    },
    lucie(p, f, talk) {
      p.r(-4, -9, 3, 7, '#f3ead2').r(1, -9, 3, 7, '#f3ead2').r(-5, -2, 5, 2, '#3b201b').r(1, -2, 5, 2, '#3b201b');
      p.poly([-5, -24, 5, -24, 9, -8, -8, -8], '#4a86b8').poly([-5, -24, -1, -24, -3, -8, -8, -8], '#356a98').r(-3, -25, 7, 3, '#fff8e6').r(-2, -15, 4, 3, '#6b4a32').r(4, -12, 3, 2, '#6b4a32').r(-8, -9, 17, 1, '#fff8e6');
      face(p, 0, -25, '#f7cfa8', '#dca57e', talk, { h: 11 }); p.e(0, -36, 7, 4, '#b0522c').r(-6, -36, 3, 8, '#8e3f22').line(-6, -30, -9, -20, '#b0522c', 3).line(6, -30, 9, -21, '#8e3f22', 2).r(-10, -20, 4, 2, '#e0564a').r(8, -21, 4, 2, '#e0564a').r(3, -29, 2, 1, '#8a5a3a').r(5, -26, 1, 1, '#8a5a3a');
      p.poly([4, -22, 7, -22, 11, -15, 8, -14], '#4a86b8').r(9, -16, 3, 3, '#a87a56');
    },
    lucie76(p, f, talk, o) {
      p.poly([-9, -38, 9, -38, 12, 0, -12, 0], '#2f8a88').poly([-9, -38, -3, -38, -4, 0, -12, 0], '#22686a').r(-4, -43, 9, 6, '#3aa39a');
      face(p, 0, -42, '#f0c6a2', '#cc9a76', talk); p.e(-1, -55, 9, 5, '#b89a8a').r(-8, -55, 4, 14, '#9a7c70').r(6, -54, 3, 9, '#b89a8a').line(-7, -42, -9, -28, '#b89a8a', 3).r(-10, -28, 4, 2, '#e0564a').r(-5, -56, 6, 2, '#d8c0b4'); p.r(-2, -46, 2, 1, '#b88468').r(2, -44, 5, 1, '#c2485a');
      for (let i = 0; i < 6; i++) p.r(-5 + i * 2, -36 + [0, 2, 3, 3, 2, 0][i], 2, 2, i % 2 ? '#f0a030' : '#e0564a'); if (o && o.joie) p.r(2, -45, 5, 1, '#c2485a').r(1, -46, 1, 1, '#c2485a').r(7, -46, 1, 1, '#c2485a');
    },
    josiane(p, f, talk) {
      p.r(-7, -10, 5, 8, '#d9a883').r(2, -10, 5, 8, '#f0c6a2').r(-9, -3, 8, 3, '#b0488a').r(2, -3, 8, 3, '#d060a4');
      p.poly([-11, -38, 11, -38, 14, -9, -14, -9], '#7a8a3a').poly([-11, -38, -4, -38, -6, -9, -14, -9], '#5e6c2a').poly([-7, -32, 8, -32, 11, -7, -9, -7], '#fff0c8'); for (const [x, y] of [[-4, -26], [3, -22], [-2, -15], [6, -13], [2, -29]]) p.e(x, y, 2, 2, '#e8702a').r(x - 1, y, 1, 1, '#ffd23a');
      face(p, 0, -39, '#f2bc98', '#cf9370', talk, { w: 12, h: 13 }); p.e(0, -52, 9, 5, '#e8702a').r(-8, -52, 4, 7, '#c2541c').r(-9, -46, 4, 3, '#e8702a').r(-4, -50, 4, 2, '#d8b060').r(1, -51, 5, 2, '#d8b060').r(5, -45, 3, 2, '#e88a7a').r(2, -42, 4, talk ? 2 : 1, '#d0304a'); for (const x of [-4, 1, 5]) p.r(x, -55, 2, 2, '#fff0c8');
      p.poly([-13, -36, -8, -36, -11, -20, -17, -22], '#7a8a3a').r(-19, -24, 7, 8, '#f0d040');
    },
    pommeroy(p, f, talk) {
      p.e(1, -26, 21, 24, '#e8702a').e(-2, -26, 17, 20, '#a83c14').r(-2, -6, 6, 5, '#c8ccd8').e(1, -1, 13, 2, '#9aa0b0');
      p.poly([-9, -34, 9, -34, 10, -12, -10, -12], '#241f30').poly([-9, -34, -4, -34, -5, -12, -10, -12], '#181422').r(-14, -15, 20, 6, '#4a4258').r(-16, -15, 5, 13, '#3a3346').r(-18, -3, 8, 3, '#14101c').r(-4, -37, 8, 5, '#241f30');
      face(p, -1, -35, '#f0ceb0', '#cfa282', talk); p.r(-7, -42, 3, 4, '#f0ceb0').r(-3, -36, 6, 4, '#4a3428').r(-1, -32, 3, 2, '#4a3428').r(-4, -40, 9, 1, '#4a3428').e(1, -49, 10, 4, '#241f30').r(0, -55, 2, 3, '#241f30').ring(-1, -43, 2, 2, '#f4d27a');
      p.poly([-10, -30, -5, -30, -8, -18, -14, -20], '#241f30').r(-16, -22, 5, 4, '#f0ceb0').r(-20, -27, 9, 6, '#f3ead2').r(-19, -25, 6, 1, '#8a84a0');
    },
    thierry(p, f, talk, o) {
      p.r(-9, -7, 9, 5, '#8a5a3a').r(1, -7, 9, 5, '#a86f48').r(-11, -4, 5, 4, '#f3ead2').r(8, -4, 5, 4, '#f3ead2').r(-6, -10, 13, 5, '#6b4a2a');
      p.r(-6, -22, 13, 13, '#c9a040'); for (let i = 0; i < 4; i++) p.r(-6, -21 + i * 3, 13, 1, '#7a3a1c'); p.r(-6, -22, 4, 13, 'rgba(60,20,10,.3)');
      face(p, 0, -22, '#f7d3b2', '#dcaa86', talk, { h: 11 }); p.e(0, -33, 8, 5, '#e6c25a').r(-7, -33, 4, 7, '#c69c3a').r(-4, -31, 11, 3, '#e6c25a'); if (o && o.train) p.r(0, -25, 5, 1, '#a83a3a').r(5, -26, 1, 1, '#a83a3a'); else p.r(-3, -29, 3, 1, '#a8803a').r(2, -29, 4, 1, '#a8803a');
      p.poly([4, -20, 7, -20, 12, -11, 8, -10], '#c9a040').r(10, -12, 3, 3, '#f7d3b2');
    },
    thierry26(p, f, talk, o) {
      const T = o && o.train, c = T ? '#3f7a58' : '#5a6278', d = T ? '#2c5a42' : '#444a5e';
      p.r(-6, -18, 6, 16, '#2c3040').r(1, -18, 6, 16, '#383d50').r(-7, -2, 8, 2, '#101218').r(1, -2, 8, 2, '#101218');
      p.poly([-9, -40, 9, -40, 10, -15, -10, -15], c).poly([-9, -40, -3, -40, -4, -15, -10, -15], d).poly([-3, -40, 4, -40, 1, -28], '#f3efe2').r(0, -38, 2, 9, T ? '#e0a030' : '#a83a3a');
      face(p, 0, -41, '#f0c8a8', '#cb9c7c', talk, { w: 12 }); p.r(-6, -54, 3, 9, '#cfc8bc').r(-5, -54, 12, 2, '#e2dcd0').r(-3, -44, 10, 3, '#e2dcd0').r(0, -43, 5, talk ? 2 : 1, '#8a3a3a');
      if (T) p.r(-7, -58, 14, 5, '#24345a').r(-6, -60, 11, 2, '#34487a').r(-3, -54, 12, 2, '#101828').r(0, -57, 3, 3, '#f4d27a').poly([-12, -36, -7, -38, -8, -24, -13, -24], d).r(-14, -26, 6, 4, '#c23a30');
      else p.r(-5, -48, 4, 1, '#5a4a40').r(1, -48, 4, 1, '#5a4a40').poly([-12, -37, -7, -39, -9, -25, -14, -26], d).e(-15, -22, 7, 5, '#f3efe2').r(-22, -19, 14, 2, '#cdc6b2').r(-16, -27, 3, 2, '#e8702a');
    },
    samia(p, f, talk) {
      p.r(-6, -18, 6, 14, '#34507a').r(1, -18, 6, 14, '#426294').r(-7, -5, 7, 5, '#8a5a2a').r(1, -5, 8, 5, '#a87038').r(-6, -13, 6, 2, '#ffe08a').r(1, -13, 6, 2, '#ffe08a');
      p.poly([-9, -39, 9, -39, 9, -16, -9, -16], '#ff7a1e').poly([-9, -39, -4, -39, -4, -16, -9, -16], '#cc5a10').r(-9, -29, 18, 3, '#fff0a0').r(-5, -39, 3, 23, '#fff0a0').r(4, -39, 3, 23, '#fff0a0').r(-1, -39, 3, 23, '#34405a');
      face(p, 0, -41, '#c98a5e', '#a86a44', talk); p.r(-7, -51, 3, 9, '#241a20').line(-7, -44, -9, -30, '#241a20', 3).r(-3, -50, 4, 1, '#241a20').r(2, -50, 4, 1, '#241a20'); p.e(0, -55, 9, 5, '#fff6e0').r(-9, -53, 20, 2, '#e2d6b8').r(-2, -60, 5, 3, '#e2d6b8').r(3, -57, 4, 3, '#ffd23a');
      p.poly([4, -37, 9, -37, 12, -26, 8, -24], '#34405a').r(9, -27, 4, 5, '#8a5a2a').r(12, -29, 8, 5, '#e2b070').r(12, -27, 8, 1, '#7ab050');
    },
  };
  const FLOAT = { fantome: 1 };

  const cache = new Map();
  // Dessine un personnage avec un contour, et garde l'image en mémoire.
  function person(ctx, id, x, y, dir, f, talk, o) {
    o = o || {};
    const anim = FLOAT[id], key = anim ? null : [id, dir, f, talk, o.train, o.louche, o.joie, o.bag].join();
    let c = key && cache.get(key);
    if (!c) {
      c = (anim && cache.get('tmp')) || mk(72, 80); if (anim) cache.set('tmp', c);
      const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 72, 80);
      const q = pen(g); if (dir < 0) g.setTransform(-1, 0, 0, 1, 72, 0);
      g.translate(36, 78); if (anim) o = Object.assign({ dir }, o); people[id](q, f || 0, talk, o);
      const im = g.getImageData(0, 0, 72, 80), d = im.data, src = new Uint8Array(72 * 80), col = anim ? [84, 112, 160, 230] : [20, 14, 26, 255];
      for (let i = 0; i < src.length; i++) src[i] = d[i * 4 + 3] > 120 ? 1 : 0;
      for (let i = 0; i < src.length; i++) if (!src[i]) {
        const X = i % 72; if ((X && src[i - 1]) || (X < 71 && src[i + 1]) || src[i - 72] || src[i + 72]) { d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = col[3]; }
      }
      g.putImageData(im, 0, 0); if (key) cache.set(key, c);
    }
    ctx.save(); if (anim) ctx.globalAlpha = 0.84 * (o.alpha == null ? 1 : o.alpha);
    ctx.drawImage(c, Math.round(x) - 36, Math.round(y) - 78); ctx.restore();
  }

  /* --------------------------------------- Décor : pièces communes par époque */
  // e = 0 : 1926, 1 : 1976, 2 : 2026 en ruine, 3 : 2026 rouvert.
  const WOOD = [['#5e2c22', '#7c3e2c', '#3a1a18', '#a85c3c'], ['#6e4420', '#8c5a2a', '#432812', '#b87c3e'], ['#2e2c3a', '#3c3a4c', '#1c1a26', '#56546a'], ['#5e2c22', '#7c3e2c', '#3a1a18', '#a85c3c']];
  function rnd(seed) { let q = seed; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; }
  function fan(p, x, y, c, d) { for (let i = 0; i < 4; i++) p.r(x - 1 - i, y - i, 3 + i * 2, 1, i % 2 ? c : d); p.r(x, y - 5, 1, 1, c); }
  function paper(p, x, y, w, h, e) {        // papier peint
    const X = p.ctx; X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip();
    if (e === 0 || e === 3) {
      p.grad(x, y, w, h, e ? ['#163c44', '#1f5256', '#2e6c68'] : ['#5c2f2c', '#7c4334', '#9a5c40']);
      for (let j = 0; j * 14 < h + 14; j++) for (let i = 0; i * 18 < w + 18; i++) fan(p, x + i * 18 + (j % 2) * 9, y + j * 14 + 8, e ? '#4c8c7c' : '#c08a4e', e ? '#3a7a70' : '#a87040');
    } else {
      p.grad(x, y, w, h, ['#a8481e', '#c4642a', '#d67e38']);
      for (let j = 0; j * 24 < h + 24; j++) for (let i = 0; i * 24 < w + 24; i++) { const cx = x + i * 24 + 6, cy = y + j * 24 + 10; if ((i + j) % 2) p.e(cx, cy, 10, 10, '#8a3412').e(cx, cy, 7, 7, '#eaa444').e(cx, cy, 3, 3, '#8a3412'); else p.e(cx, cy, 10, 10, '#e0903a').e(cx, cy, 6, 6, '#6e2a10').e(cx, cy, 3, 3, '#f4c460'); }
    }
    X.restore();
  }
  function torn(p, x, y, w, h, e, seed) {   // lambeau d'une ancienne couche, tout fané
    const R = rnd(seed), X = p.ctx, pts = []; X.save(); X.beginPath();
    for (let i = 0; i <= 6; i++) pts.push([x + w * i / 6, y + R() * 7]); for (let i = 6; i >= 0; i--) pts.push([x + w * i / 6 + R() * 5, y + h - R() * h * 0.4]);
    pts.forEach((q, i) => (i ? X.lineTo(Math.round(q[0]), Math.round(q[1])) : X.moveTo(Math.round(q[0]), Math.round(q[1])))); X.closePath(); X.clip(); paper(p, x, y, w + 6, h, e); X.globalAlpha = 0.62; X.fillStyle = '#26304a'; X.fillRect(x, y, w + 6, h); X.restore();
  }
  function crack(p, x, y, n, seed, c) { const R = rnd(seed); for (let i = 0; i < n; i++) { const a = x + (R() - 0.5) * 14, b = y + 4 + R() * 9; p.line(x, y, a, b, c || '#141a2a'); x = a; y = b; } }
  function wall(p, W, e, seed) {
    const w = WOOD[e];
    if (e === 2) { p.grad(0, 0, W, 98, ['#1a2236', '#27324c', '#37465f']); p.speck(0, 0, W, 96, '#44546e', W / 3, seed + 2, 4); const R = rnd(seed || 5); for (let x = 6; x < W - 40; x += 74) torn(p, x + R() * 20, R() * 22, 34 + R() * 30, 34 + R() * 44, R() < 0.5 ? 1 : 0, 3 + x); for (let x = 40; x < W; x += 120) crack(p, x + R() * 30, 6, 7, 17 + x); } else paper(p, 0, 0, W, 98, e);
    p.r(0, 0, W, 6, w[2]).r(0, 6, W, 2, w[3]);
    p.r(0, 98, W, 34, w[0]).r(0, 96, W, 3, w[3]).r(0, 128, W, 4, w[2]);
    for (let x = 0; x < W; x += 28) p.r(x + 3, 103, 22, 21, w[2]).r(x + 4, 104, 21, 20, w[1]).r(x + 6, 107, 16, 14, w[0]);
    if (e === 2) p.speck(0, 98, W, 30, '#1c1a26', W / 4, 9, 8);
  }
  function floor(p, W, e, kind) {
    if (kind === 'bois') { const c = [['#8a5a38', '#6b4229', '#4a2c1e', '#3a2018'], ['#8c5c30', '#6e4422', '#4c2c16', '#3a2010'], ['#4a4a5c', '#383848', '#262634', '#1c1a26'], ['#8a5a38', '#6b4229', '#4a2c1e', '#3a2018']][e]; p.grad(0, 132, W, 48, c.slice(0, 3)); for (let i = 0, y = 133; y < 180; i++, y += 5 + i * 2) { p.r(0, y, W, 1, c[3]); for (let x = (i * 53) % 70; x < W; x += 78 + i * 6) p.r(x, y, 1, 6 + i * 2, c[3]); } } else if (e === 1 && kind !== 'carrelage') {
      p.grad(0, 132, W, 48, ['#8a4a1e', '#6e3818', '#4c2412']); for (let j = 0, y = 137, h = 4; y < 180; j++, y += h * 2 + 3, h += 1.5) for (let x = (j % 2) * 15; x < W; x += 30) p.e(x, y, 10, h, '#a85c22').e(x, y, 6, h * 0.55, '#d88a34').e(x, y, 2, h * 0.25, '#5c2c14');
    } else {
      const c = [['#d8c09a', '#8c4a3c', '#b49a78'], ['#d8a850', '#8c6a28', '#b08838'], ['#5a657c', '#3a4256', '#4a5468'], ['#dccaa4', '#2f6a66', '#b8a884']][e]; p.r(0, 132, W, 48, c[1]);
      for (let j = 0, y = 132, h = 5; y < 180; j++, y += h, h += 2.2) for (let i = -1, w = 20 + j * 4; i * w < W; i++) if ((i + j) % 2) p.r(i * w + (W / 2) % w, y, w, h, j < 1 ? c[2] : c[0]);
    }
    if (e === 2) { p.a(0.45, () => p.grad(0, 132, W, 48, ['#1a2236', '#222a40', '#12172a'])); p.speck(0, 136, W, 42, '#7a88a4', W / 9, 23, 3).speck(0, 136, W, 42, '#141a2a', W / 5, 31, 6); for (let x = 50; x < W; x += 130) crack(p, x, 134, 5, x, '#141a2a'); }
    p.a(0.35, () => p.grad(0, 132, W, 5, ['#0c0810', '#3a2a24']));
  }
  function door(p, x, y, w, h, e, o) {
    const c = WOOD[e]; o = o || {}; p.r(x - 4, y - 4, w + 8, h + 4, c[2]).r(x - 4, y - 4, w + 8, 2, c[3]).r(x, y, w, h, e === 1 ? '#c88a3a' : c[1]).r(x, y, 2, h, c[3]);
    if (e === 1) p.e(x + w / 2, y + 22, 8, 8, '#6e3818').e(x + w / 2, y + 22, 6, 6, o.vue || '#f4c460').r(x + 4, y + 42, w - 8, 2, '#8a5a24').r(x + 4, y + 50, w - 8, 2, '#8a5a24');
    else for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) p.r(x + 5 + j * (w / 2 - 2), y + 7 + i * (h / 2 - 2), w / 2 - 8, h / 2 - 12, c[2]).r(x + 6 + j * (w / 2 - 2), y + 8 + i * (h / 2 - 2), w / 2 - 9, h / 2 - 13, o.vue && !i ? o.vue : c[0]);
    p.r(x + w - 6, y + h / 2, 3, 3, e === 2 ? '#6a6a80' : '#f0c45a');
    if (e === 2) p.line(x + 3, y + 12, x + w - 6, y + 26, '#6a6478', 4).line(x + 4, y + 13, x + w - 6, y + 27, '#4a4658', 1);
    if (o.t) { p.r(x + w / 2 - 14, y - 14, 28, 9, e === 2 ? '#2e2c3a' : c[2]); label(p, o.t, x + w / 2 - o.t.length * 2, y - 12, e === 2 ? '#7a7890' : '#f4d27a'); }
  }
  // Ce qui est dehors : on retient les pixels de ciel, puis on retire tout ce qui a été dessiné par-dessus.
  let ciel = null; const vitres = {};
  const pixels = (p, r) => new Uint32Array(p.ctx.getImageData(r[0], r[1], r[2], r[3]).data.buffer);
  function dehors(p, x, y, w, h) { ciel = { r: [x, y, w, h], px: pixels(p, [x, y, w, h]) }; }
  function vitre(p, id) { const c = ciel, now = pixels(p, c.r); vitres[id] = { r: c.r, ok: c.px.map((v, i) => (v === now[i] ? 1 : 0)) }; ciel = null; }
  function neige(p, id, t, n) {
    const m = vitres[id]; if (!m) return; const [x, y, w, h] = m.r;
    flocons(x, w, y, y + h, t, n, (a, b, k) => { for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const u = a + i - x, v = b + j - y; if (u >= 0 && v >= 0 && u < w && v < h && m.ok[v * w + u]) p.r(a + i, b + j, 1, 1, '#eaf2fc'); } });
  }
  function windowSnow(p, x, y, w, h, e, broken) {
    const c = WOOD[e]; p.r(x - 4, y - 4, w + 8, h + 8, c[2]).grad(x, y, w, h, ['#0c1430', '#1c2c54', '#3c5480']); dehors(p, x, y, w, h); p.r(x, y + h - 8, w, 8, '#dce8f4').e(x + w * 0.3, y + h - 8, w * 0.3, 4, '#dce8f4').e(x + w * 0.76, y + h - 7, w * 0.23, 5, '#c4d6ea');
    if (broken) p.poly([x + 3, y + 3, x + w / 2 - 3, y + 6, x + w / 3, y + h / 2 - 6, x + 5, y + h / 3], '#060a18').line(x + w / 2 - 3, y + 6, x + w / 2 + 5, y + 18, '#9cb4d4');
    p.r(x + w / 2 - 1, y, 3, h, c[1]).r(x, y + h / 2, w, 3, c[1]).r(x - 6, y + h + 4, w + 12, 3, c[3]);
    if (e < 2 || e === 3) { const k = e === 1 ? ['#7a8a3a', '#5e6c2a'] : ['#a83a30', '#7c2620']; p.poly([x - 8, y - 8, x + 9, y - 8, x + 5, y + h * 0.5, x + 1, y + h + 6, x - 8, y + h + 6], k[0]).r(x - 8, y - 8, 4, h + 14, k[1]).poly([x + w + 8, y - 8, x + w - 9, y - 8, x + w - 5, y + h * 0.5, x + w - 1, y + h + 6, x + w + 8, y + h + 6], k[0]).r(x + w + 4, y - 8, 4, h + 14, k[1]).r(x - 12, y - 10, w + 24, 3, '#d6a347'); }
  }
  function lamp(p, x, y, e) {               // plafonnier
    if (e === 2) { p.r(x, 0, 1, y - 4, '#141a2a').line(x, y - 4, x + 5, y + 2, '#141a2a').r(x + 3, y + 2, 5, 3, '#3a4256'); return; }
    p.r(x, 0, 2, y, '#2a1a1a'); if (e === 1) p.e(x + 1, y + 6, 13, 9, '#f4f0e0').e(x + 1, y + 7, 10, 6, '#ffd98a').r(x - 6, y - 3, 14, 3, '#e8702a');
    else { p.r(x - 14, y, 30, 2, '#d6a347'); for (const k of [-12, -2, 8]) p.poly([x + k, y + 2, x + k + 8, y + 2, x + k + 6, y + 10, x + k + 2, y + 10], '#ffe6a8').r(x + k + 3, y + 10, 2, 2, '#d6a347'); }
  }
  function lampGlow(p, x, y, e) { if (e !== 2) p.glow(x + 1, y + 6, 66, e === 1 ? '#3a200c' : '#3a240e', 0.42); }
  function debris(p, x, y, n, seed) { const R = rnd(seed); for (let i = 0; i < n; i++) { const a = x + R() * 44, b = y - R() * R() * 20, s = 4 + R() * 9; p.poly([a, b, a + s, b - s * 0.6, a + s * 1.5, b + 1, a + s * 0.8, b + s * 0.5], R() < 0.5 ? '#5a667e' : '#424c62').line(a, b, a + s, b - s * 0.6, '#8292ac'); } }
  const GL = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101110100110101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', X: '101101010101101', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 6: '011100110101010', 7: '111001010010010', 9: '010101011001110' };
  function label(p, str, x, y, c) { for (const ch of str) { const g = GL[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') p.r(x + i % 3, y + Math.floor(i / 3), 1, 1, c); x += 4; } }

  function lift(p, x, e, f) {
    const g = e === 2 ? ['#5a5a70', '#3a3a4c', '#2a2a38'] : e === 1 ? ['#d8a850', '#9a6c2a', '#5c3a14'] : ['#f0c45a', '#b8863a', '#6b4420'];
    p.r(x - 6, 24, 76, 108, g[2]).r(x - 6, 24, 76, 3, g[0]).r(x - 3, 28, 70, 104, g[1]).r(x, 38, 64, 94, '#140f22');
    p.e(x + 32, 30, 16, 8, g[1]).e(x + 32, 30, 13, 6, '#1c1430').line(x + 32, 32, x + 26, 25, g[0]); for (let i = 0; i < 5; i++) p.r(x + 20 + i * 6, 27 - (i === 2 ? 2 : i % 4 ? 1 : 0), 1, 2, g[0]);
    p.grad(x + 6, 62, 52, 70, e === 2 ? ['#2c3c66', '#46609a'] : ['#7a4a8a', '#c07a9a']).r(x + 6, 60, 52, 3, g[0]); p.a(0.5, () => p.r(x + 30, 63, 4, 69, '#fff0c8'));
    for (let i = 0; i <= 8; i++) p.r(x + i * 8 - (i === 8 ? 1 : 0), 38, 1, 94, g[0]); for (let i = 0; i < 7; i++) { p.line(x, 44 + i * 13, x + 63, 50 + i * 13, g[1]); }
    p.r(x + 31, 38, 2, 94, g[0]).r(x - 2, 128, 68, 4, g[0]).r(x + 70, 82, 5, 9, g[0]).r(x + 71, 84, 3, 2, '#e0402c');
    if (e === 1) p.r(x + 14, 82, 36, 12, '#fff0c8').r(x + 15, 83, 34, 10, '#e0402c'), label(p, 'EN PANNE', x + 16, 86, '#fff');
  }
  function clock(p, x, e, f) {
    const c = WOOD[e]; p.r(x, 46, 26, 86, c[2]).r(x + 2, 48, 22, 82, c[1]).poly([x - 2, 46, x + 13, 34, x + 28, 46], c[2]).poly([x + 1, 45, x + 13, 37, x + 25, 45], c[1]).e(x + 13, 60, 10, 10, e === 2 ? '#6a6a80' : '#d6a347').e(x + 13, 60, 8, 8, e === 2 ? '#aab4c8' : '#fff6e0');
    for (let i = 0; i < 12; i += 3) p.r(x + 12.5 + Math.sin(i / 6 * Math.PI) * 6, 59.5 - Math.cos(i / 6 * Math.PI) * 6, 1, 1, INK); p.r(x + 6, 76, 14, 44, '#1c1220').r(x + 12, 78, 2, 26, '#d6a347').e(x + 13, 106, 4, 4, e === 2 ? '#6a6a80' : '#f0c45a');
    if (e !== 2) p.r(x + 12, 53, 2, 8, INK).r(x + 13, 55, 1, 6, INK); else if (f.horloge) p.r(x + 10, 52, 1, 3, INK).r(x + 12, 52, 1, 3, INK).r(x + 10, 55, 3, 1, INK).r(x + 11, 55, 1, 6, INK).r(x + 14, 52, 2, 6, '#3a4668').r(x + 14, 58, 1, 3, INK); else p.r(x + 12, 59, 2, 2, INK);
    if (e === 1) { for (const [a, b, g] of [[-9, 6, '#3f7a2a'], [9, 6, '#3f7a2a'], [-6, -1, '#5fa03a'], [6, -1, '#5fa03a'], [0, -5, '#7cc04a']]) p.line(x + 13, 26, x + 13 + a * 0.6, 20 + b, g, 3).line(x + 13 + a * 0.6, 20 + b, x + 13 + a, 23 + b, g, 2); p.r(x + 7, 27, 13, 9, '#f4f0e0').r(x + 7, 27, 4, 9, '#d0c8b0').r(x + 6, 26, 15, 2, '#fff'); }
  }
  function trainToy(p, x, y) { p.r(x, y - 7, 12, 5, '#c23a30').r(x + 8, y - 12, 6, 10, '#2f6a9a').r(x + 9, y - 11, 4, 3, '#bfe6ee').r(x + 1, y - 11, 3, 4, '#241f30').r(x - 2, y - 3, 17, 1, '#f0c45a').e(x + 3, y - 1, 2, 2, '#241f30').e(x + 10, y - 1, 2, 2, '#241f30').r(x + 16, y - 7, 9, 5, '#e0a030').e(x + 18, y - 1, 2, 2, '#241f30').e(x + 23, y - 1, 2, 2, '#241f30'); }

  /* ------------------------------------------------------------ Les lieux */
  const places = {
    hall: {
      bg(p, s, e) {
        const f = s.f, W = 560, c = WOOD[e]; wall(p, W, e, 41); floor(p, W, e);
        if (e !== 1) { p.r(300, 132, 82, 48, e === 2 ? '#3c3048' : e === 3 ? '#b8863a' : '#8c2a2c'); p.r(304, 132, 2, 48, e === 2 ? '#5a5068' : '#e0a850').r(376, 132, 2, 48, e === 2 ? '#5a5068' : '#e0a850'); }
        // escalier
        p.r(4, 26, 78, 106, '#120d1c'); for (let i = 0; i < 9; i++) p.r(4, 122 - i * 10.5, 62 - i * 5, 11, i % 2 ? c[1] : c[0]).r(4, 122 - i * 10.5, 62 - i * 5, 2, e === 1 ? '#d88a34' : e === 2 ? '#56546a' : '#a83a30');
        p.line(70, 124, 28, 34, e === 2 ? '#56546a' : '#d6a347', 3); for (let i = 0; i < 8; i++) if (e !== 2 || i % 3) p.r(66 - i * 5, 112 - i * 10, 2, 14, e === 2 ? '#3c3a4c' : c[3]); p.r(66, 92, 8, 40, c[1]).e(70, 90, 5, 5, e === 2 ? '#56546a' : '#d6a347'); p.r(8, 30, 20, 9, c[2]); label(p, '13', 14, 32, e === 2 ? '#7a7890' : '#f4d27a');
        door(p, 98, 62, 30, 70, e, { vue: e === 2 ? '#3a5a78' : '#f0b050' }); door(p, 432, 58, 36, 74, e, { vue: e === 2 ? '#3a5a78' : '#6aa86a' }); door(p, 508, 64, 30, 68, e);
        // tableau des clés
        p.r(160, 38, 80, 38, c[2]).r(162, 40, 76, 34, e === 1 ? '#5c3a14' : c[0]); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) if (e !== 2 || (i === 4 && j === 1)) p.r(166 + i * 8, 43 + j * 11, 2, 2, '#f0c45a').r(166 + i * 8, 45 + j * 11, 1, 4, '#d6a347').r(165 + i * 8, 48 + j * 11, 4, 3, e === 1 ? '#ff8a2e' : i === 4 && j === 1 ? '#e0402c' : '#f3ead2'); else p.r(166 + i * 8, 43 + j * 11, 2, 2, '#56546a');
        clock(p, 268, e, f); lift(p, 308, e, f);
        // photos
        if (f.photo && e !== 0 || f.photo && e === 0) { const fr = (x, y, w, h, k) => { p.r(x - 2, y - 2, w + 4, h + 4, e === 2 ? '#6a5a4a' : '#d6a347').r(x, y, w, h, '#e6d6b0').r(x + 1, y + h - 5, w - 2, 4, '#8a7a5a'); if (!k) p.r(x + 6, y + 4, 5, 6, '#7a5a42').r(x + 5, y + 10, 8, 8, '#5a6a7a').r(x + 16, y + 11, 11, 8, '#6b4a32').r(x + 20, y + 8, 3, 4, '#fff6c0').r(x + 21, y + 7, 1, 6, '#fff6c0'); else p.r(x + 3, y + 3, 3, 4, '#7a5a42').r(x + 2, y + 7, 5, 5, '#5a6a7a').r(x + 9, y + 2, 3, 4, '#a89a80').r(x + 8, y + 6, 5, 6, '#7a5236'); };
          fr(389, 50, 32, 22); if (f.etes && e !== 0) { fr(389, 28, 14, 14, 1); fr(407, 26, 14, 16, 1); fr(389, 80, 14, 13, 1); fr(407, 80, 14, 13, 1); } } else p.r(399, 56, 2, 3, '#c8ccd8').r(400, 59, 1, 2, '#1c1a26');
        lamp(p, 120, 16, e); lamp(p, 260, 12, e); lamp(p, 484, 18, e);
        if (e === 0) { for (let x = 0; x < W; x += 40) { for (let i = 0; i < 40; i += 2) p.r(x + i, 9 + Math.sin(i / 40 * Math.PI) * 7, 2, 3, '#2f6a3a'); p.r(x + 19, 17, 3, 3, '#e0402c').r(x, 9, 3, 3, '#f0c45a'); } p.r(480, 118, 20, 14, '#8a5a2a').r(480, 118, 20, 2, '#b8863a').r(478, 104, 16, 14, '#6b3a4a').r(478, 104, 16, 2, '#8a5264').r(484, 101, 5, 3, '#d6a347'); }
        if (e === 1) { p.r(474, 128, 28, 4, '#3a2010').r(478, 124, 2, 6, '#3a2010').r(496, 124, 2, 6, '#3a2010').r(474, 100, 28, 25, '#f4f0e0').r(477, 103, 18, 18, '#1c2c54').line(484, 100, 478, 90, '#c8ccd8').line(486, 100, 494, 90, '#c8ccd8').r(497, 105, 3, 3, '#e0402c').r(497, 111, 3, 3, '#3a2010'); p.r(150, 82, 1, 1, '#fff'); }
        if (e === 2) { debris(p, 476, 142, 9, 5); debris(p, 126, 138, 5, 8); p.poly([470, 6, 540, 6, 528, 22, 512, 14, 498, 30, 484, 16], '#0a0e1c'); }
        if (e === 3) { p.r(474, 116, 24, 16, '#e8702a').r(474, 116, 24, 2, '#ffb070').r(484, 112, 6, 4, '#241f30').r(480, 100, 16, 16, '#3a7ab0').r(486, 96, 5, 4, '#241f30'); p.r(132, 118, 14, 14, '#c25a3a'); for (const [a, b] of [[128, 96], [136, 88], [146, 92], [152, 104]]) p.line(139, 118, a, b, '#4a9a4a', 3); }
      },
      mid(p, s, e) {
        const c = WOOD[e]; p.r(146, 96, 112, 6, e === 1 ? '#e8c890' : c[3]).r(146, 96, 112, 1, e === 2 ? '#7a7890' : '#ffe6a8').r(150, 102, 104, 40, c[0]).r(150, 102, 104, 3, c[2]);
        for (let x = 154; x < 250; x += 25) p.r(x, 107, 21, 30, c[2]).r(x + 1, 108, 20, 29, e === 1 ? '#c88a3a' : c[1]); if (e !== 1) for (let x = 164; x < 250; x += 25) fan(p, x, 126, e === 2 ? '#6a6a80' : '#f0c45a', e === 2 ? '#56546a' : '#d6a347'); p.r(148, 142, 108, 3, c[2]);
        if (e === 2) p.r(186, 86, 34, 10, '#6a5a3a').r(187, 87, 32, 8, '#b8984a'), label(p, '1901', 195, 89, '#3a2a14'), p.speck(146, 95, 112, 3, '#7a88a4', 26, 5, 4);
        else p.r(158, 88, 20, 8, '#8c2a2c').r(159, 87, 18, 2, '#f3ead2').e(236, 95, 5, 4, '#f0c45a').r(235, 89, 2, 2, '#d6a347'); if (e === 1) p.r(222, 86, 0, 0, '#000').r(160, 82, 16, 12, '#e0402c').r(158, 81, 20, 4, '#f05a3c').e(168, 90, 4, 3, '#fff0c8');
      },
      anim(p, s, e, t) {
        const on = Math.sin(t / 130) + Math.sin(t / 47) > -0.6; if (on) p.a(0.25, () => p.r(314, 62, 52, 70, '#ffe6a8')); p.glow(340, 96, 40, e === 2 ? '#1c2c5a' : '#3a2030', on ? 0.35 : 0.15);
        if (e === 1) { const k = Math.floor(t / 300); for (let i = 0; i < 4; i++) p.r(478 + i * 4, 112 - ((k + i) % 3) * 2, 2, 7, ['#ff6ab0', '#ffe08a', '#6ae0e0', '#ff9a4a'][(k + i) % 4]); p.glow(486, 112, 26, '#1c2a4a', 0.5); }
        if (e === 2) snow(p, 470, 60, 0, 132, t, 12);
        if (e === 0) for (let x = 0; x < 560; x += 40) if (Math.sin(t / 400 + x) > 0.2) p.r(x + 20, 18, 1, 1, '#fff');
        if (s.f.fini || e === 3) { const a = t / 300; for (let i = 0; i < 3; i++) p.r(312 + ((i * 23 + t / 20) % 56), 46, 3, 2, '#ffe6a8'); void a; }
      },
      front(p, s, e, t) { lampGlow(p, 120, 16, e); lampGlow(p, 260, 12, e); lampGlow(p, 484, 18, e); cold(p, 560, e, 500, t); },
    },

    cuisine: {
      bg(p, s, e) {
        const f = s.f, W = 420, c = WOOD[e], T = [['#c9c6b0', '#b4b09a', '#3a6a8a'], ['#d8a03c', '#c48a2c', '#8a5a1c'], ['#4a5670', '#3e485e', '#2a3448'], ['#c9c6b0', '#b4b09a', '#3a6a8a']][e];
        p.r(0, 0, W, 132, T[1]); const R = rnd(77); for (let y = 8; y < 130; y += 10) for (let x = 0; x < W; x += 10) { if (e === 2 && R() < 0.16) p.r(x, y, 9, 9, '#2c3448'); else p.r(x, y, 9, 9, R() < 0.2 ? T[1] : T[0]).r(x, y, 9, 1, e === 2 ? '#5c6a86' : '#fff4'); }
        if (e === 1) for (let x = 0; x < W; x += 30) p.e(x + 14, 62, 4, 4, '#fff0c8').e(x + 14, 62, 2, 2, '#e8702a'); else p.r(0, 58, W, 6, T[2]); p.a(0.5, () => p.grad(0, 0, W, 60, e === 2 ? ['#0c1020', '#2a3450'] : ['#3a2418', '#9a7a50'])); p.r(0, 0, W, 6, c[2]).r(0, 128, W, 4, c[2]);
        floor(p, W, e, 'carrelage'); door(p, 14, 58, 34, 74, e, { vue: e === 2 ? '#3a5a78' : '#f0b050' });
        // hotte et fourneau
        p.poly([124, 40, 202, 40, 194, 8, 132, 8], e === 2 ? '#2e3448' : e === 1 ? '#7a8a3a' : '#8a4a34').r(122, 40, 82, 5, e === 2 ? '#4a5268' : '#d6a347');
        if (e === 0 || e === 3) { p.r(126, 92, 74, 40, '#2a2a38').r(126, 92, 74, 3, '#d6a347').r(130, 100, 30, 24, '#3a3a4c').r(166, 100, 30, 24, '#3a3a4c').r(134, 104, 22, 14, '#e2602a').r(138, 108, 14, 10, '#ffb040').r(170, 103, 22, 2, '#d6a347'); p.r(140, 76, 34, 16, '#b8683a').r(140, 76, 34, 3, '#e09a5c').r(137, 80, 3, 4, '#e09a5c').r(174, 80, 3, 4, '#e09a5c').r(142, 74, 30, 3, '#d8763a'); }
        else if (e === 1) { p.r(126, 90, 74, 42, '#f4f0e0').r(126, 90, 74, 4, '#241f30').r(132, 88, 16, 2, '#e0402c').r(176, 88, 16, 2, '#241f30').r(132, 100, 60, 24, '#3a3442').r(136, 104, 52, 16, '#241f30'); for (let i = 0; i < 5; i++) p.r(134 + i * 12, 95, 4, 3, '#e8702a'); p.r(150, 78, 22, 12, '#c8ccd8').r(148, 80, 2, 4, '#241f30').r(172, 80, 6, 2, '#241f30').r(158, 74, 5, 4, '#e0402c'); }
        else { p.r(124, 92, 76, 40, '#7a5a34'); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) p.r(126 + i * 25, 93 + j * 20, 23, 18, '#b8863a').r(126 + i * 25, 93 + j * 20, 23, 2, '#d8a85a').r(130 + i * 25, 99 + j * 20, 15, 8, '#e0402c'), label(p, 'TNT', 132 + i * 25, 101 + j * 20, '#fff'); for (let i = 0; i < 5; i++) p.r(134 + i * 5, 80, 4, 12, '#e0402c').r(136 + i * 5, 77, 1, 3, '#f3ead2'); }
        // monte-plats
        const m = e === 0 ? f.mpA : e === 1 ? f.mpB : f.mpC; p.r(62, 44, 48, 58, c[2]).r(64, 46, 44, 54, e === 2 ? '#56546a' : '#b8863a').r(68, 52, 36, 44, '#120d1c').r(66, 48, 40, 3, e === 2 ? '#7a7890' : '#ffe6a8');
        if (m) p.r(70, 78, 32, 3, '#c8ccd8').r(76, 72, 20, 6, '#e8ecf4').e(86, 72, 9, 5, '#e8ecf4').r(85, 66, 2, 2, '#d6a347').r(85, 52, 2, 14, '#8a7a5a');
        else if (e === 1) { for (let i = 0; i < 9; i++) p.e(72 + (i * 13) % 30, 62 + (i * 17) % 32, 7, 6, i % 2 ? '#8a7a64' : '#a8967c'); } else if (e === 2) p.line(62, 58, 108, 68, '#8a6a44', 6).line(62, 84, 108, 72, '#7a5c3a', 6).line(62, 92, 108, 94, '#8a6a44', 5).r(66, 59, 2, 2, '#c8ccd8').r(104, 69, 2, 2, '#c8ccd8').r(66, 84, 2, 2, '#c8ccd8'); else p.r(70, 78, 32, 3, '#8a7a5a').r(85, 52, 2, 26, '#8a7a5a');
        if (e === 0) { p.r(108, 68, 5, 5, '#6b4420'); if (m) p.line(110, 70, 118, 76, '#8a8fa0', 3).r(117, 74, 3, 8, '#7a4a2a'); }
        if (e === 1) { p.r(112, 108, 10, 11, '#f4f0e0').r(114, 112, 2, 2, INK).r(118, 112, 2, 2, INK); if (!f.prise) p.r(114, 111, 6, 5, '#241f30').line(118, 116, 122, 131, '#241f30', 2).line(122, 131, 200, 132, '#241f30', 1).line(200, 132, 340, 130, '#241f30', 1); }
        if (e === 2 && !f.gotBiche) p.line(112, 122, 124, 106, '#e0402c', 3).line(124, 106, 128, 107, '#e0402c', 3).r(111, 121, 4, 3, '#c8ccd8');
        // affiche
        if (e === 1) p.r(212, 34, 32, 40, '#fff0c8').r(214, 36, 28, 10, '#e8702a').r(218, 50, 20, 12, '#7a8a3a').r(221, 53, 14, 6, '#241f30'), label(p, '1976', 220, 66, '#c2304a'), label(p, 'MODERN', 216, 39, '#fff'), p.ring(227, 68, 11, 5, '#e0402c'); else if (e === 2) p.poly([212, 34, 236, 34, 244, 44, 236, 60, 222, 56, 212, 66], '#7a7480').r(214, 36, 20, 8, '#6a5054'); else p.r(212, 34, 32, 40, '#2a1a1a').r(214, 36, 28, 36, '#f3ead2').r(218, 40, 20, 2, '#8c2a2c').r(218, 46, 18, 1, INK).r(218, 51, 14, 1, INK).r(218, 56, 17, 1, INK).line(217, 57, 237, 55, '#8c2a2c');
        // plan de travail (au mur, derrière les personnages)
        const top = e === 1 ? '#ff9440' : e === 2 ? '#56607a' : '#d8a870'; p.r(228, 98, 102, 5, top).r(228, 98, 102, 1, e === 2 ? '#8292ac' : '#fff0c8').r(232, 103, 94, 29, e === 1 ? '#8a5a1c' : c[0]); for (let i = 0; i < 3; i++) p.r(235 + i * 31, 107, 27, 21, c[2]).r(236 + i * 31, 108, 26, 20, e === 1 ? '#e8c890' : c[1]).r(246 + i * 31, 111, 6, 2, e === 2 ? '#6a6a80' : '#f0c45a');
        if (e === 0) { p.e(249, 95, 10, 3, '#e8ecf4').e(248, 90, 8, 6, '#c27a3a').e(255, 88, 3, 4, '#d89050').r(256, 82, 2, 4, '#fff'); if (!f.gotVin) p.r(273, 80, 8, 18, '#3a1424').r(275, 74, 4, 7, '#3a1424').r(275, 73, 4, 2, '#e0402c').r(273, 86, 8, 6, '#f3ead2').r(274, 80, 1, 17, '#8a3a54'); if (!f.gotCouverts) p.r(298, 86, 1, 12, '#e4eaf4').r(297, 84, 3, 4, '#e4eaf4').r(303, 84, 2, 14, '#e4eaf4').r(308, 86, 1, 12, '#e4eaf4').r(307, 84, 3, 4, '#e4eaf4').r(313, 84, 2, 14, '#e4eaf4').r(294, 96, 24, 2, '#8c2a2c'); }
        if (e === 1) { if (!f.gotAvocat) p.e(248, 96, 10, 2, '#fff').e(248, 92, 8, 4, '#3a6a2a').e(248, 91, 6, 3, '#c0d86a').r(244, 87, 4, 3, '#ff8a7a').r(249, 86, 4, 3, '#ff8a7a').r(246, 89, 6, 2, '#ffb0b0'); p.r(270, 84, 10, 14, '#e0402c').r(270, 88, 10, 5, '#fff0c8').r(284, 88, 9, 10, '#7a8a3a').r(284, 90, 9, 4, '#fff0c8').r(300, 86, 20, 12, '#f4f0e0').r(302, 88, 11, 8, '#241f30').r(315, 89, 3, 2, '#e8702a'); }
        if (e === 2) { p.r(264, 94, 14, 4, '#7a88a4').r(290, 106, 28, 14, '#141a2a').r(290, 118, 28, 5, '#56607a'); crack(p, 300, 64, 4, 9); }
        // meuble
        if (e === 0 || e === 3) { p.r(338, 46, 48, 86, c[2]).r(340, 48, 44, 82, c[1]).r(343, 52, 38, 40, '#2a1a1a'); for (let j = 0; j < 3; j++) { p.r(343, 63 + j * 13, 38, 2, c[3]); for (let i = 0; i < 5; i++) p.e(347 + i * 8, 59 + j * 13, 3, 4, '#e8ecf4').e(347 + i * 8, 59 + j * 13, 1, 2, '#6a9ac0'); } p.r(343, 98, 18, 28, c[0]).r(363, 98, 18, 28, c[0]).r(358, 110, 2, 3, '#f0c45a').r(364, 110, 2, 3, '#f0c45a'); }
        else if (e === 1) p.r(336, 60, 54, 72, '#f4f0e0').r(336, 60, 5, 72, '#d0c8b0').r(336, 84, 54, 2, '#b8b098').r(382, 70, 3, 10, '#c8ccd8').r(382, 92, 3, 16, '#c8ccd8').r(350, 55, 28, 5, '#fff').r(352, 60, 24, 5, '#fff').r(356, 42, 16, 14, '#d6a347').r(358, 44, 12, 10, '#f4f0e0').r(361, 46, 6, 7, '#d0c8b0').r(344, 90, 14, 8, '#e8702a');
        else { p.poly([330, 6, 396, 6, 388, 20, 372, 14, 360, 28, 344, 16], '#0a0e1c'); debris(p, 336, 132, 14, 12); debris(p, 342, 122, 8, 3); }
        lamp(p, 96, 14, e); lamp(p, 280, 14, e);
      },
      anim(p, s, e, t) {
        if (e === 0) { const k = Math.sin(t / 90); p.r(140, 112 + k, 3, 4, '#ffe9a0').r(147, 111 - k, 3, 5, '#ffe9a0'); for (let i = 0; i < 4; i++) { const a = (t / 1800 + i / 4) % 1; p.a(0.35 * (1 - a), () => p.e(152 + i * 4 + Math.sin(a * 5 + i) * 5, 72 - a * 22, 4 + a * 4, 3 + a * 2, '#f3ead2')); } p.glow(146, 110, 34, '#40200c', 0.35); }
        if (e === 1) p.r(385, 124, 2, 2, Math.sin(t / 300) > 0 && !s.f.prise ? '#5fe07a' : '#1c3a20');
        if (e === 2) { snow(p, 336, 54, 6, 132, t, 10); if (!s.f.plombs) p.a(0.13, () => p.poly([206, 20, 212, 20, 190, 150, 40, 150], '#fff6c0')), p.r(208, 6, 2, 10, '#141a2a').r(204, 16, 10, 7, '#ffb020').r(204, 21, 10, 2, '#fff6c0'); }
      },
      front(p, s, e, t) { lampGlow(p, 96, 14, e); lampGlow(p, 280, 14, e); cold(p, 420, e, 360, t); },
    },

    chambre: {
      bg(p, s, e) {
        const f = s.f, W = 420, c = WOOD[e];
        if (e === 1) paper(p, 0, 0, W, 132, 1); else if (e === 2) { wall(p, W, 2, 88); p.grad(0, 0, W, 6, ['#0a0e1c', '#0a0e1c']); } else { p.grad(0, 0, W, 132, ['#cdbf9e', '#e2d6b8', '#eee4ca']); p.a(0.4, () => { for (let x = 0; x < W; x += 56) p.r(x, 8, 1, 122, '#b8a884'); }); p.r(0, 26, W, 2, '#b8863a'); }
        p.r(0, 0, W, 6, c[2]).r(0, 6, W, 2, c[3]).r(0, 124, W, 8, c[0]).r(0, 124, W, 2, c[3]); floor(p, W, e, e === 1 ? 'moquette' : 'bois');
        if (e === 0 && f.cire) p.a(0.45, () => { for (let i = 0; i < 9; i++) p.poly([188 + i * 12, 134, 194 + i * 12, 134, 184 + i * 12, 178, 176 + i * 12, 178], i % 2 ? '#fff0c8' : '#ffd98a'); });
        door(p, 14, 58, 34, 74, e, {}); p.r(24, 44, 14, 9, c[2]); label(p, '13', 28, 46, '#f4d27a');
        // le mur
        if (e === 0) p.r(204, 30, 74, 74, '#f8f2e0').r(204, 30, 74, 1, '#fff');
        if (f.tache && !(e === 2 && !f.oeuvre)) stain(p, 240, 62, e === 0 ? '#7c1430' : e === 1 ? '#5c1028' : '#8a1c3c', 1); if (f.tache && e === 2 && !f.oeuvre) p.a(0.25, () => stain(p, 240, 62, '#5c2038', 1));
        if (f.oeuvre && e) { p.r(200, 26, 78, 4, '#f0c45a').r(200, 100, 78, 4, '#d6a347').r(200, 26, 4, 78, '#f0c45a').r(274, 26, 4, 78, '#b8863a').r(228, 107, 28, 7, '#f3ead2').r(231, 109, 20, 1, INK).r(231, 111, 14, 1, INK); { p.r(196, 118, 3, 20, '#d6a347').r(281, 118, 3, 20, '#d6a347'); for (let i = 0; i < 82; i++) p.r(198 + i, 121 + Math.sin(i / 82 * Math.PI) * 7, 2, 2, '#c2304a'); } }
        // lit
        if (e === 0) p.r(76, 78, 4, 54, c[0]).r(166, 92, 4, 40, c[0]).r(76, 76, 6, 4, '#d6a347').r(164, 90, 8, 3, '#d6a347').r(80, 82, 4, 34, c[1]).r(80, 104, 86, 20, '#8c2a2c').r(80, 104, 86, 3, '#b8483c').r(82, 98, 26, 9, '#fff8e6').r(108, 100, 58, 5, '#f3ead2').r(80, 120, 86, 4, '#6b1c20');
        else if (e === 1) p.e(122, 118, 48, 14, '#5c2a4a').e(122, 112, 48, 13, '#8a3c6a').e(122, 109, 44, 10, '#b0588a').e(96, 101, 13, 5, '#ffd98a').e(136, 101, 13, 5, '#e8702a').r(74, 84, 5, 40, '#6e3818').e(122, 88, 46, 8, '#6e3818').e(122, 90, 42, 7, '#d88a34');
        else p.r(76, 86, 4, 46, '#4a4a5c').r(166, 98, 4, 34, '#4a4a5c').r(80, 112, 86, 4, '#5a5a70').r(80, 116, 86, 2, '#2a2a38'); if (e === 2) for (let i = 0; i < 9; i++) p.ring(86 + i * 9, 108, 3, 3, '#6a6a80');
        if (e === 1) p.r(113, 98, 22, 8, '#f3ead2').r(114, 97, 20, 8, '#fff8e6').r(116, 98, 8, 6, '#7c1430').r(127, 99, 6, 1, INK).r(127, 101, 5, 1, INK);
        // chevet
        if (e === 1) { p.e(183, 110, 11, 3, '#f4f0e0').r(181, 111, 4, 18, '#d0c8b0').e(183, 131, 9, 2, '#d0c8b0').r(186, 100, 9, 8, '#241f30').e(190, 104, 2, 2, '#7ac0c8'); if (!f.gotCube) p.r(174, 101, 8, 8, '#bfe6ee').r(175, 102, 2, 6, '#fff').r(174, 101, 8, 1, '#fff').r(178, 103, 2, 4, '#8ab8c8'); }
        else { p.r(172, 106, 22, 3, c[3]).r(174, 109, 18, 23, c[0]).r(176, 112, 14, 7, c[1]).r(182, 115, 2, 2, '#f0c45a'); if (e === 0) p.r(177, 98, 3, 8, '#fff8e6').r(175, 105, 7, 1, '#d6a347').e(187, 103, 3, 3, '#f0c45a').r(186, 98, 2, 2, '#d6a347'); else p.r(175, 99, 16, 7, '#241f30').r(173, 97, 20, 3, '#3a3442').e(183, 102, 3, 2, '#8a84a0'); }
        windowSnow(p, 292, 36, 44, 54, e, e === 2);
        // armoire
        if (e !== 2) p.r(352, 38, 52, 94, c[2]).r(354, 42, 48, 88, c[1]).r(350, 34, 56, 5, c[3]).r(357, 48, 20, 74, c[0]).r(379, 48, 20, 74, c[0]).r(359, 51, 16, 30, c[1]).r(381, 51, 16, 30, c[1]).r(375, 86, 2, 5, '#f0c45a').r(380, 86, 2, 5, '#f0c45a'), e === 1 && p.r(364, 24, 26, 10, '#7a4a2a').r(364, 24, 26, 2, '#a8704a').r(375, 21, 5, 3, '#241f30');
        else { p.poly([356, 60, 372, 52, 392, 58, 400, 78, 394, 104, 372, 112, 358, 98], '#0a0e1c').poly([360, 64, 372, 57, 388, 62, 394, 78, 389, 100, 372, 106, 362, 95], '#141a2a'); for (let i = 0; i < 5; i++) p.r(358 + i * 9, 72 + (i % 2) * 6, 7, 3, '#3a3048'); if (!f.gotOurs) p.e(377, 96, 6, 6, '#8a5a3a').e(377, 87, 5, 4, '#a06c48').r(372, 82, 3, 3, '#8a5a3a').r(380, 82, 3, 3, '#8a5a3a').r(375, 86, 1, 1, INK).r(373, 92, 8, 1, '#e0402c').r(376, 93, 2, 2, '#f0c45a'); p.poly([342, 132, 346, 122, 408, 116, 412, 130], '#3c3a4c').poly([344, 130, 348, 124, 406, 118, 409, 128], '#2e2c3a'); }
        vitre(p, 'chambre' + e);
        lamp(p, 146, 14, e);
      },
      anim(p, s, e, t) { neige(p, 'chambre' + e, t, 14); if (e === 2) snow(p, 296, 30, 80, 140, t, 5); if (e === 0) { const k = Math.sin(t / 110); p.r(178, 95 - k, 1, 3 + k, '#ffe9a0').glow(178, 96, 26 + k * 2, '#40240c', 0.35); } },
      front(p, s, e, t) { if (e === 1) lampGlow(p, 146, 14, e); else if (!e) p.glow(147, 18, 40, '#2a1c0a', 0.35); if (s.f.oeuvre && e === 2) p.glow(240, 64, 60, '#241a0c', 0.3); cold(p, 420, e, 314, t); },
    },

    jardin: {
      bg(p, s, e) {
        const f = s.f, W = 420, fr = ['#4c7a6a', '#c8ccc0', '#3c4a5e', '#4c7a6a'][e], frd = ['#2f5248', '#8a9084', '#28344a', '#2f5248'][e];
        p.grad(0, 0, W, 132, ['#0a1230', '#1a2c58', '#3a5688']); p.speck(0, 0, W, 60, '#c4d6f0', 40, 19); p.poly([0, 96, 60, 58, 120, 92, 190, 48, 270, 94, 340, 62, 420, 98, 420, 132, 0, 132], '#5a78a8').poly([44, 68, 60, 58, 78, 69, 66, 72, 58, 68], '#dce8f4').poly([168, 62, 190, 48, 214, 62, 198, 68, 186, 62], '#dce8f4').poly([322, 70, 340, 62, 362, 72, 344, 76], '#dce8f4').r(0, 108, W, 24, '#a8c0dc'); dehors(p, 0, 0, W, 104);
        // structure de verre
        for (let x = 0; x <= W; x += 42) p.r(x - 2, 20, 4, 112, fr).r(x - 2, 20, 1, 112, frd); p.r(0, 60, W, 3, fr).r(0, 63, W, 1, frd).r(0, 104, W, 28, e === 1 ? '#c8ccc0' : e === 2 ? '#3c4a5e' : '#8a6a4a').r(0, 104, W, 3, fr);
        for (let x = 0; x < W; x += 42) p.line(x, 20, x + 21, 0, fr, 2).line(x + 42, 20, x + 21, 0, fr, 2); p.r(0, 18, W, 4, fr); if (e === 0 || e === 3) for (let x = 8; x < W; x += 21) p.r(x, 110, 12, 16, '#a8825a').r(x + 1, 111, 11, 15, '#7a5a3c'); if (e === 1) for (let x = 6; x < W; x += 14) p.r(x, 108, 2, 22, '#a4aa9c');
        if (e === 2) { p.poly([150, 0, 270, 0, 262, 20, 236, 34, 222, 58, 200, 40, 180, 56, 168, 24], '#0a1230'); p.line(168, 24, 180, 56, '#9cb4d4').line(222, 58, 236, 34, '#9cb4d4').speck(150, 0, 110, 40, '#dce8f4', 14, 3); }
        floor(p, W, e, 'carrelage'); if (e === 2) p.e(210, 150, 90, 9, '#c4d6ea').e(230, 146, 60, 6, '#dce8f4'); door(p, 14, 58, 34, 74, e, { vue: e === 2 ? '#3a5a78' : '#f0b050' });
        // végétation
        const g = [['#2f6a3a', '#4a9048', '#1f4a2c'], ['#4a7a2a', '#7aa83a', '#345a1c'], ['#3a4a50', '#4e6068', '#283640'], ['#2f7a3a', '#5aa850', '#1f4a2c']][e];
        const palm = (x, y, h) => { p.line(x, y, x + 3, y - h, e === 2 ? '#3a3442' : '#7a5a34', 3); for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.44, l = e === 2 ? 13 : 24; p.line(x + 3, y - h, x + 3 + Math.cos(a) * l, y - h + Math.sin(a) * l * 0.6 + 5, g[i % 2], 2).line(x + 3 + Math.cos(a) * l, y - h + Math.sin(a) * l * 0.6 + 5, x + 3 + Math.cos(a) * (l + 7), y - h + Math.sin(a) * l * 0.6 + 14, g[2], 2); } };
        palm(66, 132, 62); palm(388, 132, 70); if (e !== 2) { palm(300, 128, 40); for (let i = 0; i < 9; i++) p.line(150 + i * 3, 132, 144 + i * 5, 108 - (i % 3) * 6, g[i % 2], 2); }
        // bassin
        const wa = e === 2 ? '#a8c0dc' : '#3a8a9a'; if (e === 1) p.e(114, 124, 30, 8, '#f4f0e0').e(114, 122, 26, 6, '#5ac0cc').e(120, 119, 5, 3, '#ffd23a').r(123, 114, 4, 4, '#ffd23a').r(127, 116, 3, 1, '#ff7a1e'); else { p.r(84, 118, 62, 16, e === 2 ? '#4a5468' : '#b49a78').r(84, 116, 62, 3, e === 2 ? '#7a88a4' : '#dcc8a4').e(115, 118, 27, 3, wa).r(111, 98, 7, 20, e === 2 ? '#5a657c' : '#c8b490').e(115, 98, 10, 3, e === 2 ? '#7a88a4' : '#dcc8a4'); if (e === 0) p.r(100, 117, 4, 1, '#ff7a3a').r(122, 118, 4, 1, '#ff7a3a').r(115, 88, 1, 10, '#bfe6ee'); else if (e === 2) p.r(126, 114, 4, 3, '#b8a44a').r(129, 113, 3, 2, '#b8a44a'); }
        // coin
        if (e === 0) { p.line(336, 104, 322, 140, '#5a3a1c', 2).line(338, 104, 338, 142, '#7a4a2a', 2).line(340, 104, 354, 140, '#5a3a1c', 2).r(324, 80, 28, 24, '#7a3a24').r(324, 80, 28, 3, '#a85c3c').r(314, 84, 10, 16, '#2a2036').r(310, 87, 4, 10, '#d6a347').e(311, 92, 1, 3, '#7ac0c8').poly([352, 82, 362, 90, 360, 118, 350, 104], '#2a2036').r(342, 72, 14, 3, '#c8ccd8').r(348, 75, 1, 6, '#8a8fa0'); }
        else if (e === 1) p.e(338, 104, 24, 27, '#b8863a').e(338, 106, 19, 22, '#d8a85a').e(338, 124, 20, 7, '#e8702a').r(320, 130, 3, 9, '#8a5a24').r(354, 130, 3, 9, '#8a5a24'); if (e === 1) for (let i = -3; i < 4; i++) p.line(338, 118, 338 + i * 6, 84 + Math.abs(i) * 3, '#8a5a24');
        else if (e === 2) { debris(p, 314, 138, 14, 7); if (!f.gotTrain) p.r(334, 118, 22, 14, '#a83a4a').r(334, 118, 22, 3, '#c85a68').r(343, 118, 3, 14, '#f0c45a').r(340, 114, 4, 4, '#f0c45a').r(346, 114, 4, 4, '#f0c45a'); }
        // le grand pot
        const k = f.arbre && e > 0;
        if (k && e === 1) tree(p, 209, 108, 62, g, 0); if (k && e >= 2) tree(p, 209, 108, 112, ['#3a7a44', '#5aa858', '#24502e'], 1);
        p.poly([182, 106, 236, 106, 228, 140, 190, 140], e === 2 ? '#7a5a5a' : e === 1 ? '#e8702a' : '#b8603c').poly([182, 106, 196, 106, 200, 140, 190, 140], e === 2 ? '#5a4248' : e === 1 ? '#c2541c' : '#8c4229').r(179, 102, 60, 6, e === 2 ? '#8a6a68' : e === 1 ? '#ff9440' : '#d87a50').e(209, 103, 25, 2, '#3a2418'); if (e === 0) p.r(188, 118, 42, 2, '#d8a058');
        if (e === 2) crack(p, 214, 108, 4, 6, '#2a1c24'); if (!k && e > 0) { for (const q of [-10, -3, 5, 12]) p.line(209, 102, 209 + q, 84 - Math.abs(q) / 2, e === 1 ? '#5fe05a' : '#4e6068', 2); }
        if (e === 0) { if (f.arbre) p.r(206, 100, 7, 3, '#5a3a22').r(209, 97, 1, 3, '#7ac05a'); else if (f.etes) p.e(209, 103, 6, 2, '#1c100c'); else p.e(209, 101, 9, 3, '#5a3a22').r(208, 97, 1, 1, '#f0c45a'); }
        vitre(p, 'jardin' + e);
        if (e === 1) { if (f.trainB) { p.ring(306, 147, 24, 6, '#5c4418').ring(306, 146, 24, 6, '#c8ccd8'); } else for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) p.line(284 + i * 7 + j * 3.5, 142 - j * 7, 287 + i * 7 + j * 3.5, 136 - j * 7, '#fff').line(290 + i * 7 + j * 3.5, 142 - j * 7, 287 + i * 7 + j * 3.5, 136 - j * 7, '#e0402c'); }
      },
      anim(p, s, e, t) { p.a(0.85, () => neige(p, 'jardin' + e, t, 60)); if (e === 2) snow(p, 160, 100, 30, 150, t, 16); if (e === 1 && s.f.trainB) { const a = t / 900; trainToy(p, 295 + Math.cos(a) * 22, 147 + Math.sin(a) * 5); } if (e === 0) { p.r(108 + Math.sin(t / 500) * 9, 117, 4, 1, '#ff9a4a').a(0.6, () => p.r(112 + (t / 90 % 6), 112, 1, 5, '#dff')); } },
      front(p, s, e, t) { if (e !== 2) p.glow(110, 60, 70, '#2a2010', 0.3).glow(300, 60, 70, '#2a2010', 0.3); cold(p, 420, e, 210, t); },
    },

    machinerie: {
      bg(p, s, e) {
        const f = s.f, W = 420, B = [['#6b4a3c', '#7c5846', '#4a3028'], ['#7a5a40', '#8c6a4a', '#553c2a'], ['#343c50', '#3e485e', '#222a3c'], ['#6b4a3c', '#7c5846', '#4a3028']][e], m = e === 2 ? ['#6a7088', '#4a5068', '#343a4e'] : ['#e0a850', '#b07a34', '#6b4420'];
        p.r(0, 0, W, 132, B[2]); const R = rnd(13); for (let y = 0; y < 132; y += 8) for (let x = -((y / 8) % 2) * 9; x < W; x += 18) p.r(x, y, 17, 7, R() < 0.3 ? B[1] : B[0]); p.a(0.45, () => p.grad(0, 0, W, 60, ['#0c0810', B[2]]));
        if (e === 1) p.r(0, 100, W, 4, '#e8702a').r(0, 106, W, 2, '#ffd98a'); p.r(0, 128, W, 4, '#1c1418'); p.grad(0, 132, W, 48, e === 2 ? ['#3a4256', '#2a3044', '#1a2030'] : ['#7a6a5c', '#5c4e44', '#3a302c']); for (let y = 138, h = 8; y < 180; y += h, h += 3) p.r(0, y, W, 1, e === 2 ? '#1a2030' : '#3a302c'); p.speck(0, 134, W, 44, e === 2 ? '#141a2a' : '#4a3e36', 70, 3, 9);
        // tuyaux
        p.r(0, 14, W, 7, m[1]).r(0, 14, W, 2, m[0]); for (let x = 30; x < W; x += 74) p.r(x, 12, 6, 11, m[2]); p.r(392, 20, 7, 112, m[1]).r(392, 20, 2, 112, m[0]).r(390, 60, 11, 5, m[2]);
        // escalier
        p.r(8, 48, 50, 84, '#0e0a14'); for (let i = 0; i < 7; i++) p.r(10, 122 - i * 11, 46 - i * 5, 3, m[1]).r(10, 125 - i * 11, 46 - i * 5, 8, m[2]); p.line(56, 116, 20, 46, m[0], 2);
        // établi
        p.r(74, 104, 66, 5, WOOD[e][3]).r(78, 109, 5, 23, WOOD[e][0]).r(131, 109, 5, 23, WOOD[e][0]).r(83, 118, 48, 3, WOOD[e][2]); for (let i = 0; i < 6; i++) p.r(106 + (i % 3) * 9, 98 - Math.floor(i / 3) * 6, 7, 6, e === 2 ? '#7a88a4' : '#f3ead2').r(112 + (i % 3) * 9, 100 - Math.floor(i / 3) * 6, 2, 2, e === 2 ? '#7a88a4' : '#f3ead2');
        if (e === 0 && !f.gotLoupe) p.ring(90, 97, 5, 5, '#d6a347', 2).e(91, 97, 3, 3, '#bfe6ee').line(94, 101, 99, 104, '#5a3a1c', 2); if (e === 1 && !f.gotTournevis) p.r(84, 101, 8, 3, '#e0402c').r(92, 102, 9, 1, '#c8ccd8');
        // grande roue
        p.r(164, 96, 74, 36, m[2]).r(164, 96, 74, 3, m[0]).r(168, 102, 66, 26, m[1]).r(194, 60, 12, 40, m[2]);
        // moteur
        p.r(236, 126, 40, 6, m[2]); if (e === 1 || e === 2) { const q = e === 1 ? ['#5a8a6a', '#3c6a4e'] : ['#4a5468', '#363e50']; p.r(240, 104, 32, 22, q[0]).r(240, 104, 7, 22, q[1]); for (let i = 0; i < 5; i++) p.r(250 + i * 4, 107, 2, 16, q[1]); p.e(238, 115, 7, 7, m[2]).e(238, 115, 4, 4, m[0]); if (f.moteur) p.line(238, 108, 222, 104, '#241f30', 2).line(238, 121, 222, 126, '#241f30', 2); else if (e === 1) p.line(232, 120, 226, 131, '#241f30', 2).line(226, 131, 236, 131, '#241f30', 2); }
        // levier
        const lv = f.levier ? ['#e0402c', '#a82418'] : e === 2 ? ['#7a4a34', '#54301f'] : e === 1 ? ['#8a7a6c', '#6b5a4a'] : ['#c8ccd8', '#8a8fa0'];
        p.r(292, 122, 20, 10, m[2]).r(292, 122, 20, 2, m[0]); if (f.fini) p.line(301, 122, 314, 92, lv[0], 4).e(316, 90, 5, 5, lv[0]); else p.line(300, 122, 296, 86, lv[0], 4).line(300, 122, 296, 86, lv[1], 1).e(297, 84, 5, 5, lv[0]).e(296, 83, 2, 2, f.levier ? '#ff9a8a' : lv[1]); if (!f.levier && e === 2) p.speck(292, 80, 14, 44, '#b8683a', 26, 5, 2);
        // plans ou tableau électrique
        if (e === 0) { p.r(328, 56, 38, 46, '#2a4a7a').r(330, 58, 34, 42, '#34588c').ring(347, 74, 10, 10, '#bfd6f0').line(337, 74, 357, 74, '#bfd6f0').line(347, 64, 347, 84, '#bfd6f0').r(334, 90, 26, 1, '#bfd6f0').r(334, 94, 18, 1, '#bfd6f0'); }
        else { p.r(328, 56, 38, 48, e === 1 ? '#c8ccc0' : '#ffb020').r(331, 59, 32, 42, e === 1 ? '#8a9084' : '#2a2a38'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) p.r(334 + i * 7, 63 + j * 13, 5, 9, e === 1 ? '#f4f0e0' : '#4a5068').r(335 + i * 7, 65 + j * 13, 3, 3, e === 1 ? '#241f30' : f.plombs ? '#5fe07a' : (i + j) % 3 ? '#5fe07a' : '#ffb020'); }
        lamp(p, 100, 26, e); lamp(p, 320, 26, e);
      },
      anim(p, s, e, t) {
        const m = e === 2 ? ['#6a7088', '#4a5068', '#343a4e'] : ['#e0a850', '#b07a34', '#6b4420'];
        const f = s.f; wheel(p, 200, 60, 38, m, f.fini || e === 3 ? t / 700 : f.regul && e === 0 ? Math.sin(t / 500) * 0.08 : 0);
        p.e(200, 115, 15, 14, m[2]).e(200, 115, 13, 12, '#140f1c'); star(p, 200, 115, 9, f.regul ? '#ffe08a' : e === 2 ? '#2a3044' : '#3a2a34', f.regul ? '#e0a030' : null);
        if (s.f.regul) p.glow(200, 115, 20 + Math.sin(t / 250) * 3, '#5a4010', 0.5); if (e === 1 && s.f.moteur) p.r(240 + Math.sin(t / 30), 104, 32, 1, '#7ab08a');
      },
      front(p, s, e, t) { if (e !== 2) p.glow(100, 32, 60, '#3a200c', 0.45).glow(320, 32, 60, '#3a200c', 0.45); cold(p, 420, e, 200, t); },
    },

    cabine: {
      bg(p, s) {
        const W = 300; [['#7c4334', '#9a5c40', 0], ['#c4642a', '#d67e38', 1], ['#27324c', '#37465f', 2]].forEach(([a, b, e], i) => { if (e < 2) paper(p, i * 100, 0, 100, 140, e); else { p.grad(200, 0, 100, 140, [a, b]); torn(p, 214, 10, 50, 60, 1, 5); torn(p, 250, 50, 40, 50, 0, 9); crack(p, 280, 6, 6, 8); } });
        for (const x of [0, 98, 198, 294]) p.r(x, 0, 6, 140, '#b8863a').r(x, 0, 2, 140, '#f0c45a'); p.r(0, 0, W, 10, '#6b4420').r(0, 10, W, 3, '#f0c45a').r(0, 104, W, 4, '#f0c45a').r(0, 108, W, 32, '#5e2c22'); for (let x = 6; x < W; x += 23) p.r(x, 112, 18, 24, '#3a1a18').r(x + 1, 113, 17, 23, '#7c3e2c');
        p.r(0, 140, W, 40, '#8c2a2c').r(0, 140, W, 3, '#f0c45a'); for (let x = 10; x < W; x += 24) fan(p, x, 162, '#d6a347', '#a85c3c'); p.r(126, 28, 48, 22, '#241f30').r(128, 30, 44, 18, '#120d1c'); label(p, '1926 1976', 132, 33, '#ff9440'); label(p, '2026', 142, 40, '#ff9440'); p.e(150, 12, 26, 6, '#ffe6a8');
      },
      anim(p, s, e, t) { p.glow(150, 16, 90 + Math.sin(t / 90) * 3, '#3a2814', 0.45); },
    },
  };
  function tree(p, x, y, h, g, huge) {
    const w = huge ? 9 : 5; p.poly([x - w, y, x + w, y, x + w * 0.4, y - h * 0.7, x - w * 0.5, y - h * 0.7], '#6b4a34').poly([x - w, y, x - w * 0.3, y, x - w * 0.2, y - h * 0.7, x - w * 0.5, y - h * 0.7], '#4a3024'); if (huge) p.line(x, y - 50, x - 44, y - 78, '#5a3c2a', 4).line(x, y - 58, x + 46, y - 86, '#6b4a34', 4);
    const B = huge ? [[0, -96, 46, 20], [-44, -82, 34, 16], [46, -88, 36, 17], [-20, -74, 26, 13], [24, -72, 26, 12]] : [[0, -56, 26, 15], [-17, -46, 17, 11], [18, -48, 18, 11]];
    for (const [a, b, r, q] of B) p.e(x + a, y + b + 4, r, q, g[2]); for (const [a, b, r, q] of B) p.e(x + a, y + b, r - 2, q - 2, g[0]); for (const [a, b, r, q] of B) p.e(x + a - r * 0.2, y + b - q * 0.25, r * 0.55, q * 0.5, g[1]);
    const R = rnd(29); for (const [a, b, r, q] of B) for (let i = 0; i < r / 2; i++) p.r(x + a + (R() - 0.5) * r * 1.7, y + b + (R() - 0.5) * q * 1.5, 2, 1, R() < 0.5 ? g[1] : g[2]); for (const [a, b, r] of B) for (let i = 0; i < (huge ? 3 : 2); i++) { const X = x + a + (R() - 0.5) * r * 1.3, Y = y + b + 8; p.r(X, Y, 1, 3, '#3a5a2a').e(X, Y + 5, 2, 3, '#2a4a24').r(X - 1, Y + 4, 1, 1, '#7ab05a'); }
    if (huge) for (const [a, b, r, q] of B.slice(0, 3)) p.e(x + a, y + b - q + 2, r * 0.7, 3, '#dce8f4');
  }
  function wheel(p, x, y, r, m, a) { p.ring(x, y, r, r, m[1], 5).ring(x, y, r - 5, r - 5, m[2], 2).ring(x, y, r + 1, r + 1, m[0], 1); for (let i = 0; i < 16; i++) { const k = a + i * Math.PI / 8; p.r(x + Math.cos(k) * (r + 3) - 2, y + Math.sin(k) * (r + 3) - 2, 6, 6, m[1]); } for (let i = 0; i < 6; i++) { const k = a + i * Math.PI / 3; p.line(x, y, x + Math.cos(k) * (r - 4), y + Math.sin(k) * (r - 4), m[1], 4); } p.e(x + 1, y + 1, 9, 9, m[2]).e(x + 1, y + 1, 6, 6, m[0]).e(x + 1, y + 1, 2, 2, m[2]); }
  function star(p, x, y, r, c, d) { const q = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? r * 0.55 : r; q.push(x + Math.cos(a) * k, y + Math.sin(a) * k); } p.poly(q, c); if (d) p.e(x, y, r * 0.35, r * 0.35, d); }
  function stain(p, x, y, c) { p.e(x - 6, y - 6, 20, 15, c).e(x + 13, y - 12, 13, 10, c).e(x + 21, y - 21, 6, 8, c).e(x - 19, y + 3, 9, 12, c).e(x + 5, y + 7, 9, 13, c); for (const [a, b, h] of [[-22, 8, 22], [-10, 6, 28], [3, 14, 22], [12, 0, 16], [24, -16, 9]]) p.r(x + a, y + b, 2, h, c).e(x + a + 1, y + b + h, 2, 2, c); for (const [a, b] of [[-30, -20], [32, 2], [-14, -28], [30, 18], [8, -28], [-31, 22]]) p.e(x + a, y + b, 2, 2, c); p.a(0.3, () => p.e(x - 10, y - 9, 8, 5, '#ff8aa0').e(x + 14, y - 14, 5, 3, '#ff8aa0')); }
  function flocons(x, w, y0, y1, t, n, f) { for (let i = 0; i < n; i++) { const v = 14 + (i * 7) % 13, y = y0 + ((t / 1000 * v + i * 37) % (y1 - y0)), a = x + ((i * 53 + Math.sin(t / 900 + i) * 5) % w + w) % w; f(Math.round(a), Math.round(y), i % 4 === 0 ? 2 : 1); } }
  function snow(p, x, w, y0, y1, t, n) { flocons(x, w, y0, y1, t, n, (a, b, k) => p.r(a, b, k, k, '#eaf2fc')); }   // dedans, sous un trou du toit
  // Lumière froide de 2026 : rayon de lune et bords sombres.
  function cold(p, W, e, x, t) { if (e !== 2) { p.a(0.28, () => p.grad(0, 168, W, 12, ['#2a1a1a', '#0c0810'])); return; } p.a(0.07, () => p.poly([x - 18, 0, x + 26, 0, x - 30, 180, x - 120, 180], '#bcd4ff')); for (let i = 0; i < 7; i++) p.a(0.5, () => p.r(x - 70 + (i * 31 + t / 120) % 80, 50 + (i * 23 + t / 90) % 100, 1, 1, '#cfe0ff')); }

  /* ------------------------------------------------------------ Icônes */
  const icons = {
    sifflet: (p) => p.e(9, 14, 6, 6, '#e0a030').r(9, 8, 12, 6, '#f0c45a').r(14, 6, 4, 3, '#241f30').e(9, 14, 2, 2, '#6b4420').ring(4, 6, 2, 2, '#c8ccd8'),
    louche: (p) => p.line(18, 2, 11, 14, '#c8ccd8', 2).e(9, 17, 6, 5, '#8a8fa0').e(9, 15, 5, 2, '#5a3a22'), manivelle: (p) => p.r(2, 14, 6, 6, '#8a8fa0').line(6, 16, 16, 9, '#c8ccd8', 3).r(16, 2, 4, 9, '#8a5a34'),
    loupe: (p) => p.ring(10, 9, 7, 7, '#d6a347', 2).e(11, 10, 5, 5, '#bfe6ee').r(8, 7, 3, 2, '#fff').line(15, 15, 20, 20, '#6b4420', 3), cletrain: (p) => p.ring(8, 7, 3, 3, '#f0c45a', 2).ring(14, 7, 3, 3, '#f0c45a', 2).r(11, 9, 3, 11, '#f0c45a').r(9, 18, 7, 3, '#d6a347'),
    train: (p) => p.r(2, 11, 12, 6, '#c23a30').r(12, 5, 8, 12, '#2f6a9a').r(14, 7, 4, 4, '#bfe6ee').r(4, 6, 3, 5, '#241f30').r(1, 16, 21, 2, '#d6a347').e(6, 19, 3, 3, '#241f30').e(16, 19, 3, 3, '#241f30'), trainok: (p) => icons.train(p).e(4, 3, 2, 2, '#fff').e(8, 1, 2, 2, '#e8ecf4').r(21, 8, 2, 5, '#f0c45a'),
    vin: (p) => p.r(8, 9, 9, 14, '#4a1428').r(10, 2, 5, 8, '#4a1428').r(10, 1, 5, 3, '#e0402c').r(8, 13, 9, 6, '#f3ead2').r(9, 9, 1, 13, '#a83a5a'), couverts: (p) => p.r(7, 9, 2, 14, '#e4eaf4').r(5, 2, 1, 6, '#e4eaf4').r(7, 2, 2, 6, '#e4eaf4').r(10, 2, 1, 6, '#e4eaf4').r(5, 7, 6, 2, '#e4eaf4').r(15, 2, 4, 12, '#f4f8ff').r(16, 14, 2, 9, '#c8ccd8'),
    etoile: (p) => { star(p, 12, 12, 10.5, '#f0c45a', '#6b4420'); return p; }, aspirateur: (p) => p.e(8, 17, 7, 5, '#e8702a').r(2, 16, 13, 3, '#ffb070').r(4, 21, 3, 2, '#241f30').r(11, 21, 3, 2, '#241f30').line(12, 13, 17, 3, '#8a84a0', 2).line(17, 3, 21, 18, '#c8ccd8', 2).r(17, 19, 7, 3, '#241f30'),
    cire: (p) => p.r(3, 9, 18, 11, '#e0a030').r(3, 9, 18, 3, '#ffd98a').e(12, 8, 9, 3, '#c8842a').r(7, 13, 10, 5, '#fff8e6').r(9, 15, 6, 1, '#e0402c'), cube: (p) => p.r(5, 5, 14, 14, '#bfe6ee').r(5, 5, 14, 2, '#fff').r(5, 5, 2, 14, '#fff').r(9, 8, 6, 7, '#8ab8c8').r(11, 9, 2, 5, '#fff6c0').r(9, 19, 6, 3, '#241f30'),
    avocat: (p) => p.e(12, 18, 11, 3, '#fff').e(12, 13, 9, 6, '#3a6a2a').e(12, 12, 7, 4, '#c0d86a').r(7, 6, 5, 4, '#ff8a7a').r(13, 5, 5, 4, '#ff8a7a').r(9, 9, 7, 3, '#ffc0b8'), noyau: (p) => p.e(12, 13, 7, 8, '#7a4a2a').e(10, 11, 4, 5, '#a8704a').r(8, 8, 2, 3, '#d8a078'),
    tournevis: (p) => p.line(3, 19, 9, 13, '#e0402c', 5).line(12, 11, 20, 3, '#c8ccd8', 2), courroie: (p) => p.ring(12, 12, 9, 6, '#3a3442', 3).ring(12, 11, 9, 6, '#6a6478', 1), lettre: (p) => p.r(2, 6, 20, 14, '#fff8e6').line(2, 6, 12, 13, '#b8a884').line(21, 6, 12, 13, '#b8a884').e(12, 14, 3, 3, '#c2304a'),
    ours: (p) => p.r(5, 2, 5, 5, '#8a5a3a').r(14, 2, 5, 5, '#8a5a3a').e(12, 8, 7, 6, '#a8704a').e(12, 18, 6, 5, '#8a5a3a').r(9, 6, 2, 2, INK).line(14, 6, 16, 8, INK).r(11, 9, 3, 2, INK).r(7, 13, 11, 2, '#e0402c').e(12, 16, 2, 2, '#f0c45a'), piedbiche: (p) => p.line(4, 20, 16, 6, '#e0402c', 3).line(16, 5, 20, 8, '#e0402c', 3).r(3, 20, 4, 2, '#c8ccd8'),
    ordre: (p) => p.r(5, 2, 15, 20, '#f3efe2').r(8, 5, 9, 1, '#8a84a0').r(8, 8, 9, 1, '#8a84a0').r(8, 11, 6, 1, '#8a84a0').r(8, 16, 6, 3, '#c23a30').r(12, 14, 3, 5, '#2f6a9a').e(9, 20, 1, 1, INK).e(13, 20, 1, 1, INK), antirouille: (p) => p.r(4, 7, 16, 15, '#c8ccd8').r(4, 7, 16, 3, '#e8ecf4').r(4, 11, 16, 7, '#e0402c').r(7, 13, 10, 2, '#fff').r(4, 6, 16, 3, '#e0402c').r(8, 9, 3, 6, '#e0402c').ring(12, 5, 7, 4, '#8a8fa0'),
  };
  function icon(id, s) { const c = mk(24, 24); icons[id](pen(c.getContext('2d')), s); return c; }

  root.Art = { pen, mk, person, people, places, icon, icons, trainToy };
})(window);

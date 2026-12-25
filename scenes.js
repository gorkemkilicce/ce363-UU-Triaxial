/* CE363 UU triaxial test: all drawings.
   Each scene is a function of time s (seconds) and its settings p, returning SVG markup in a 720 x 500 frame.
   The page animates these live; the MP4 files are rendered from the same functions. */
const UU = (() => {
  // ---------- colours (the page swaps these for CSS variables so dark mode works) ----------
  const LIGHT = { ink:'#1c2f45', mut:'#55677a', line:'#b9c5d1', bg:'#f6f8fa', card:'#ffffff', soil:'#d9b682', soilD:'#a87b3c',
    water:'#cfe5f5', waterD:'#5b9fd0', steel:'#8796a5', steelD:'#51606f', red:'#c0392f', blue:'#1f68a8', green:'#17806a', amber:'#a96a10', mem:'#7a4fa3', ring:'#22303d' };
  let C = { ...LIGHT };

  // ---------- helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (s, a, b) => { const k = clamp((s - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lin = (s, a, b) => clamp((s - a) / (b - a));
  const n = x => (Math.round(x * 100) / 100).toString();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // "c_u" or "σ_{3f}" -> subscript
  const parts = s => String(s).split(/(_\{[^}]*\}|_[^\s{])/).filter(Boolean).map(t => t[0] === '_' && t.length > 1 ? [t.replace(/^_\{?|\}$/g, ''), 1] : [t, 0]);
  const plain = s => parts(s).map(x => x[0]).join('');
  const html = s => parts(s).map(([t, sub]) => sub ? `<sub>${esc(t)}</sub>` : esc(t)).join('');
  function T(x, y, s, o = {}) {
    const z = o.size || 18; let back = 0, out = '';
    for (const [t, sub] of parts(s)) {
      const d = sub ? z * .24 : -back; back = sub ? z * .24 : 0;
      out += `<tspan${d ? ` dy="${n(d)}"` : ''}${sub ? ` font-size="${n(z * .72)}"` : ''}>${esc(t)}</tspan>`;
    }
    const halo = o.halo ? ` stroke="${o.halo}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"` : '';
    return `<text xml:space="preserve" x="${n(x)}" y="${n(y)}" font-size="${z}" font-weight="${o.w || 400}" fill="${o.c || C.ink}" text-anchor="${o.a || 'start'}"${halo}${o.op != null ? ` opacity="${n(o.op)}"` : ''}>${out}</text>`;
  }
  const R = (x, y, w, h, f, o = '') => w <= 0 || h <= 0 ? '' : `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" ${o}/>`;
  const L = (x1, y1, x2, y2, c, w = 2, o = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${w}" ${o}/>`;
  const O = (x, y, r, f, o = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${o}/>`;
  const P = (d, f = 'none', c = 'none', w = 2, o = '') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" ${o}/>`;
  const G = (op, ...k) => op <= 0 ? '' : `<g opacity="${n(op)}">${k.join('')}</g>`;
  const M = (x, y, ...k) => `<g transform="translate(${n(x)} ${n(y)})">${k.join('')}</g>`;
  const DASH = 'stroke-dasharray="6 5"';
  function A(x1, y1, x2, y2, c, w = 3) {              // arrow, head at (x2,y2)
    const d = Math.hypot(x2 - x1, y2 - y1); if (d < 3) return '';
    const h = Math.min(11, d), ux = (x2 - x1) / d, uy = (y2 - y1) / d, bx = x2 - ux * h, by = y2 - uy * h, q = h * .55;
    return L(x1, y1, bx, by, c, w) + P(`M${n(x2)} ${n(y2)}L${n(bx - uy * q)} ${n(by + ux * q)}L${n(bx + uy * q)} ${n(by - ux * q)}Z`, c);
  }
  const poly = pts => 'M' + pts.map(p => n(p[0]) + ' ' + n(p[1])).join('L');
  const rnd = (() => { let a = 7; const v = []; for (let i = 0; i < 400; i++) { a = (a * 16807) % 2147483647; v.push(a / 2147483647); } return v; })();

  // clay specimen: half-width profile hw(k), k = 0 top .. 1 bottom
  function clay(cx, top, h, hw, o = {}) {
    const l = [], r = [], N = 24;
    for (let i = 0; i <= N; i++) { const k = i / N, w = hw(k); l.push([cx - w, top + k * h]); r.unshift([cx + w, top + k * h]); }
    let t = '';
    for (let i = 0; i < 46; i++) { const k = .04 + .92 * rnd[i * 2], u = (rnd[i * 2 + 1] * 2 - 1) * .86, x = cx + u * hw(k), y = top + k * h; t += L(x - 3, y, x + 3, y, C.soilD, 1.6, 'opacity=".6"'); }
    return P(poly([...l, ...r]) + 'Z', o.fill || C.soil, C.soilD, 1.5) + t +
      (o.mem === false ? '' : P(poly(l), 'none', C.mem, 3.5) + P(poly(r), 'none', C.mem, 3.5));
  }
  const flat = w => () => w;
  const stone = (cx, y, w, h, hot) => { let o = R(cx - w / 2, y, w, h, hot ? C.red : C.steel, 'rx="1.5"'); for (let i = 0; i < w * h / 42; i++) o += O(cx - w / 2 + 3 + rnd[i] * (w - 6), y + 2.5 + rnd[i + 200] * (h - 5), 1.5, C.ink); return o; };
  function pring(cx, top, r, sq, c) {                 // proving ring with dial, sq = relative flattening
    const ry = r * (1 - sq), rx = r * (1 + sq);
    return `<ellipse cx="${n(cx)}" cy="${n(top + ry)}" rx="${n(rx - 2.5)}" ry="${n(ry - 2.5)}" fill="${C.card}" stroke="${c}" stroke-width="5"/>` + O(cx, top + ry, r * .44, C.card, `stroke="${C.ink}" stroke-width="2"`) + L(cx, top + ry, cx + r * .24, top + ry - r * .24, C.red, 2);
  }
  const plate = (cx, y, w, h, c = C.steelD) => R(cx - w / 2, y, w, h, c, 'rx="1.5"');
  // horizontal arrows on both sides
  const sides = (cx, hw, y0, y1, len, c, m = 5) => { let s = ''; for (let i = 0; i < m; i++) { const y = lerp(y0, y1, m > 1 ? i / (m - 1) : .5); s += A(cx - hw - 6 - len, y, cx - hw - 6, y, c, 2.6) + A(cx + hw + 6 + len, y, cx + hw + 6, y, c, 2.6); } return s; };
  const down = (cx, hw, y, len, c, m = 4, w = 2.6) => { let s = ''; for (let i = 0; i < m; i++) { const x = lerp(cx - hw, cx + hw, m > 1 ? i / (m - 1) : .5); s += A(x, y - len, x, y, c, w); } return s; };
  const up = (cx, hw, y, len, c, m = 4) => { let s = ''; for (let i = 0; i < m; i++) { const x = lerp(cx - hw, cx + hw, i / (m - 1)); s += A(x, y + len, x, y, c, 2.6); } return s; };
  function valve(x, y, open, label) {
    const c = open ? C.green : C.red;
    return P(`M${x - 13} ${y - 9}L${x + 13} ${y + 9}V${y - 9}L${x - 13} ${y + 9}Z`, open ? c : C.card, c, 2.5) + (label ? T(x, y + 30, label, { size: 16, w: 600, c, a: 'middle' }) : '');
  }
  const tap = (x, y, c) => P(`M${x - 13} ${y - 9}L${x + 13} ${y + 9}V${y - 9}L${x - 13} ${y + 9}Z`, C.card, c, 2.5);   // valve, state not shown
  function axes(x, y, w, h, xl, yl) {                 // origin bottom-left
    return A(x, y, x, y - h, C.ink, 2) + A(x, y, x + w, y, C.ink, 2) + T(x + w, y + 46, xl, { size: 17, a: 'end', c: C.mut }) + T(x - 6, y - h - 12, yl, { size: 17, c: C.mut });
  }
  const nice = v => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= v); };
  const steps = (x, y, list, cur, dy = 46) => list.map((t, i) => { const on = i === cur, done = i < cur;
    return O(x + 9, y + i * dy - 6, on ? 8 : 6, on ? C.blue : done ? C.steel : C.card, `stroke="${on ? C.blue : C.steel}" stroke-width="2"`) + T(x + 28, y + i * dy, t, { size: 17, w: on ? 700 : 400, c: on ? C.blue : done ? C.ink : C.mut }); }).join('');

  // ---------- the instructor: an original cartoon character, drawn in units with the shoulders at (0,0) ----------
  const H = { skin:'#ecbd98', skinD:'#d19c77', lip:'#c67868', hair:'#1b1a20', hairL:'#3d3b47', hairE:'#5b5a68', coat:'#ffffff', coatD:'#dfe7ee', edge:'#93a3b3', shirt:'#bcd6f2', shirtD:'#8fb4da', pants:'#34455a', shoe:'#1f2a36', frame:'#22242c' };
  const CURLS = [[-42, -92, 12], [-45, -108, 13], [-39, -124, 14], [-28, -137, 14], [-13, -145, 15], [4, -147, 15], [20, -142, 15], [33, -131, 14], [42, -116, 13], [45, -99, 12], [-30, -120, 13], [-14, -127, 14], [3, -129, 14], [19, -125, 14], [32, -114, 12]].map(([a, b, r]) => [a * .95, b, r * .94]);
  const FRINGE = [[-30, -113, 8.5], [-19, -117, 9.5], [-6, -115, 9.5], [8, -118, 9.5], [20, -114, 8.5], [30, -110, 7.5]];
  // the face: long oval, soft stubble, thin moustache drawn hair by hair
  function head(look, talk, blink, nod) {
    const E = (cx, cy, rx, ry, f, q = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${q}/>`, RJ = 'stroke-linecap="round" stroke-linejoin="round"';
    const tx = look[0] * 2.4, ty = look[1] * 1.5 + nod, both = s => s + `<g transform="scale(-1 1)">${s}</g>`;
    const faceD = 'M-34 -106Q-37 -80 -33 -58Q-29 -40 -15 -28Q-7 -22 0 -22Q7 -22 15 -28Q29 -40 33 -58Q37 -80 34 -106Q24 -122 0 -122Q-24 -122 -34 -106Z';
    const big = CURLS.map(([a, b, r]) => [a * .95, b, r]);
    let h = big.map(([a, b, r]) => O(a, b, r + 1.7, H.hairE)).join('') + big.map(([a, b, r]) => O(a, b, r, H.hair)).join('') + P('M-37 -122Q0 -152 37 -122L38 -86H-38Z', H.hair);
    h += both(E(36.5, -76, 6, 11.5, H.skin, `stroke="${H.skinD}" stroke-width="1.4"`) + P('M37 -82Q41 -76 37 -70', 'none', H.skinD, 1.4, RJ));
    h += P(faceD, H.skin);
    // soft stubble: nested transparent layers instead of one hard shape
    [[1, .05], [.93, .055], [.86, .055]].forEach(([k, op], i) => { const u = i * 2.4; h += P(`M-34 ${-74 + u * 1.5}Q-32.5 -52 -29 ${-46}Q-23 -34 -15 -28Q-7 -22 0 -22Q7 -22 15 -28Q23 -34 29 -46Q32.5 -52 34 ${-74 + u * 1.5}Q${30 - u} ${-58 + u} ${20 - u * .6} ${-52 + u * .8}Q14 ${-60 + u} 0 ${-59.5 + u * .7}Q-14 ${-60 + u} ${-20 + u * .6} ${-52 + u * .8}Q${-30 + u} ${-58 + u} -34 ${-74 + u * 1.5}Z`, H.hair, 'none', 0, `opacity="${n(op * .62)}"`); });
    let f = '';
    f += both(E(20, -66, 7, 4, '#e59a82', 'opacity=".22"'));
    const ey = -83;
    for (const q of [-1, 1]) {
      const c = q * 15.5, px = clamp(look[0], -1, 1) * 2.8, py = clamp(look[1], -1, 1) * 1.8;
      f += P(`M${q * 6.5} ${ey - 11}Q${q * 15} ${ey - 16.5} ${q * 27.5} ${ey - 10.5}Q${q * 16} ${ey - 12.6} ${q * 7} ${ey - 7.8}Z`, H.hair, H.hair, 1.2, RJ);
      f += blink ? P(`M${c - 6} ${ey}Q${c} ${ey + 3} ${c + 6} ${ey}`, 'none', H.hair, 1.8, RJ) : P(`M${c - 7} ${ey + .6}Q${c} ${ey - 7.4} ${c + 7} ${ey + .4}Q${c} ${ey + 5.6} ${c - 7} ${ey + .6}Z`, '#fff') + O(c + px, ey - .4 + py, 3.7, '#33201a') + O(c + px + 1.2, ey - 1.8 + py, 1.1, '#fff') + P(`M${c - 7.4} ${ey + .4}Q${c} ${ey - 8} ${c + 7.4} ${ey + .2}`, 'none', H.hair, 1.9, RJ);
      f += `<rect x="${n(c - 12.5)}" y="${ey - 9.5}" width="25" height="20" rx="7" fill="#cfe5f5" fill-opacity=".16" stroke="${H.frame}" stroke-width="2.1"/>`;
    }
    f += P(`M-3.2 ${ey - 1}Q0 ${ey - 3.4} 3.2 ${ey - 1}M-28 ${ey - 2}L-35 ${ey}M28 ${ey - 2}L35 ${ey}`, 'none', H.frame, 2.1, RJ);
    f += P('M-1 -78Q-2 -70 -5.5 -64.5Q-5 -61 0 -61Q5 -61 5.5 -64.5', 'none', H.skinD, 1.9, RJ);
    f += talk > .08 ? P(`M-9 -47.5Q0 ${n(-46.5 + talk)} 9 -47.5Q7 ${n(-46 + talk * 10)} 0 ${n(-45 + talk * 10)}Q-7 ${n(-46 + talk * 10)} -9 -47.5Z`, '#7c2f2c', '#c8796a', 1.8) : P('M-10 -47.5Q-5 -49.4 0 -48.2Q5 -49.4 10 -47.5Q0 -40.5 -10 -47.5Z', '#cf8272') + P('M-12 -48.6Q0 -42.8 12 -48.6', 'none', '#a85f52', 1.3, RJ);
    { let m = ''; for (let i = 0; i < 15; i++) { const u = i / 14, x0 = 1.7 + u * 11.2, y0 = -55.8 + u * u * 3.6 + Math.max(0, .22 - u) * 5, L0 = (2.6 + 2.2 * Math.sin(Math.PI * Math.min(1, u + .2))); m += P(`M${n(x0)} ${n(y0)}Q${n(x0 + 1 + u * 1.4)} ${n(y0 + L0 * .5)} ${n(x0 + 1.2 + u * 2.6)} ${n(y0 + L0)}`, 'none', H.hair, 1.15, RJ); } f += G(.68, both(m)); }
    h += M(tx, ty * .6, f);
    h += FRINGE.map(([a, b, r]) => O(a, b, r, H.hair)).join('');
    h += [...big, ...FRINGE].map(([a, b, r]) => P(`M${n(a - r * .55)} ${n(b + r * .1)}A${n(r * .55)} ${n(r * .55)} 0 1 1 ${n(a + r * .35)} ${n(b + r * .42)}`, 'none', H.hairL, 1.5, RJ)).join('');
    return M(tx * .5, ty, h);
  }
  function instructor(o) {

    const { x, y, k = 1, flip = 1, look = [0, 0], talk = 0, blink = 0, legs = 0, walk = 0, hand, grip = 'fist', part = 'all', nod = 0 } = o;
    const loc = p => [(p[0] - x) / (k * flip), (p[1] - y) / k], wrap = s => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * flip * 1000) / 1000} ${n(k * 1000) / 1000})">${s}</g>`;
    const E = (cx, cy, rx, ry, f, q = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${q}/>`;
    const RJ = 'stroke-linecap="round" stroke-linejoin="round"';
    function arm(sx, sy, T, g) {                       // two-bone arm; the elbow stays below the arm
      const a = 90, b = 84; let dx = T[0] - sx, dy = T[1] - sy, d = Math.hypot(dx, dy) || 1; const c = clamp(d, 34, a + b - 3); dx *= c / d; dy *= c / d; d = c;
      const m = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - m * m)), ux = dx / d, uy = dy / d;
      const e = [sx + ux * m - uy * h, sy + uy * m + ux * h], w = [sx + dx, sy + dy];
      const fl = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, fx = (w[0] - e[0]) / fl, fy = (w[1] - e[1]) / fl, cu = [w[0] - fx * 15, w[1] - fy * 15], ang = Math.atan2(fy, fx) * 180 / Math.PI;
      const path = `M${n(sx)} ${n(sy)}L${n(e[0])} ${n(e[1])}L${n(cu[0])} ${n(cu[1])}`;
      const hnd = `<g transform="translate(${n(cu[0])} ${n(cu[1])}) rotate(${n(ang)}) scale(1.12)">` + P('M-3 -8H8V8H-3Z', H.skin) + E(15, 0, 11.5, 10.5, H.skin, `stroke="${H.skinD}" stroke-width="1.5"`) +
        (g === 'open' ? [-13, -4, 5, 14].map(q => P(`M18 ${n(q * .45)}L${n(35 - Math.abs(q) * .25)} ${n(q * .8)}`, 'none', H.skinD, 8.5, RJ) + P(`M18 ${n(q * .45)}L${n(35 - Math.abs(q) * .25)} ${n(q * .8)}`, 'none', H.skin, 6.5, RJ)).join('') : P('M17 -7Q26 -6 25 -1M17 0Q26 1 24 5', 'none', H.skinD, 1.6, RJ)) +
        P('M9 -7Q15 -15 21 -11', 'none', H.skinD, 8, RJ) + P('M9 -7Q15 -15 21 -11', 'none', H.skin, 6, RJ) + '</g>';
      return hnd + P(path, 'none', H.edge, 31.5, RJ) + P(path, 'none', H.coat, 28.5, RJ) + P(`M${n(sx - 2)} ${n(sy + 9)}L${n(e[0] - 1)} ${n(e[1] + 8)}`, 'none', H.coatD, 7, RJ) +
        P(`M${n(cu[0] - fy * 14)} ${n(cu[1] + fx * 14)}L${n(cu[0] + fy * 14)} ${n(cu[1] - fx * 14)}`, 'none', H.edge, 2.5, RJ);
    }
    let s = '';
    if (part !== 'arm') {
      if (legs) { const w = walk * 20; for (const [q, v] of [[-19, w], [19, -w]]) s += P(`M${q} 168L${n(q + v * .5)} 238L${n(q + v)} 306`, 'none', H.pants, 33, 'stroke-linejoin="round"') + P(`M${n(q + v - 17)} 318Q${n(q + v - 17)} 300 ${n(q + v)} 302Q${n(q + v + 14)} 303 ${n(q + v + 25)} 312Q${n(q + v + 28)} 318 ${n(q + v + 24)} 318Z`, H.shoe); }
      s += M(0, 0, `<g transform="scale(-1 1)">${arm(52, 14, [66, 176], 'fist')}</g>`);                                               // resting arm
      const hem = legs ? 206 : 300;                                                        // coat
      s += P(`M-24 -14Q-58 -8 -66 18Q-60 90 -62 ${hem}Q0 ${hem + 8} 62 ${hem}Q60 90 66 18Q58 -8 24 -14Z`, H.coat, H.edge, 2.5, 'stroke-linejoin="round"');
      s += P(`M40 40Q46 120 44 ${hem + 1}L62 ${hem - 1}Q60 90 64 30Z`, H.coatD);
      s += P('M-21 -18L0 92L21 -18Q0 -2 -21 -18Z', H.shirt) + P('M0 6V90', 'none', H.shirtD, 1.6) + O(0, 30, 2, '#fff') + O(0, 56, 2, '#fff');
      s += P('M-15 -40V-14Q0 4 15 -14V-40Z', H.skin) + P('M-15 -32Q0 -14 15 -32V-24Q0 -8 -15 -24Z', H.skinD, 'none', 0, 'opacity=".75"');  // neck
      s += P('M-17 -22L-25 -8L-9 12L0 -3Z', H.shirt, H.shirtD, 1.6, 'stroke-linejoin="round"') + P('M17 -22L25 -8L9 12L0 -3Z', H.shirt, H.shirtD, 1.6, 'stroke-linejoin="round"');
      s += P('M-24 -15L-40 16L-27 24L-32 34L0 96', H.coat, H.edge, 2.2, 'stroke-linejoin="round"') + P('M24 -15L40 16L27 24L32 34L0 96', H.coat, H.edge, 2.2, 'stroke-linejoin="round"') + P(`M0 96V${hem + 4}`, 'none', H.edge, 2.2);
      s += O(-7, 116, 2.8, H.edge) + O(-7, 146, 2.8, H.edge) + (hem > 250 ? O(-7, 176, 2.8, H.edge) : '') + P('M22 62H46V88Q34 94 22 88Z', H.coat, H.edge, 2) + R(29, 50, 4, 17, '#1f68a8', 'rx="1.5"') + R(36, 53, 4, 14, '#c0392f', 'rx="1.5"');
      // head
      s += head(look, talk, blink, nod);
    }
    if (part !== 'body' && hand) s += arm(52, 14, loc(hand), grip);
    return wrap(s);
  }
  const chat = (s, end) => s >= end ? 0 : Math.max(0, Math.sin(s * 11) * .55 + Math.sin(s * 6.3) * .45) * (Math.sin(s * 1.3) > -.75 ? 1 : 0);   // mouth movement
  const wink = s => (s % 3.7) > 3.56 ? 1 : 0;

  // ---------- soil models (illustrative) ----------
  const QF = 120;                                              // kPa, deviator stress at failure
  const peakQ = e => { const x = e / 6; return QF * 2 * x / (1 + x * x); };        // peak at 6 %, then softening
  const flatQ = e => QF * (e / 15) * 17 / (e + 2);                                  // still rising at 15 %
  const area = (A0, e) => A0 / (1 - e / 100);
  function stopAt(kind) {                                      // lab manual, shearing step 4
    if (kind !== 'peak') return { e: 15, why: '15 % axial strain' };
    let ep = 0, qp = 0;
    for (let e = 0; e <= 15; e += .01) { const q = peakQ(e); if (q > qp) { qp = q; ep = e; }
      if (e > ep && q < .8 * qp) return { e, why: 'stress fell more than 20 % below the peak' };
      if (e >= ep + 5 - 1e-6 && e > ep) return { e, why: '5 % strain beyond the peak' }; }
    return { e: 15, why: '15 % axial strain' };
  }

  // ====================================================================================
  // Numbers start at 02: file names and links stay the same after the first topic was removed.
  const S = [];

  // 2 -------------------------------------------------------------------- the cell
  const PARTS = [
    ['Loading frame', 'Fixed crossbeam. The ram pushes against it while the cell moves up.'], ['Proving ring', 'Steel ring that deforms under load. Its dial reading gives the axial load.'], ['Dial gauge', 'Measures axial displacement.'], ['Loading ram', 'Piston that carries the axial load to the top cap.'],
    ['Air vent', 'Open while the cell fills with water, so air can escape.'], ['Clear cylinder', 'Holds the cell pressure and lets you see the specimen deform.'], ['Cell water', 'Applies the all-around pressure σ_3.'], ['Top cap', 'Sits directly on the specimen and spreads the ram load.'],
    ['Porous stone', 'Sits on the pedestal, under the specimen.'], ['Specimen', 'Cylinder of clay, height 2 to 2.5 times its diameter.'], ['Membrane', 'Thin rubber sleeve that keeps cell water out of the soil.'], ['O-rings', 'Two on the pedestal and two on the top cap seal the membrane.'],
    ['Pedestal', 'Supports the porous stone and specimen on the cell base.'], ['Cell water line', 'Connects the cell to the water reservoir or the pressure controller.'], ['Drainage lines', 'Holes in the pedestal, each with its own valve on the base.'], ['Loading unit', 'Motor that lifts the whole cell at a constant speed.']];
  S.push({ id: '02-Triaxial-Cell', group: 'Before the test', title: 'The triaxial cell', sub: 'Name each part and what it does.', dur: 26,
    controls: [{ k: 'part', type: 'select', label: 'Show part', v: -1, opts: [[-1, 'Tour all parts'], ...PARTS.map((p, i) => [i, p[0]])] }],
    capFn(s, p) { const i = +p.part >= 0 ? +p.part : Math.floor((s - .8) / 1.45); return i < 0 ? 'Sixteen parts, from the loading frame down to the motor.' : i >= 16 ? 'Which of these are active in the UU test? Decide that yourself for the schematic in your report.' : PARTS[i][0] + ': ' + PARTS[i][1][0].toLowerCase() + PARTS[i][1].slice(1); },
    take: 'UU is the simplest triaxial test, so many parts of the setup are not used. Your report needs a schematic of the active ones only.', src: 'Lab manual sections 1 to 3; slides 9 to 14; equipment used in the CE363 lab session.',
    draw(s, p) {
      const DX = -10, fixed = +p.part >= 0, z = (s - .8) / 1.45, cur = fixed ? +p.part : Math.floor(z), on = i => i === cur, h = (i, c) => on(i) ? C.red : c;
      let o = R(232, 24, 8, 430, C.steel) + R(480, 24, 8, 430, C.steel) + R(224, 14, 272, 20, h(0, C.steelD), 'rx="3"');
      o += R(286, 438, 148, 50, h(15, C.steelD), 'rx="4"') + R(330, 420, 60, 20, C.steel);
      o += pring(360, 34, 23, 0, on(1) ? C.red : C.blue) + R(355, 80, 10, 110, h(3, C.steelD));
      o += R(365, 92, 32, 5, C.steel) + R(400, 92, 5, 27, h(2, C.ink)) + O(402, 82, 13, C.card, `stroke="${h(2, C.ink)}" stroke-width="3.5"`) + L(402, 82, 408, 75, h(2, C.ink), 2);
      o += R(296, 134, 128, 256, C.water) + (on(6) ? R(296, 134, 128, 256, C.waterD, 'opacity=".75"') : '') + R(355, 134, 10, 56, h(3, C.steelD));
      o += R(286, 134, 10, 256, h(5, C.waterD), 'opacity=".85"') + R(424, 134, 10, 256, h(5, C.waterD), 'opacity=".85"') + R(276, 118, 168, 17, C.steel, 'rx="2"') + R(306, 104, 9, 15, h(4, C.steelD)) + R(301, 98, 19, 7, h(4, C.steelD));
      o += R(268, 388, 184, 32, C.steel, 'rx="2"') + R(328, 346, 64, 44, h(12, C.steelD));
      o += P('M350 348V404H470', 'none', h(14, C.card), 3) + P('M370 348V396H470', 'none', h(14, C.card), 3) + P('M312 390V404H250', 'none', h(13, C.waterD), 4) + tap(258, 404, h(13, C.ink)) + tap(462, 400, h(14, C.ink));
      o += clay(360, 212, 122, flat(31), { mem: false, fill: on(9) ? C.red : C.soil }) + stone(360, 334, 64, 12, on(8)) + R(328, 188, 64, 24, h(7, C.steelD), 'rx="2"');
      o += L(326, 192, 326, 370, h(10, C.mem), 4) + L(394, 192, 394, 370, h(10, C.mem), 4);
      for (const y of [195, 204, 356, 365]) o += O(323, y, 4, h(11, C.ring)) + O(397, y, 4, h(11, C.ring));
      // numbered markers, with a short tick where the marker sits beside its part
      const AT = [[262, 24], [324, 57, 338, 57], [428, 82, 416, 82], [360, 162], [284, 101, 300, 101], [429, 172], [409, 232], [360, 200], [311, 340, 329, 340], [360, 272], [311, 246, 325, 246], [412, 361, 401, 361], [360, 380], [290, 404], [430, 400], [360, 463]];
      AT.forEach(([x, y, tx, ty], i) => { const f = on(i); o += (tx ? L(x, y, tx, ty, f ? C.red : C.mut, 2) : '') + O(x, y, f ? 13 : 10, f ? C.red : C.card, `stroke="${f ? C.card : C.ink}" stroke-width="1.6"`) + T(x, y + (f ? 5.6 : 4.8), i + 1, { size: f ? 16 : 13.5, w: 700, a: 'middle', c: f ? C.card : C.ink }); });
      o = M(DX, 0, o);
      PARTS.forEach((q, i) => { const y = 36 + i * 29.6, f = on(i); o += (f ? R(500, y - 21, 218, 29, C.red, 'rx="7"') : '') + T(528, y, i + 1, { size: 15, w: 700, a: 'end', c: f ? C.card : C.mut }) + T(538, y, q[0], { size: 18, w: f ? 700 : 500, c: f ? C.card : C.ink }); });
      // instructor with a pointer
      const X = 76, Y = 216, K = .84, sh = [X + 52 * K, Y + 14 * K], tipOf = i => { const [x, y] = AT[i], ax = x + DX, d = Math.hypot(ax - sh[0], y - sh[1]); return [ax - (ax - sh[0]) / d * 16, y - (y - sh[1]) / d * 16]; };
      const rest = [186, 92], f = clamp(z - cur), idle = !fixed && (cur < 0 || cur > 15);
      let tip = idle ? rest : tipOf(cur);
      if (!fixed && cur >= 0 && cur <= 16) { const e = clamp(f / .3), kk = e * e * (3 - 2 * e), a = cur ? tipOf(cur - 1) : rest; tip = [lerp(a[0], tip[0], kk), lerp(a[1], tip[1], kk)]; }
      const d = Math.hypot(tip[0] - sh[0], tip[1] - sh[1]), hd = clamp(d - 175, 74, 138), hand = [sh[0] + (tip[0] - sh[0]) * hd / d, sh[1] + (tip[1] - sh[1]) * hd / d], back = [hand[0] - (tip[0] - sh[0]) / d * 16, hand[1] - (tip[1] - sh[1]) / d * 16];
      const pose = { x: X, y: Y, k: K, legs: 1, look: idle && cur > 15 ? [.1, .1] : [1, clamp((tip[1] - 150) / 190, -1, 1)], talk: fixed ? 0 : chat(s, 25.6), blink: fixed ? 0 : wink(s), hand };
      o += L(6, 484, 196, 484, C.line, 3, 'stroke-linecap="round"') + instructor({ ...pose, part: 'body' }) + L(back[0], back[1], tip[0], tip[1], C.ink, 4.5, 'stroke-linecap="round"') + O(tip[0], tip[1], 4.5, C.red) + instructor({ ...pose, part: 'arm' });
      return o;
    } });

  // 3 -------------------------------------------------------------------- the letters
  S.push({ id: '03-UU-CU-CD', group: 'Before the test', title: 'What the letters mean', sub: 'UU, CU and CD: when can water leave the specimen?', dur: 14,
    cap: [[0, 'Every triaxial test has two stages: all-around pressure, then shearing.'], [2, 'First letter: the pressure stage. Consolidated means the specimen may drain and shrink.'], [6, 'Second letter: the shear stage. Drained means water may leave while shearing.'], [10, 'UU: drainage stays closed in both stages, so the volume of a saturated specimen does not change.']],
    take: 'In UU, water never leaves. That is why it is the fastest of the three tests.', src: 'Slides 7 and 8; ASTM D2850-25 section 1.2.',
    draw(s) {
      const a = seg(s, 2.4, 5), b = seg(s, 6.4, 9), hi = seg(s, 10, 10.8), cols = [['UU', 'Unconsolidated', 'Undrained', 0, 0], ['CU', 'Consolidated', 'Undrained', 1, 0], ['CD', 'Consolidated', 'Drained', 1, 1]];
      let o = G(hi, R(108, 6, 192, 484, C.water, 'rx="10" opacity=".55"'));
      o += T(8, 160, 'Stage 1', { size: 18, w: 700 }) + T(8, 184, 'pressure', { size: 17, c: C.mut }) + T(8, 370, 'Stage 2', { size: 18, w: 700 }) + T(8, 394, 'shear', { size: 17, c: C.mut }) + L(8, 274, 712, 274, C.line, 1.5);
      cols.forEach(([nm, w1, w2, c1, c2], i) => {
        const cx = 204 + i * 200;
        o += T(cx, 42, nm, { size: 32, w: 700, a: 'middle', c: i === 0 ? C.red : C.ink });
        const cell = (y, drains, k, k0, shear, word, pre) => {
          const sh = drains ? k * 7 : 0, pr = pre ? 7 : 0, ax = shear ? k * 14 : 0, H = 92 - (sh + pr) * .8 - ax, W = 27 - (sh + pr) * .45 + ax * .22, top = y + 92 - H;
          let q = plate(cx, top - 8, 60, 8) + clay(cx, top, H, t => W + (shear ? ax * .35 * Math.sin(Math.PI * t) : 0)) + plate(cx, y + 92, 60, 8);
          q += G(shear ? .55 : k, sides(cx, shear ? 37 : 30, y + 16, y + 78, 20, C.blue, 3)) + (shear ? G(k, down(cx, 14, top - 10, 24, C.red, 2, 3)) : G(k, down(cx, 14, top - 10, 18, C.blue, 2)));
          q += L(cx, y + 100, cx, y + 114, C.steelD, 3) + L(cx, y + 114, cx + 44, y + 114, C.steelD, 3) + valve(cx + 44, y + 114, drains);
          if (drains) for (let j = 0; j < 3; j++) { const f = (s * .9 + j / 3) % 1; if (k > 0 && k < 1) q += G(1 - f, O(cx + 62 + f * 22, y + 114 + f * 10, 3.5, C.waterD)); }
          return q + G(k0, T(cx - 6, y + 146, word, { size: 17, w: 600, a: 'middle', c: drains ? C.green : C.red }));
        };
        o += cell(96, c1, a, seg(s, 3.4, 4.4), false, w1, false) + cell(322, c2, b, seg(s, 7.4, 8.4), true, w2, c1 === 1);
      });
      return o;
    } });

  // 4 -------------------------------------------------------------------- assembly
  const ASM = ['Porous stone', 'Clay specimen', 'Top cap', 'Membrane in stretcher', 'Release the membrane', 'O-ring stretcher on', 'Two O-rings on pedestal', 'Two O-rings on top cap'];
  S.push({ id: '04-Specimen-Assembly', group: 'In the lab', title: 'Assembling the specimen', sub: 'Porous stone, specimen, top cap, membrane and O-rings, in order.', dur: 20,
    cap: [[0, 'Place the porous stone on the pedestal.'], [2, 'Measure and weigh the specimen first, then set it on the porous stone.'], [4, 'Set the top cap directly on the specimen.'], [6, 'Suction holds the membrane against the stretcher, so it slides over without touching the clay.'], [8.8, 'Stop the suction and unfold both ends. The membrane grips the cap, specimen and pedestal.'], [11.2, 'Bring the O-rings around the specimen on the O-ring stretcher.'], [13, 'Release two O-rings onto the membrane around the pedestal.'], [15, 'Release two O-rings onto the membrane around the top cap.'], [17.6, 'The specimen is sealed from the cell water. The drainage valves stay closed.']],
    take: 'The membrane and O-rings keep pressurised cell water out of the clay. One leak spoils the test.', src: 'Procedure used in the CE363 lab session; membrane and O-ring handling from lab manual sections 4 and 6. The manual itself lists impermeable end plates in place of the porous stone.',
    draw(s) {
      const cx = 312, cur = s < 2 ? 0 : s < 4 ? 1 : s < 6 ? 2 : s < 8.8 ? 3 : s < 11.2 ? 4 : s < 13 ? 5 : s < 15 ? 6 : s < 17.6 ? 7 : 8;
      const X = 104, Y = 262, K = 1.08, rest = [214, 402];
      const LIFT = [[-66, -120], [-78, -66], [-78, 96]];
      let o = '';
      // a piece is lifted from the instructor's side, moved over the pedestal and lowered
      const move = (t, t0, x0, y0) => { const a = seg(t, t0, t0 + .75), b = seg(t, t0 + .7, t0 + 1.4); return [lerp(x0, 0, a), lerp(lerp(y0, -34, a), 0, b)]; };
      const tube = t => (1 - seg(t, 6.2, 7.9)) * -330 - seg(t, 9.9, 11) * 420;             // membrane stretcher
      const ringY = t => lerp(lerp(lerp(40, 256, seg(t, 11.3, 12.8)), 368, seg(t, 13.1, 14) * (1 - seg(t, 14.5, 15.6))), 146, seg(t, 14.5, 15.6)) - seg(t, 16.7, 17.5) * 150;
      let base = R(cx - 135, 456, 270, 30, C.steel, 'rx="3"') + R(cx - 52, 376, 104, 82, C.steelD);
      base += T(cx, 477, 'Cell base', { size: 16, a: 'middle', c: '#fff', w: 600 }) + T(cx, 450, 'Pedestal', { size: 16, a: 'middle', c: '#fff', w: 600 });
      const piece = (t0, x0, y0, g) => { const [dx, dy] = move(s, t0, x0, y0); return G(seg(s, t0 - .3, t0 + .05), M(dx, dy, g)); };
      o += piece(.45, ...LIFT[0], stone(cx, 358, 104, 18));
      o += piece(2.45, ...LIFT[1], clay(cx, 158, 200, flat(50), { mem: false }));
      o += piece(4.45, ...LIFT[2], R(cx - 52, 106, 104, 52, C.steelD, 'rx="3"') + R(cx - 9, 94, 18, 13, C.steelD) + T(cx, 138, 'Top cap', { size: 16, a: 'middle', c: '#fff', w: 600 }));
      if (s < 2) o += G(seg(s, 1.5, 1.9), T(cx + 62, 373, 'porous stone', { size: 16, w: 600, c: C.mut }));
      const st = seg(s, 6.2, 7.9), rel = seg(s, 9, 9.8), out = seg(s, 9.9, 11);
      if (s > 6) {
        const dy = (1 - st) * -330, mw = lerp(74, 54, rel), ty = tube(s);
        o += G(seg(s, 6, 6.4), M(0, dy, L(cx - mw, 108, cx - mw, 432, C.mem, 5) + L(cx + mw, 108, cx + mw, 432, C.mem, 5)));
        o += G(seg(s, 6, 6.4) * (1 - seg(s, 10.5, 11)), M(0, ty, R(cx - 86, 114, 9, 312, C.steel) + R(cx + 77, 114, 9, 312, C.steel) + R(cx + 86, 248, 40, 9, C.amber) + G(st * (1 - rel), ...[0, 1, 2].map(j => A(cx + 90 + j * 20, 280, cx + 107 + j * 20, 280, C.amber, 2.5)), T(cx + 90, 308, 'suction', { size: 17, w: 600, c: C.amber }))));
      }
      if (s > 11.2) {
        const d = seg(s, 13.3, 14.6), u = seg(s, 15.3, 16.6), away = seg(s, 16.7, 17.5), sy = ringY(s);
        o += G((1 - away) * seg(s, 11.2, 11.5), R(cx - 76, sy - 26, 8, 66, C.steel) + R(cx + 68, sy - 26, 8, 66, C.steel));
        [[0, 122, u], [1, 142, u], [2, 394, d], [3, 414, d]].forEach(([i, ty, k]) => { const q = seg(k, .55, 1), y = lerp(sy - 14 + i * 14, ty, q), x = lerp(82, 61, q); o += G(seg(s, 11.2, 11.5), O(cx - x, y, 6, C.ring), O(cx + x, y, 6, C.ring)); });
      }
      // where the hand is at time t, then averaged over a short window so that it never jumps
      const grip = t => { const at = (i, t0, hy) => { const [dx, dy] = move(t, t0, ...LIFT[i]); return [cx - 56 + dx, hy + dy]; };
        return t < 1.95 ? at(0, .45, 367) : t < 3.95 ? at(1, 2.45, 262) : t < 5.75 ? at(2, 4.45, 134) : t < 10.8 ? [cx - 86, Math.max(86, Math.min(412 + tube(t), Math.max(150, 290 + tube(t))))] : t < 17.1 ? [cx - 86, Math.max(92, ringY(t) + 6)] : t < 17.9 ? rest : [232, 236]; };
      const W = Math.min(.42, s * 1.2, Math.max(.05, 20 - s)), hand = [0, 0]; for (let i = -8; i <= 8; i++) { const q = grip(clamp(s + W * i / 8, 0, 19.99)); hand[0] += q[0] / 17; hand[1] += q[1] / 17; }
      const show = seg(s, 17.9, 18.4), hold = [[0, 1.85], [2.3, 3.85], [4.3, 5.85], [6, 10.9], [11.2, 17.2]].some(([a, b]) => s > a && s < b);
      const pose = { x: X, y: Y, k: K, look: show > .5 ? [.15, .1] : [1, clamp((hand[1] - 190) / 150, -.8, 1)], talk: chat(s, 19.6), blink: wink(s), hand, grip: hold ? 'fist' : 'open' };
      return instructor({ ...pose, part: 'body' }) + R(2, 486, 458, 50, '#8a6038', 'rx="3"') + R(2, 486, 458, 9, '#a7794c', 'rx="3"') + base + o + instructor({ ...pose, part: 'arm' }) + steps(474, 66, ASM, cur, 52);
    } });

  // 5 -------------------------------------------------------------------- filling
  const FIL = ['Ram close to top cap', 'Reservoir on, vent open', 'Cell full, close vent', 'Ram touches top cap', 'Zero the readings', 'Switch to controller', 'Apply cell pressure'];
  S.push({ id: '05-Filling-and-Pressure', group: 'In the lab', title: 'Filling the cell and applying pressure', sub: 'From an empty cell to the all-around pressure σ_3.', dur: 18,
    controls: [{ k: 's3', type: 'range', label: 'Cell pressure σ_3', unit: 'kPa', min: 400, max: 850, step: 50, v: 400 }],
    cap: [[0, 'Bring the ram almost into contact with the top cap.'], [2, 'Open the air vent and connect the reservoir. Air leaves as water rises.'], [7, 'When the cell is full, close the vent.'], [8.6, 'Move the ram until the proving ring dial just moves. That is contact.'], [10.4, 'Set the proving ring and displacement dials to zero.'], [12, 'Disconnect the reservoir and connect the pressure controller.'], [13.6, 'Apply σ_3. It acts equally on every side of the specimen.']],
    take: 'Vent open while filling, closed before pressure. Take zero readings at first contact.', src: 'Lab manual section 6 (steps 16 to 21) and section 7 (step 1). Cell pressures are those used in the CE363 lab session.',
    draw(s, p) {
      const f = lin(s, 2.8, 7), cur = s < 2 ? 0 : s < 7 ? 1 : s < 8.6 ? 2 : s < 10.4 ? 3 : s < 12 ? 4 : s < 13.6 ? 5 : 6, pr = seg(s, 13.8, 16), cx = 285, open = s > 2.2 && s < 7.4, res = s > 2.4 && s < 12.2, con = s > 12.8;
      const ram = lerp(-10, 0, seg(s, 8.7, 9.8)), wy = lerp(420, 92, f);
      let o = R(195, 92, 180, 328, C.card) + R(195, wy, 180, 420 - wy, C.water) + G(pr * .35, R(195, 92, 180, 328, C.waterD));
      o += R(185, 92, 10, 328, C.waterD, 'opacity=".8"') + R(375, 92, 10, 328, C.waterD, 'opacity=".8"') + R(172, 74, 226, 19, C.steel, 'rx="2"') + R(172, 420, 226, 34, C.steel, 'rx="2"');
      o += R(cx - 36, 354, 72, 66, C.steelD) + stone(cx, 342, 72, 12) + clay(cx, 192, 150, flat(35)) + R(cx - 36, 166, 72, 26, C.steelD, 'rx="2"');
      o += M(0, ram, R(cx - 6, 46, 12, 120, C.steelD) + pring(cx, 11, 18, 0, C.blue)) + T(cx + 30, 35, s < 9.6 || s > 13.6 ? 'Proving ring' : s < 10.6 ? 'Proving ring: contact' : 'Proving ring: 0 div', { size: 17, w: 600, c: C.blue });
      o += R(212, 56, 9, 18, C.steelD) + (open ? R(207, 40, 19, 7, C.green) : R(207, 50, 19, 7, C.red)) + T(200, 56, open ? 'Vent open' : 'Vent closed', { size: 17, w: 600, a: 'end', c: open ? C.green : C.red });
      if (open && f > 0) for (let j = 0; j < 3; j++) { const k = (s + j / 3) % 1; o += G(1 - k, O(216 + Math.sin(k * 6 + j) * 5, 38 - k * 28, 4, 'none', `stroke="${C.waterD}" stroke-width="2"`)); }
      // plumbing
      o += R(28, 130, 84, 96, C.card, `stroke="${C.steelD}" stroke-width="2.5"`) + R(30, lerp(146, 194, f), 80, 224 - lerp(146, 194, f), C.water) + T(70, 118, 'Reservoir', { size: 17, a: 'middle', w: 600 });
      o += R(22, 300, 96, 64, C.steelD, 'rx="5"') + R(32, 310, 76, 30, C.card, 'rx="3"') + T(70, 332, con ? Math.round(+p.s3 * pr) + ' kPa' : 'off', { size: 17, w: 700, a: 'middle' }) + T(70, 390, 'Pressure', { size: 17, a: 'middle', w: 600 }) + T(70, 411, 'controller', { size: 17, a: 'middle', w: 600 });
      o += L(150, 437, 216, 437, C.waterD, 6) + L(216, 437, 216, 420, C.waterD, 6) + L(150, 440, 150, 266, C.waterD, 6) + P('M112 200H150V266', 'none', res ? C.waterD : C.line, 6, res ? '' : DASH) + P('M118 332H147', 'none', con ? C.waterD : C.line, 6, con ? '' : DASH);
      const len = 14 + 28 * (+p.s3 / 850);
      o += G(pr, sides(cx, 36, 214, 330, len, C.red, 5) + down(cx - 22, 8, 164, len * .8, C.red, 2) + down(cx + 22, 8, 164, len * .8, C.red, 2) + T(cx, 276, 'σ_3', { size: 24, w: 700, a: 'middle', c: C.red, halo: C.soil }));
      return o + steps(440, 110, FIL, cur, 52);
    } });

  // 6 -------------------------------------------------------------------- pore pressure
  S.push({ id: '06-Pore-Pressure-Response', group: 'In the lab', title: 'Where the cell pressure goes', sub: 'Stage 1: pore water or soil skeleton?', dur: 11,
    controls: [{ k: 's3', type: 'range', label: 'Cell pressure increase Δσ_3', unit: 'kPa', min: 50, max: 850, step: 50, v: 400 }, { k: 'sat', type: 'select', label: 'Specimen', v: 1, opts: [[1, 'Saturated'], [0, 'Partly saturated']] }],
    capFn: (s, p) => +p.sat ? (s < 1.5 ? 'Saturated clay, drainage closed. Now raise the cell pressure.' : s < 6 ? 'The water cannot escape and hardly compresses, so it takes the whole increase.' : 'Δu = Δσ_3, so Δσ′ = 0. The clay skeleton feels no difference.') : (s < 1.5 ? 'Partly saturated clay: the pores hold water and air.' : s < 6 ? 'Air compresses, so the pores shrink and the skeleton takes part of the increase.' : 'Δu is smaller than Δσ_3, so σ′ rises even with drainage closed.'),
    take: 'Saturated and undrained: raising σ_3 raises only the pore pressure. Effective stress, and so strength, stays the same.', src: 'Slides 8 and 21; ASTM D2850-25 sections 5.2 and 5.3. The partly saturated case uses an example value B = 0.6. Pore pressure is not measured in this test.',
    draw(s, p) {
      const k = seg(s, 1.5, 6), sat = +p.sat, B = sat ? 1 : .6, d = +p.s3, len = 10 + 36 * k * Math.sqrt(d / 850), sh = sat ? 0 : 3 * k;
      let o = R(28, 70, 190, 336, C.water, 'rx="6"') + G(.4 * k * Math.sqrt(d / 850), R(28, 70, 190, 336, C.waterD, 'rx="6"'));
      o += plate(123, 122, 84, 14) + clay(123, 136, 200, flat(40 - sh)) + plate(123, 336, 84, 14) + sides(123, 42, 156, 316, len * .9, C.red, 4) + down(123, 26, 118, len * .8, C.red, 3) + up(123, 26, 354, len * .8, C.red, 3) + T(123, 436, 'Cell pressure', { size: 17, a: 'middle', w: 600, c: C.red });
      // magnifier
      const mx = 338, my = 236, r = 92;
      o += L(150, 220, mx - 70, my - 62, C.mut, 1.5) + L(150, 250, mx - 70, my + 62, C.mut, 1.5) + O(mx, my, r, C.waterD, `stroke="${C.ink}" stroke-width="3"`);
      const gs = [[-50, -46, 25], [4, -58, 23], [52, -36, 24], [-60, 12, 23], [-8, -4, 26], [46, 18, 26], [-34, 56, 25], [18, 62, 22]], q = 1 - (sat ? 0 : .05 * k);
      o += gs.map(([x, y, rr]) => O(mx + x * q, my + y * q, rr * 1.1, C.soil, `stroke="${C.soilD}" stroke-width="2"`)).join('');
      if (!sat) o += [[-32, -20, 10], [24, -28, 9], [-34, 27, 9], [18, 32, 10]].map(([x, y, rr]) => O(mx + x * q, my + y * q, rr * (1 - .42 * k), C.card, `stroke="${C.ink}" stroke-width="1.5"`)).join('');
      o += T(mx, 356, sat ? 'pores full of water' : 'pores: water and air', { size: 17, a: 'middle', c: C.mut });
      // bars
      const y0 = 400, H = v => v / 850 * 300;
      o += L(462, y0, 712, y0, C.ink, 2);
      [['Δσ_3', d * k, C.red, 'total'], ['Δu', d * k * B, C.blue, 'water'], ['Δσ′', d * k * (1 - B), C.green, 'skeleton']].forEach(([t, v, c, w], i) => { const x = 502 + i * 84; o += R(x - 27, y0 - H(v), 54, H(v), c) + T(x, y0 - H(v) - 10, Math.round(v), { size: 20, w: 700, a: 'middle', c }) + T(x, y0 + 28, t, { size: 20, w: 700, a: 'middle', c }) + T(x, y0 + 52, w, { size: 17, a: 'middle', c: C.mut }); });
      return o + T(462, 40, 'Change in stress (kPa)', { size: 17, c: C.mut }) + T(28, 40, 'Drainage closed', { size: 17, w: 600, c: C.red });
    } });

  // 7 -------------------------------------------------------------------- shearing
  const GR = 9.81, KG = .5, KR = KG * GR;                      // gravity m/s²; example ring constant in kg/div and N/div
  S.push({ id: '07-Shearing-Stage', group: 'In the lab', title: 'Shearing the specimen', sub: 'Stage 2: the cell moves up and the ram stays put.', dur: 14,
    controls: [{ k: 'rate', type: 'range', label: 'Axial strain rate', unit: '% per min', min: .5, max: 2, step: .1, v: 1 }],
    capFn: (s, p) => { const r = +p.rate; return s < 2 ? 'The loading frame is fixed. The motor lifts the cell at a constant speed.' : s < 7 ? 'The ram is held through the proving ring, so the rising base shortens the specimen.' : s < 11.5 ? `For a 100 mm specimen, ${r.toFixed(1)} % per minute is ${r.toFixed(1)} mm per minute.` : `At this rate, 15 % strain takes ${n(Math.round(150 / r) / 10)} minutes.`; },
    take: 'You set the displacement rate and read two gauges: axial displacement and proving ring. The specimen gets shorter and wider at constant volume.', src: 'Lab manual section 7 (steps 2 to 4) and data sheet; slides 9 and 15. Example specimen: 50 mm diameter, 100 mm high. Example ring constant: 0.5 kg/div, with g = 9.81 m/s².',
    draw(s, p) {
      const e = 15 * lin(s, 1.4, 11.5), H0 = 170, u = H0 * e / 100, cx = 165, top = 170, by = 356 - u, H = by - 14 - top, w = 42 / Math.sqrt(1 - e / 100);
      const Ao = Math.PI * 625, load = x => flatQ(x) / 1000 * area(Ao, x), F = load(e);
      let o = R(26, 20, 278, 20, C.steelD, 'rx="3"') + R(32, 20, 9, 470, C.steel) + R(289, 20, 9, 470, C.steel) + T(165, 15, 'Fixed frame', { size: 16, a: 'middle', w: 600 });
      o += R(80, by - 238, 170, 292, C.water) + R(72, by - 238, 8, 292, C.waterD) + R(250, by - 238, 8, 292, C.waterD) + R(60, by - 252, 210, 15, C.steel, 'rx="2"') + R(60, by + 54, 210, 24, C.steel, 'rx="2"');
      o += pring(cx, 40, 17, F / 300 * .12, C.blue) + R(cx - 6, 74 - F / 300 * 4, 12, 78 + F / 300 * 4, C.steelD) + R(cx - 44, 150, 88, 20, C.steelD, 'rx="2"') + clay(cx, top, H, t => w + e * .55 * Math.sin(Math.PI * t)) + stone(cx, by - 14, 88, 12) + R(cx - 44, by - 2, 88, 56, C.steelD);
      o += R(cx - 22, by + 78, 44, 470 - by - 78, C.steel) + R(cx - 62, 456, 124, 34, C.steelD, 'rx="4"') + T(cx, 479, 'Motor', { size: 16, a: 'middle', c: '#fff', w: 600 });
      o += A(312, 440, 312, 392, C.red, 5) + T(326, 412, 'cell', { size: 17, w: 700, c: C.red }) + T(326, 433, 'moves up', { size: 17, w: 700, c: C.red });
      const t = e / +p.rate, mm = Math.floor(t + 1e-9), ss = Math.floor((t - mm) * 60 + 1e-6);
      [['Time', `${mm}:${String(Math.max(0, ss)).padStart(2, '0')} min`, C.ink], ['Displacement', e.toFixed(1) + ' mm', C.green], ['Axial strain', e.toFixed(1) + ' %', C.green], ['Proving ring', Math.round(F / KR) + ' div', C.blue], ['Axial load', Math.round(Math.round(F / KR) * KR) + ' N', C.blue]].forEach(([a, b, c], i) => { o += T(424, 32 + i * 33, a, { size: 17, c: C.mut }) + T(710, 32 + i * 33, b, { size: 20, w: 700, a: 'end', c }) + L(424, 43 + i * 33, 710, 43 + i * 33, C.line, 1); });
      const X = 440, Y = 440, W = 270, Hh = 190, pts = []; for (let i = 0; i <= 60; i++) { const q = e * i / 60; pts.push([X + q / 15 * 245, Y - load(q) / 300 * 170]); }
      o += axes(X, Y, W, Hh, 'displacement (mm)', 'Load (N)') + P(poly(pts), 'none', C.blue, 3.5) + O(...pts[60], 6, C.blue);
      for (const v of [5, 10, 15]) o += L(X + v / 15 * 245, Y, X + v / 15 * 245, Y + 5, C.ink, 2) + T(X + v / 15 * 245, Y + 21, v, { size: 15, a: 'middle', c: C.mut });
      return o;
    } });

  // 8 -------------------------------------------------------------------- proving ring
  S.push({ id: '08-Proving-Ring', group: 'In the lab', title: 'Reading the proving ring', sub: 'From dial divisions to kilograms, then to newtons.', dur: 14,
    controls: [{ k: 'K', type: 'range', label: 'Proving ring constant', unit: 'kg/div', min: .1, max: 2, step: .05, v: KG }],
    capFn: (s, p) => { const K = +p.K, kg = n(60 * K); return s < 2 ? 'The proving ring sits between the fixed frame and the loading ram.' : s < 6.5 ? 'The load squeezes the ring very slightly. The dial inside measures that change in divisions.' : s < 10 ? `Multiply by the ring constant: 60 div × ${n(K)} kg/div = ${kg} kg.` : `Multiply by g to get newtons: ${kg} kg × 9.81 m/s² = ${(60 * K * GR).toFixed(1)} N.`; },
    take: 'Axial load (N) = proving ring reading (div) × ring constant (kg/div) × 9.81. Use the constant given for your ring.', src: 'Ring constant in kg/div as used in the CE363 lab session. The reading and default constant are examples. Ring deformation is exaggerated.',
    note: '<h3>Units</h3><p>Stress needs force, not mass. Convert kg to N before you divide by the corrected area. If your data sheet asks for the constant in N/div, multiply kg/div by 9.81: 0.5 kg/div = 4.905 N/div.</p><h3>Two dials, two jobs</h3><ul><li><b>Proving ring dial:</b> divisions × ring constant × 9.81 = axial load in N.</li><li><b>Axial deformation dial:</b> divisions × millimetres per division = displacement in mm. Read the value of one division from the gauge face.</li></ul>',
    draw(s, p) {
      const k = lin(s, 2, 6.5), N = 60 * k, K = +p.K, cx = 185, top = 92, r0 = 128, q = 13 * k, ry = r0 - q, rx = r0 + q * .85, cy = top + ry;
      let o = R(60, 18, 250, 22, C.steelD, 'rx="3"') + T(185, 35, 'Fixed frame', { size: 16, a: 'middle', c: '#fff', w: 600 }) + R(cx - 16, 40, 32, top - 32, C.steel);
      o += `<circle cx="${cx}" cy="${top + r0}" r="${r0}" fill="none" stroke="${C.mut}" stroke-width="2" ${DASH}/><ellipse cx="${cx}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${C.steelD}" stroke-width="15"/>`;
      const b = top + 2 * ry; o += R(cx - 16, b - 4, 32, 26, C.steel) + R(cx - 11, b + 22, 22, 80, C.steelD) + A(cx + 48, b + 100, cx + 48, b + 100 - 20 - 44 * k, C.red, 5) + T(cx + 62, b + 84, 'load', { size: 18, w: 700, c: C.red });
      const dy = cy + 14, D = 62; o += R(cx - 4, top + 6, 8, dy - D - top - 4, C.ink) + R(cx - 7, dy + D, 14, b - dy - D - 4, C.steel) + O(cx, dy, D, C.card, `stroke="${C.ink}" stroke-width="4"`);
      for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, l = i % 5 ? 6 : 11; o += L(cx + Math.sin(a) * (D - 5), dy - Math.cos(a) * (D - 5), cx + Math.sin(a) * (D - 5 - l), dy - Math.cos(a) * (D - 5 - l), C.ink, i % 5 ? 1.5 : 2.5); }
      [['0', 0, -33], ['25', 35, 6], ['50', 0, 45], ['75', -35, 6]].forEach(([t, x, y]) => { o += T(cx + x, dy + y, t, { size: 15, a: 'middle', c: C.mut }); });
      const a = N / 100 * 2 * Math.PI; o += L(cx - Math.sin(a) * 12, dy + Math.cos(a) * 12, cx + Math.sin(a) * 48, dy - Math.cos(a) * 48, C.red, 3.5) + O(cx, dy, 5, C.red);
      const div = Math.round(N), kg = div * K, k2 = Math.max(.2, seg(s, 6.8, 7.8)), k3 = Math.max(.2, seg(s, 10, 11));
      [['Dial reading', div + ' div', C.red, 1], ['Ring constant', '× ' + K.toFixed(2) + ' kg/div', C.ink, 1], ['Load in kilograms', '= ' + kg.toFixed(1) + ' kg', C.green, k2], ['Axial load: × 9.81 m/s²', '= ' + (kg * GR).toFixed(1) + ' N', C.blue, k3]].forEach(([t, v, c, op], i) => { const y = 62 + i * 92; o += G(op, T(420, y, t, { size: 18, c: C.mut }), T(420, y + 36, v, { size: 31, w: 700, c })) + (i < 3 ? L(420, y + 56, 700, y + 56, C.line, 1.5) : ''); });
      return o + T(420, 446, 'One turn of this dial = 100 divisions', { size: 17, c: C.mut });
    } });

  // 9 -------------------------------------------------------------------- area
  S.push({ id: '09-Corrected-Area', group: 'Results', title: 'Corrected area', sub: 'The specimen widens, so the load acts on a larger area.', dur: 12,
    controls: [{ k: 'D', type: 'range', label: 'Initial diameter D_0', unit: 'mm', min: 38, max: 100, step: 1, v: 50 }],
    cap: [[0, 'Initial area A_0 from the measured diameter.'], [2, 'Volume stays constant, so a shorter specimen must be wider.'], [6, 'Assume it stays a cylinder: A = A_0 / (1 − ε_{ax}), with ε_{ax} as a decimal.'], [9.6, 'Using A_0 all the way would overestimate the stress by 17.6 % at 15 % strain.']],
    take: 'Divide each load by the corrected area at that strain, not by the initial area.', src: 'Lab manual section 8; slides 17 and 18; ASTM D2850-25 section 9.5. Height drawn as 2 × diameter.',
    note: '<h3>Worked example from the lab slides</h3><p>Specimen 50 mm in diameter and 100 mm high. At a displacement of 0.2 mm the load is 200 N.</p><ol><li>A<sub>0</sub> = π × 50² / 4 = 1963.5 mm²</li><li>ε<sub>ax</sub> = 0.2 / 100 = 0.002, or 0.2 %</li><li>A = 1963.5 / (1 − 0.002) = 1967.4 mm²</li><li>σ<sub>dev</sub> = 200 / 1967.4 = 0.1017 N/mm² = 102 kPa</li></ol>',
    draw(s, p) {
      const e = 15 * lin(s, 1.8, 9.2), D = +p.D, A0 = Math.PI * D * D / 4, Ac = area(A0, e), H0 = 270, H = H0 * (1 - e / 100), w0 = 66, w = w0 / Math.sqrt(1 - e / 100), cx = 130, bot = 372;
      let o = plate(cx, bot, 190, 14) + clay(cx, bot - H, H, flat(w), { mem: false }) + plate(cx, bot - H - 14, 160, 14) + down(cx, 34, bot - H - 18, 40, C.red, 3, 3.4);
      o += `<rect x="${cx - w0}" y="${bot - H0}" width="${2 * w0}" height="${H0}" fill="none" stroke="${C.ink}" stroke-width="2" ${DASH}/>` + T(cx, 420, 'dashed: initial shape', { size: 17, a: 'middle', c: C.mut });
      const tx = 330, ty = 200;
      o += O(tx, ty, w, C.soil, `stroke="${C.soilD}" stroke-width="2"`) + O(tx, ty, w0, 'none', `stroke="${C.ink}" stroke-width="2" ${DASH}`) + T(tx, 116, 'Section', { size: 17, a: 'middle', c: C.mut }) + T(tx, 206, 'A', { size: 24, w: 700, a: 'middle' });
      const rows = [['ε_{ax} = ΔH / H_0', e.toFixed(1) + ' %', C.green], ['A_0', A0.toFixed(1) + ' mm²', C.ink], ['A = A_0 / (1 − ε_{ax})', Ac.toFixed(1) + ' mm²', C.red]];
      rows.forEach(([a, b, c], i) => { const y = 78 + i * 68; o += T(446, y, a, { size: 18, c: C.mut }) + T(446, y + 28, b, { size: 23, w: 700, c }); });
      const over = 100 * (e / 100) / (1 - e / 100), bw = 240;
      o += T(446, 316, 'Stress error if A_0 is used', { size: 18, c: C.mut }) + R(446, 330, bw, 20, C.line, 'rx="4"') + R(446, 330, bw * over / 20, 20, C.red, 'rx="4"') + T(446, 378, '+' + over.toFixed(1) + ' %', { size: 23, w: 700, c: C.red });
      return o + T(10, 480, 'σ_{dev} = axial load / A', { size: 20, w: 700 });
    } });

  // 10 -------------------------------------------------------------------- curve
  S.push({ id: '10-Stress-Strain-Curve', group: 'Results', title: 'Stress–strain curve and failure', sub: 'Find the failure point and know when to stop.', dur: 13,
    controls: [{ k: 'kind', type: 'select', label: 'Soil response', v: 'peak', opts: [['peak', 'Clear peak'], ['flat', 'No peak']] }],
    capFn: (s, p) => { const st = stopAt(p.kind); return p.kind === 'peak' ? (s < 5 ? 'Plot deviator stress against axial strain.' : s < 9 ? 'The highest deviator stress is the stress at failure.' : `Stop here: ${st.why}.`) : (s < 8.6 ? 'Plot deviator stress against axial strain. Here it keeps rising.' : 'No peak was reached, so take failure at 15 % strain and stop.'); },
    take: 'Failure is the peak deviator stress, or the value at 15 % strain, whichever comes first. Take this value to the Mohr circle to find c_u.', src: 'Lab manual section 7 (step 4) and section 8; ASTM D2850-25 section 3.2.1. Curves are illustrative.',
    note: '<h3>When to stop shearing</h3><p>Stop at whichever comes first:</p><ul><li>15 % axial strain</li><li>stress has peaked and then dropped by more than 20 %</li><li>strain is at least 5 % beyond the strain at the peak</li></ul>',
    draw(s, p) {
      const pk = p.kind === 'peak', f = pk ? peakQ : flatQ, end = stopAt(p.kind).e, e = end * lin(s, .8, 8.6), X = 270, Y = 420, W = 440, sx = v => X + v / 16 * 420, sy = q => Y - q / 140 * 330, ef = pk ? 6 : 15, pts = [];
      for (let i = 0; i <= 120; i++) { const q = e * i / 120; pts.push([sx(q), sy(f(q))]); }
      let o = '', soft = pk ? clamp((e - 5.5) / 5.5) : 0, H = 190 * (1 - e / 100), top = 330 - H, w = 44 / Math.sqrt(1 - e / 100);
      o += plate(105, top - 14, 100, 14) + clay(105, top, H, t => w + (pk ? 3 : e * .9) * Math.sin(Math.PI * t)) + plate(105, 330, 100, 14) + down(105, 26, top - 18, 12 + 40 * f(e) / QF, C.red, 3, 3.4) + T(105, 50, 'σ_{dev}', { size: 20, w: 700, a: 'middle', c: C.red });
      if (pk) o += G(soft, L(105 - w - 2, top + H * .2, 105 + w + 2, top + H * .8, C.ink, 4));
      o += axes(X, Y, W, 372, 'Axial strain ε_{ax} (%)', 'Deviator stress σ_{dev} (kPa)');
      for (const v of [5, 10, 15]) o += L(sx(v), Y, sx(v), Y + 6, C.ink, 2) + T(sx(v), Y + 24, v, { size: 16, a: 'middle', c: C.mut });
      for (const v of [40, 80, 120]) o += L(X - 6, sy(v), X, sy(v), C.ink, 2) + T(X - 10, sy(v) + 6, v, { size: 16, a: 'end', c: C.mut });
      o += P(poly(pts), 'none', C.blue, 4) + O(...pts[120], 6, C.blue);
      const kf = seg(s, pk ? 5.4 : 8.6, pk ? 6.2 : 9.4), ks = seg(s, 8.8, 9.4), kc = seg(s, 10, 11);
      o += G(kf, L(X, sy(QF), sx(ef), sy(QF), C.red, 2, DASH), L(sx(ef), sy(QF), sx(ef), Y, C.red, 2, DASH), O(sx(ef), sy(QF), 8, C.red), T(sx(ef) - (pk ? 0 : 6), sy(QF) - 18, 'failure: 120 kPa', { size: 18, w: 700, c: C.red, a: pk ? 'middle' : 'end' }));
      if (pk) o += G(ks, L(sx(end), 100, sx(end), Y, C.ink, 2, DASH), T(sx(end) + 8, 116, 'stop', { size: 18, w: 700 }));
      o += G(kc, T(sx(pk ? 11.4 : 14.6), sy(26), 'next: Mohr circle', { size: 18, w: 700, c: C.green, a: pk ? 'start' : 'end', halo: C.bg }));
      return o;
    } });

  // 11 ------------------------------------------------------------------- moduli
  S.push({ id: '11-Undrained-Moduli', group: 'Results', title: 'Undrained moduli E_0 and E_{50}', sub: 'Two slopes read from the same curve.', dur: 12,
    controls: [{ k: 'E', type: 'range', label: 'Initial stiffness E_0', unit: 'MPa', min: 2, max: 10, step: .5, v: 3 }],
    cap: [[0, 'Start from the deviator stress–strain curve.'], [3.4, 'E_0 is the slope of the curve at the origin: the initial tangent modulus.'], [6.6, 'Mark half of the failure stress on the curve.'], [8.4, 'E_{50} is the slope of the line from the origin to that point: the secant modulus.']],
    take: 'E_0 is a tangent at the origin. E_{50} is a secant at half the failure stress, so it is lower. Both are used for settlement.', src: 'Lab manual section 9; slides 6 and 22. Curve is illustrative, with 120 kPa at 15 % strain.',
    draw(s, p) {
      const E = +p.E * 1000, qa = 1 / (1 / QF - 1 / (E * .15)), f = e => { const d = E * e / 100; return d / (1 + d / qa); }, X = 80, Y = 420, W = 620;
      const eh = 100 * (1 / (1 / 60 - 1 / qa)) / E, E50 = 60 / (eh / 100) / 1000, sx = v => X + v / 16 * 590, sy = q => Y - q / 150 * 340, e = 15 * lin(s, .4, 3.2), pts = [];
      for (let i = 0; i <= 160; i++) { const q = e * (i / 160) ** 1.6; pts.push([sx(q), sy(f(q))]); }
      let o = axes(X, Y, W, 372, 'Axial strain ε_{ax} (%)', 'Deviator stress σ_{dev} (kPa)');
      for (const v of [5, 10, 15]) o += L(sx(v), Y, sx(v), Y + 6, C.ink, 2) + T(sx(v), Y + 24, v, { size: 16, a: 'middle', c: C.mut });
      for (const v of [60, 120]) o += L(X - 6, sy(v), X, sy(v), C.ink, 2) + T(X - 10, sy(v) + 6, v, { size: 16, a: 'end', c: C.mut });
      const k0 = seg(s, 3.6, 5), kh = seg(s, 6.6, 7.6), k5 = seg(s, 8.4, 9.8), q0 = 138, x0 = q0 / E * 100, x5 = 138 / (E50 * 1000) * 100;
      o += L(sx(0), sy(0), sx(x0 * k0), sy(q0 * k0), C.red, 3.5) + L(sx(0), sy(0), sx(x5 * k5), sy(138 * k5), C.green, 3.5) + P(poly(pts), 'none', C.blue, 4);
      o += G(seg(s, 3, 3.6), L(X, sy(120), sx(15), sy(120), C.mut, 2, DASH), O(sx(15), sy(120), 7, C.blue), T(sx(15), sy(120) - 14, 'failure stress', { size: 17, a: 'end', c: C.mut }));
      o += G(kh, L(X, sy(60), sx(eh), sy(60), C.mut, 2, DASH), O(sx(eh), sy(60), 8, C.green), T(sx(eh) + 16, sy(60) + 6, 'half of failure stress', { size: 17, c: C.mut, halo: C.bg }));
      o += G(k0, R(430, 282, 18, 4, C.red), T(456, 290, `E_0 = ${E / 1000} MPa`, { size: 21, w: 700, c: C.red })) + G(k5, R(430, 322, 18, 4, C.green), T(456, 330, `E_{50} = ${E50.toFixed(1)} MPa`, { size: 21, w: 700, c: C.green }), T(456, 356, `60 kPa at ${eh.toFixed(2)} % strain`, { size: 17, c: C.mut }));
      return o;
    } });

  // 12 ------------------------------------------------------------------- failure shapes
  S.push({ id: '12-Failure-Shapes', group: 'Results', title: 'Failure shapes', sub: 'Bulging, a shear plane, or both.', dur: 11,
    cap: [[0, 'Three identical specimens before shearing.'], [1.8, 'Bulging: the middle swells and no single plane appears. Common in soft clay.'], [5, 'Shear plane: one block slides on the other. Common in stiff clay.'], [8, 'Many specimens show both. Draw what you see.']],
    take: 'Sketch or photograph the specimen before it goes in the oven. The failure shape is part of your report.', src: 'Lab manual section 9; slides 15 and 16; ASTM D2850-25 section 8.10.',
    draw(s) {
      const k = lin(s, 1.2, 8.6); let o = '';
      ['Bulging', 'Shear plane', 'Both'].forEach((t, i) => {
        const cx = 125 + i * 235, H0 = 270, e = [15, 2, 8][i] * k / 100, H = H0 * (1 - e), top = 372 - H, w = 58, b = [30, 3, 17][i] * k, sl = clamp((k - .45) / .55) * [0, 24, 10][i], hot = i === 0 ? s > 1.8 && s < 5 : i === 1 ? s >= 5 && s < 8 : s >= 8;
        const hw = t => w + 3 * k + b * Math.sin(Math.PI * t);
        o += R(cx - 100, 372, 200, 14, C.steelD);
        if (sl <= 0) o += clay(cx, top, H, hw) + (i ? '' : '');
        else {                                                   // split along an inclined plane; upper block slides right and down
          const a = .28, c = .74, pid = 'c' + i, W = 140, ya = top + H * a, yc = top + H * c, dy = sl * (yc - ya) / (2 * w);
          o += `<defs><clipPath id="${pid}l"><path d="M${n(cx - W)} ${n(ya - (W - w) * (yc - ya) / (2 * w))}L${n(cx + W)} ${n(yc + (W - w) * (yc - ya) / (2 * w))}V420H${n(cx - W)}Z"/></clipPath><clipPath id="${pid}u"><path d="M${n(cx - W)} ${n(ya - (W - w) * (yc - ya) / (2 * w))}L${n(cx + W)} ${n(yc + (W - w) * (yc - ya) / (2 * w))}V0H${n(cx - W)}Z"/></clipPath></defs>`;
          o += `<g clip-path="url(#${pid}l)">${clay(cx, top, H, hw)}</g>` + M(sl, dy, `<g clip-path="url(#${pid}u)">${clay(cx, top, H, hw)}</g>`) + L(cx - w + sl, ya + dy, cx + w, yc, C.ink, 3.5);
        }
        const sp = sl > 0 ? sl * H * .46 / (2 * w) : 0, px = sl;
        o += plate(cx + px, top - 14 + sp, 136, 14) + G(k > 0 ? 1 : .3, down(cx + px, 34, top - 18 + sp, 34, C.red, 3, 3.4)) + T(cx, 424, t, { size: 20, w: 700, a: 'middle', c: hot ? C.red : C.ink });
        const X = cx - 50, Y = 490, f = i === 1 ? peakQ : i === 0 ? flatQ : x => .6 * flatQ(x) + .4 * peakQ(x) , p = []; for (let j = 0; j <= 40; j++) { const x = 15 * k * j / 40; p.push([X + x / 15 * 100, Y - f(x) / 120 * 40]); }
        o += P(`M${X} ${Y - 48}V${Y}H${X + 108}`, 'none', C.mut, 2) + P(poly(p), 'none', C.blue, 3);
      });
      return o;
    } });

  // ---------- Mohr plots: equal scales on both axes; a broken axis when it does not start at zero ----------
  function mohr(lo, hi, x0, y0, w, h, st, o = {}) {
    const off = lo > 0 ? 30 : 0, k = (w - off) / (hi - lo), sx = v => x0 + off + (v - lo) * k, sy = v => y0 - v * k; let g = '', t = '';
    for (let v = lo; v <= hi + 1e-6; v += st) { if (o.grid) g += L(sx(v), y0, sx(v), y0 - h + 8, C.line, 1, 'opacity=".7"'); if (v > 0 && sx(v) < x0 + w + 2) t += L(sx(v), y0, sx(v), y0 + 6, C.ink, 2) + T(sx(v), y0 + 23, v, { size: 15, a: 'middle', c: C.mut }); }
    for (let v = st; v * k < h - 14; v += st) { if (o.grid) g += L(x0, sy(v), x0 + w, sy(v), C.line, 1, 'opacity=".7"'); if (o.yt !== false) t += L(x0 - 6, sy(v), x0, sy(v), C.ink, 2) + T(x0 - 10, sy(v) + 5, v, { size: 15, a: 'end', c: C.mut }); }
    const br = lo > 0 ? R(x0 + 9, y0 - 5, 8, 10, C.bg) + L(x0 + 6, y0 + 8, x0 + 12, y0 - 8, C.ink, 2) + L(x0 + 14, y0 + 8, x0 + 20, y0 - 8, C.ink, 2) : '';
    return { k, sx, sy, frame: g + A(x0, y0, x0, y0 - h, C.ink, 2) + A(x0, y0, x0 + w + 14, y0, C.ink, 2) + br + t + (o.xl === '' ? '' : T(x0 + w + 14, y0 + 50, o.xl || 'Total normal stress σ (kPa)', { size: 17, a: 'end', c: C.mut })) + T(x0 - 6, y0 - h - 12, 'Shear stress τ (kPa)', { size: 17, c: C.mut }) };
  }
  const half = (m, a, b, k, c, w = 3.5, x = '') => { const r = (b - a) / 2 * m.k, p = [], cx = m.sx((a + b) / 2); if (k <= 0) return ''; for (let i = 0; i <= 60; i++) { const t = Math.PI * (1 - k * i / 60); p.push([cx + r * Math.cos(t), m.sy(0) - r * Math.sin(t)]); } return P(poly(p), 'none', c, w, x); };
  const SIG = (v = 400) => ({ k: 's3', type: 'range', label: 'Cell pressure σ_3', unit: 'kPa', min: 0, max: 850, step: 50, v });
  const DEV = { k: 'q', type: 'range', label: 'Deviator stress at failure σ_{dev}', unit: 'kPa', min: 40, max: 400, step: 5, v: 120 };

  // 13 ------------------------------------------------------------------- principal stresses
  S.push({ id: '13-Principal-Stresses', group: 'Mohr circle', title: 'Principal stresses at failure', sub: 'The two numbers every Mohr circle needs: σ_3 and σ_1.', dur: 12, controls: [SIG(), DEV],
    capFn: (s, p) => { const a = +p.s3, q = +p.q; return s < 3 ? (a ? `Stage 1: cell pressure acts on every side, so σ_3 = ${a} kPa.` : 'No cell pressure, σ_3 = 0. This is the unconfined compression case.') : s < 7.5 ? 'Stage 2: the ram adds deviator stress in the vertical direction only.' : `At failure: σ_1 = σ_3 + σ_{dev} = ${a} + ${q} = ${a + q} kPa.`; },
    take: 'σ_3 is the cell pressure. σ_1 is the cell pressure plus the deviator stress at failure.', src: 'Slide 20; ASTM D2850-25 section 9.9. Default cell pressure is from the CE363 lab session; the deviator stress is an example.',
    note: '<h3>Why these are principal stresses</h3><p>Water pressure pushes straight onto the membrane and the cap pushes straight down. The top and side of the specimen carry no shear stress, so the stresses on them are principal stresses.</p>',
    draw(s, p) {
      const a = +p.s3, q = +p.q, k1 = seg(s, .6, 2.4), k2 = seg(s, 3.2, 6.8), k3 = seg(s, 7.5, 8.5), cx = 170, top = 150 + 12 * k2, H = 236 - 12 * k2, w = 56 + 3 * k2, ga = a ? k1 : 0;
      let o = plate(cx, top - 18, 126, 18) + clay(cx, top, H, t => w + 7 * k2 * Math.sin(Math.PI * t)) + plate(cx, 386, 126, 18);
      o += G(ga, sides(cx, 64, 176, 366, 46, C.green, 5), down(cx, 44, top - 24, 34, C.green, 4), up(cx, 44, 410, 34, C.green, 4), T(cx - 122, 270, 'σ_3', { size: 24, w: 700, a: 'end', c: C.green }), T(cx + 122, 270, 'σ_3', { size: 24, w: 700, c: C.green }));
      o += G(k2, down(cx, 44, top - 64, 14 + 30 * k2, C.red, 4, 4), T(cx, 26, 'σ_{dev}', { size: 24, w: 700, a: 'middle', c: C.red }));
      const y0 = 400, mx = Math.max(a + q, 1), h = v => v / mx * 270, X1 = 460, X2 = 600;
      o += L(420, y0, 706, y0, C.ink, 2) + R(X1 - 40, y0 - h(a) * k1, 80, h(a) * k1, C.green) + R(X2 - 40, y0 - h(a) * k1, 80, h(a) * k1, C.green) + R(X2 - 40, y0 - h(a) * k1 - h(q) * k2, 80, h(q) * k2, C.red);
      o += T(X1, y0 + 26, 'Side', { size: 18, w: 600, a: 'middle' }) + T(X2, y0 + 26, 'Top', { size: 18, w: 600, a: 'middle' }) + T(420, 40, 'Stress on each face (kPa)', { size: 17, c: C.mut });
      o += G(k1, T(X1, y0 - h(a) * k1 - 12, `σ_3 = ${a}`, { size: 20, w: 700, a: 'middle', c: C.green })) + (h(a) > 30 ? G(k1, T(X2, y0 - h(a) / 2 + 6, a, { size: 18, w: 700, a: 'middle', c: C.bg })) : '') + (h(q) > 26 ? G(seg(k2, .8, 1), T(X2, y0 - h(a) - h(q) / 2 + 6, '+ ' + q, { size: 18, w: 700, a: 'middle', c: C.bg })) : G(seg(k2, .8, 1), T(X2 + 46, y0 - h(a) - h(q) / 2 + 6, '+ ' + q, { size: 18, w: 700, c: C.red })));
      return o + G(k3, T(X2, y0 - h(a + q) - 14, `σ_1 = ${a + q}`, { size: 22, w: 700, a: 'middle', c: C.red }));
    } });

  // 14 ------------------------------------------------------------------- step by step
  const CHALK = { ink: '#f4f7f2', mut: '#c9d8cd', line: '#8fae9d', bg: '#24513f', red: '#ff9d8f', blue: '#8fd0ff', green: '#a5e59a', amber: '#ffd966' };
  S.push({ id: '14-Mohr-Circle', group: 'Mohr circle', title: 'Drawing the Mohr circle, step by step', sub: 'Seven steps from two stresses to c_u. Try your own values.', dur: 20, controls: [SIG(), DEV],
    capFn: (s, p) => { const a = +p.s3, q = +p.q, b = a + q, N = [0, 2.6, 4.8, 7.4, 10, 12.4, 16].filter(t => t <= s + 1e-6).length; return N + '. ' + (s < 2.6 ? 'Use the same scale on both axes. One grid square is the same stress in each direction.' : s < 4.8 ? `Mark σ_3 = ${a} kPa on the σ axis.` : s < 7.4 ? `Mark σ_1 = ${a} + ${q} = ${b} kPa on the same axis.` : s < 10 ? `Centre = (σ_1 + σ_3) / 2 = (${b} + ${a}) / 2 = ${(a + b) / 2} kPa.` : s < 12.4 ? `Radius = (σ_1 − σ_3) / 2 = (${b} − ${a}) / 2 = ${q / 2} kPa.` : s < 16 ? 'Put the compass on the centre and draw the half circle from σ_3 to σ_1.' : `The top of the circle is the largest shear stress: c_u = ${q / 2} kPa.`); },
    take: 'Centre = (σ_1 + σ_3) / 2. Radius = (σ_1 − σ_3) / 2 = c_u.', src: 'Lab manual sections 8 and 9; slide 20; ASTM D2850-25 section 5.4. Default cell pressure is from the CE363 lab session; the deviator stress is an example.',
    note: '<h3>Worked example</h3><p>Cell pressure 400 kPa, deviator stress at failure 120 kPa.</p><ol><li>σ<sub>3</sub> = 400 kPa</li><li>σ<sub>1</sub> = 400 + 120 = 520 kPa</li><li>Centre = (520 + 400) / 2 = 460 kPa</li><li>Radius = (520 − 400) / 2 = 60 kPa</li><li>c<sub>u</sub> = 60 kPa</li></ol><p>Check: centre − radius = 460 − 60 = 400 kPa, which must equal σ<sub>3</sub>.</p>',
    draw(s, p) {
      const a = +p.s3, q = +p.q, b = a + q, st = nice(q * 1.6 / 5), lo = Math.max(0, Math.floor((a - .25 * q) / st) * st), hi = Math.ceil((b + .15 * q) / st) * st, mid = (a + b) / 2, r = q / 2, y = 372, page = C;
      C = { ...C, ...CHALK };                                                              // draw with chalk colours on the board
      const m = mohr(lo, hi, 66, y, 372, 296, st, { grid: 1 }), sx = m.sx, X = [sx(a), sx(b), sx(mid)], top = m.sy(r), RR = r * m.k;
      const at = (t, d = .4) => seg(s, t, t + d), kr = seg(s, 10.5, 11.5), kd = lin(s, 13, 15.6), k2 = seg(s, 5.5, 6.7), kt = seg(s, 16.6, 17.4), sweep = Math.PI * (1 - kd);
      let o = R(4, 4, 712, 438, '#a7794c', 'rx="8"') + R(13, 13, 694, 420, C.bg, 'rx="3"') + R(60, 438, 600, 9, '#8a6038', 'rx="3"') + R(88, 433, 26, 6, '#ffffff', 'rx="2"') + R(120, 433, 20, 6, '#ffd966', 'rx="2"');
      o += m.frame + half(m, a, b, kd, C.blue, 5);
      o += G(k2, L(X[0], y, lerp(X[0], X[1], k2), y, C.red, 6)) + G(at(3.5), O(X[0], y, 8, C.green), T(X[0] - 9, y - 15, 'σ_3', { size: 22, w: 700, a: a - lo < .1 * q ? 'start' : 'end', c: C.green, halo: C.bg }));
      o += G(at(6.6), O(X[1], y, 8, C.red), T(X[1] + 9, y - 15, 'σ_1', { size: 22, w: 700, c: C.red, halo: C.bg })) + G(at(8.5), O(X[2], y, 7, C.ink)) + G(at(8.6) * (1 - at(10.4)), T(X[2], y - 17, 'centre', { size: 18, w: 700, a: 'middle', halo: C.bg }));
      o += G((kr > 0 ? 1 : 0) * (1 - kt), kd > 0 ? L(X[2], y, X[2] + RR * Math.cos(sweep), y - RR * Math.sin(sweep), C.amber, 3.5) : L(X[2], y - 3, X[2] - RR * kr, y - 3, C.amber, 5)) + G(at(11.3) * (1 - at(12.9)), T(X[2] - RR / 2, y - 17, 'radius', { size: 18, w: 700, a: 'middle', c: C.amber, halo: C.bg }));
      o += G(kt, L(X[2], y, X[2], lerp(y, top, kt), C.red, 4.5)) + G(at(17.4), O(X[2], top, 8, C.red), L(66, top, X[2], top, C.red, 2, DASH), T(X[2], top - 18, `c_u = ${r} kPa`, { size: 23, w: 700, a: 'middle', c: C.red, halo: C.bg }));
      // working, written on the board step by step
      [[3.6, `σ_3 = ${a} kPa`, C.green], [6.7, `σ_1 = ${a} + ${q} = ${b} kPa`, C.red], [8.7, `Centre = ${mid} kPa`, C.ink], [11.4, `Radius = ${q} / 2 = ${r} kPa`, C.amber], [17.5, `c_u = radius = ${r} kPa`, C.red]].forEach(([t, v, c], i) => { o += G(at(t, .5), T(462, 50 + i * 31, v, { size: 18, w: 600, c })); });
      C = page;
      // instructor: walks along the board, the chalk leads and the body follows on its right
      const home = [548, 252], path = [[0, ...home], [1.5, ...home], [3.5, X[0], y], [4.9, X[0], y], [5.5, X[0], y], [6.7, X[1], y], [7.5, X[1], y], [8.5, X[2], y], [10.5, X[2], y], [11.5, X[2] - RR, y], [13, X[2] - RR, y], [15.6, X[1], y], [15.8, X[1], y], [16.6, X[2], y], [17.4, X[2], top], [17.9, X[2], top], [19, ...home]];
      let i = 0; while (i < path.length - 2 && path[i + 1][0] <= s) i++;
      const pen = t => { let j = 0; while (j < path.length - 2 && path[j + 1][0] <= t) j++; const [t0, x0, y0] = path[j], [t1, x1, y1] = path[j + 1]; if (t >= 13 && t <= 15.6) { const w = Math.PI * (1 - lin(t, 13, 15.6)); return [X[2] + RR * Math.cos(w), y - RR * Math.sin(w)]; } const k = seg(t, t0, t1); return [lerp(x0, x1, k), lerp(y0, y1, k)]; };
      const [hx, hy] = pen(s), atHome = s < 1.5 || s >= 19, body = t => Math.min(626, pen(t)[0] + 112), bx = body(s), v = Math.min(1, Math.abs(body(s + .04) - body(s - .04)) / 5), K = .64, Y = 494 - 318 * K;
      o += L(6, 496, 714, 496, page.line, 3, 'stroke-linecap="round"');
      const pose = { x: bx, y: Y, k: K, flip: -1, legs: 1, walk: Math.sin(bx / 13) * v, look: atHome ? [-.1, .1] : [1, clamp((hy - 210) / 150, -.5, 1)], talk: chat(s, 19.7), blink: wink(s), hand: atHome ? [hx, hy] : [hx + 12, hy - 4], grip: 'fist' };
      o += instructor({ ...pose, part: 'body' }) + instructor({ ...pose, part: 'arm' });
      return o + L(hx + (atHome ? 2 : 9), hy - (atHome ? 5 : 2), hx - (atHome ? 9 : 0), hy - (atHome ? 9 : 0), '#ffffff', 6, 'stroke-linecap="round"');
    } });

  // 15 ------------------------------------------------------------------- planes
  S.push({ id: '15-Reading-the-Circle', group: 'Mohr circle', title: 'What each point on the circle means', sub: 'Tilt a plane through the specimen and follow it on the circle.', dur: 15,
    controls: [{ k: 'th', type: 'range', label: 'Angle of the plane from horizontal θ', unit: '°', min: 0, max: 90, step: 1, v: 45, jump: 1 }],
    capFn: (s, p) => { const t = +p.th; return s < 2 ? 'Horizontal plane, θ = 0°: only σ_1 acts, with no shear stress.' : s < 6 ? 'Tilt the plane by θ and the point moves around the circle by 2θ.' : s < 8.5 ? 'Vertical plane, θ = 90°: only σ_3 acts, again with no shear stress.' : s < 11.5 ? 'Now turn the plane back.' : t === 45 ? 'At θ = 45° the point is at the top. Shear stress is largest there and equals c_u.' : `At θ = ${t}°: σ = ${(460 + 60 * Math.cos(t * Math.PI / 90)).toFixed(0)} kPa and τ = ${(60 * Math.sin(t * Math.PI / 90)).toFixed(0)} kPa.`; },
    take: 'Each point on the circle gives the normal and shear stress on one plane. The top is the plane with the largest shear stress.', src: 'Standard stress transformation, added to support slide 20. Example: σ_3 = 400 kPa, σ_1 = 520 kPa.'.replace(/_/g, ''),
    note: '<h3>Will I see a 45° plane in my specimen?</h3><p>Not necessarily. The visible shear plane is often steeper than 45°, because clay fails according to effective stress. For c<sub>u</sub> you only need the radius of the total stress circle.</p>',
    draw(s, p) {
      const T0 = +p.th, th = s < 2 ? 0 : s < 8.5 ? 90 * seg(s, 2, 6.4) : lerp(90, T0, seg(s, 8.7, 11.4)), a = th * Math.PI / 180, cx = 150, cy = 236, w = 60, H = 240;
      let o = plate(cx, cy - H / 2 - 16, 136, 16) + clay(cx, cy - H / 2, H, flat(w), { mem: false }) + plate(cx, cy + H / 2, 136, 16);
      o += down(cx, 44, cy - H / 2 - 20, 40, C.red, 4, 3.4) + T(cx, 44, 'σ_1', { size: 22, w: 700, a: 'middle', c: C.red }) + sides(cx, w, 150, 322, 32, C.green, 4) + T(cx, 408, 'σ_3 on the sides', { size: 18, w: 700, a: 'middle', c: C.green });
      const c = Math.cos(a), si = Math.sin(a), l = Math.min(c > 1e-3 ? w / c : 1e9, si > 1e-3 ? (H / 2) / si : 1e9);
      o += L(cx - l * c, cy + l * si, cx + l * c, cy - l * si, C.ink, 4.5) + L(cx, cy, cx + 54, cy, C.ink, 1.8, DASH);
      if (th > 3) { const rr = 36, pt = []; for (let i = 0; i <= 20; i++) { const z = a * i / 20; pt.push([cx + rr * Math.cos(z), cy - rr * Math.sin(z)]); } o += P(poly(pt), 'none', C.amber, 3); }
      o += T(cx, 442, `θ = ${Math.round(th)}°`, { size: 22, w: 700, a: 'middle', c: C.amber });
      const m = mohr(380, 540, 330, 400, 350, 250, 20 * 2, { yt: false }), M0 = 460, r = 60, sg = M0 + r * Math.cos(2 * a), ta = r * Math.sin(2 * a), px = m.sx(sg), py = m.sy(ta);
      o += m.frame + half(m, 400, 520, 1, C.blue, 4) + L(px, py, px, 400, C.mut, 2, DASH) + L(330, py, px, py, C.mut, 2, DASH) + L(m.sx(M0), 400, px, py, C.amber, 3.5);
      { const pt = [], rr = 34; for (let i = 0; i <= 30; i++) { const z = 2 * a * i / 30; pt.push([m.sx(M0) + rr * Math.cos(z), 400 - rr * Math.sin(z)]); } if (th > 2) o += P(poly(pt), 'none', C.amber, 3) + T(m.sx(M0) + 50 * Math.cos(a), 400 - 50 * Math.sin(a) + 2, '2θ', { size: 18, w: 700, a: 'middle', c: C.amber, halo: C.bg }); }
      o += O(m.sx(M0), 400, 5, C.ink) + O(px, py, 9, C.red, `stroke="${C.bg}" stroke-width="2"`);
      o += T(330, 42, 'Normal stress on the plane, σ', { size: 18, c: C.mut }) + T(706, 42, sg.toFixed(0) + ' kPa', { size: 21, w: 700, a: 'end' }) + L(330, 54, 706, 54, C.line, 1.5) + T(330, 80, 'Shear stress on the plane, τ', { size: 18, c: C.mut }) + T(706, 80, Math.abs(ta).toFixed(0) + ' kPa', { size: 21, w: 700, a: 'end', c: C.red });
      return o;
    } });

  // 16 ------------------------------------------------------------------- three circles
  S.push({ id: '16-Failure-Envelope', group: 'Mohr circle', title: 'Three tests, one strength', sub: 'Why saturated clay gives φ_u = 0.', dur: 16,
    controls: [{ k: 'd', type: 'range', label: 'Cell pressure step between tests', unit: 'kPa', min: 50, max: 200, step: 50, v: 100 }, { k: 'cu', type: 'range', label: 'Undrained strength c_u', unit: 'kPa', min: 30, max: 100, step: 5, v: 60 }],
    capFn: (s, p) => { const d = +p.d; return s < 5.5 ? `Three specimens of the same saturated clay at σ_3 = 400, ${400 + d} and ${400 + 2 * d} kPa.` : s < 9 ? 'All three fail at the same deviator stress. The envelope is horizontal: φ_u = 0.' : s < 12.5 ? 'Subtract each test’s own pore pressure and all three circles land on one spot.' : 'One effective stress circle means one strength. Higher σ_3 only raised the pore pressure.'; },
    take: 'Saturated and undrained: cell pressure moves the circle sideways but does not change its size. The envelope meets the τ axis at c_u, and φ_u = 0.', src: 'Slide 21; ASTM D2850-25 sections 5.2 and 5.4. The effective circle is a concept sketch, since pore pressure is not measured in UU. Strength is an example.',
    draw(s, p) {
      const d = +p.d, cu = +p.cu, max = (400 + 2 * d + 2 * cu) * 1.04, m = mohr(0, max, 60, 420, 630, Math.min(220, Math.max(150, cu * 630 / max + 62)), 100, { xl: 'Normal stress σ (kPa)', yt: false }), cs = [C.blue, C.amber, C.mem], ke = seg(s, 5.6, 7.4), kv = seg(s, 9.2, 11.8), sp = 40;
      let o = m.frame;
      [0, 1, 2].forEach(j => { const a = 400 + j * d, x = 150 + j * 210, kk = seg(s, .3 + j * 1.5, 1.6 + j * 1.5), sh = kv * (a - sp), k = lin(s, .5 + j * 1.5, 1.8 + j * 1.5);
        o += M(0, 24, plate(x, 28, 50, 8), clay(x, 36, 86, flat(22)), plate(x, 122, 50, 8), G(kk, sides(x, 23, 46, 112, 16 + 24 * (a - 400) / 400 + 8, cs[j], 3), down(x, 13, 24, 18, cs[j], 2), T(x, 156, `σ_3 = ${a} kPa`, { size: 18, w: 700, a: 'middle', c: cs[j] })));
        if (kv > 0) o += G(.4, half(m, a, a + 2 * cu, 1, cs[j], 2, DASH));
        o += half(m, a - sh, a + 2 * cu - sh, k, kv >= 1 ? C.green : cs[j], 4);
        if (d >= 100) o += G(seg(s, 1.6 + j * 1.5, 2.2 + j * 1.5) * (1 - seg(s, 9, 9.6)), T(m.sx(a + cu), m.sy(cu * .3), j + 1, { size: 20, w: 700, a: 'middle', c: cs[j], halo: C.bg })); });
      o += L(60, m.sy(cu), 60 + 630 * ke, m.sy(cu), C.red, 3.5) + G(ke, T(700, m.sy(cu) - 14, 'φ_u = 0', { size: 22, w: 700, a: 'end', c: C.red }), T(72, m.sy(cu) - 14, `c_u = ${cu} kPa`, { size: 22, w: 700, c: C.red }));
      return o + G(seg(s, 11.8, 12.6), T(m.sx(sp + 2 * cu) + 8, 404, 'σ′ circle', { size: 18, w: 700, c: C.green, halo: C.bg }));
    } });

  // 17 ------------------------------------------------------------------- mistakes
  S.push({ id: '17-Mohr-Circle-Mistakes', group: 'Mohr circle', title: 'Mohr circle mistakes to avoid', sub: 'Four wrong diagrams and how to fix them.', dur: 19,
    cap: [[0, 'Same test each time: σ_3 = 400 kPa and σ_{dev} = 120 kPa at failure.'], [1.6, '1. Different scales turn the circle into an ellipse. Use one scale for both axes.'], [5.6, '2. The deviator stress is not σ_1. Add the cell pressure first: 400 + 120 = 520 kPa.'], [9.6, '3. The diameter is σ_{dev}. The strength c_u is the radius, so halve it.'], [13.6, '4. The circle starts at σ_3, not at zero. It starts at zero only when there is no cell pressure.'], [17.4, 'All four corrected.']],
    take: 'Before you hand in: equal scales, circle from σ_3 to σ_1, and c_u equal to the radius.', src: 'Slides 20 and 21; ASTM D2850-25 section 5.4.',
    draw(s) {
      let o = '';
      ['Equal scales', 'σ_1 = σ_3 + σ_{dev}', 'c_u is the radius', 'Start at σ_3'].forEach((name, i) => {
        const X = 8 + (i % 2) * 360, Y = 6 + (i >> 1) * 246, t = 1.6 + i * 4, on = s >= t && s < t + 4, k = seg(s, t + 1.7, t + 2.9), done = k >= .5, col = done ? C.green : C.red, x0 = 34, y0 = 178, k0 = .52, sx = v => x0 + v * k0;
        let g = R(0, 0, 344, 236, C.card, `rx="10" stroke="${on ? col : C.line}" stroke-width="${on ? 3 : 1.5}"`) + T(16, 30, (i + 1) + '. ' + name, { size: 18, w: 700 });
        g += done ? P('M306 24l8 9 16-18', 'none', C.green, 4) : L(308, 14, 326, 32, C.red, 4) + L(326, 14, 308, 32, C.red, 4);
        g += A(x0, y0, x0, 56, C.ink, 2) + A(x0, y0, 330, y0, C.ink, 2);
        const arc = (a, b, sy = 1, c = col, w = 4) => { const p = [], r = (b - a) / 2; for (let j = 0; j <= 50; j++) { const z = Math.PI * (1 - j / 50); p.push([sx((a + b) / 2 + r * Math.cos(z)), y0 - r * k0 * sy * Math.sin(z)]); } return P(poly(p), 'none', c, w); };
        const lab = (v, t, c = C.ink) => O(sx(v), y0, 5, c) + T(sx(v), y0 + 24, t, { size: 16, w: 600, a: 'middle', c });
        if (i === 0) g += arc(400, 520, lerp(3.1, 1, k)) + lab(400, '400') + lab(520, '520') + T(110, 110, done ? 'a circle' : 'an ellipse', { size: 18, w: 700, a: 'middle', c: col });
        if (i === 1) { const b = lerp(120, 520, k); g += arc(Math.min(400, b), Math.max(400, b), 1) + lab(400, '400') + lab(b, done ? '520' : '120', col) + T(done ? 130 : 262, done ? 130 : 110, done ? 'σ_1 = 520' : 'σ_1 = 120 ?', { size: 18, w: 700, a: 'middle', c: col }); }
        if (i === 2) { g += arc(400, 520, 1, C.blue) + lab(400, '400') + lab(520, '520') + (done ? G(seg(k, .5, 1), L(sx(460), y0, sx(460), y0 - 60 * k0, C.green, 4), T(sx(460), y0 - 46, 'c_u = 60', { size: 18, w: 700, a: 'middle', c: C.green })) : L(sx(400), y0, sx(520), y0, C.red, 6) + T(sx(460), y0 - 46, 'c_u = 120 ?', { size: 18, w: 700, a: 'middle', c: C.red })); }
        if (i === 3) { const a = lerp(0, 400, k); g += arc(a, a + 120) + lab(a, done ? '400' : '0', col) + lab(a + 120, done ? '520' : '120', col) + T(done ? 130 : 230, 110, done ? 'starts at σ_3' : 'σ_3 is missing', { size: 18, w: 700, a: 'middle', c: col }); }
        o += M(X, Y, g + T(330, y0 + 46, 'σ (kPa)', { size: 15, a: 'end', c: C.mut }));
      });
      return o;
    } });

  // 18 ------------------------------------------------------------------- partly saturated
  S.push({ id: '18-Partly-Saturated', group: 'Mohr circle', title: 'If the clay is not saturated', sub: 'Air in the pores gives a curved envelope.', dur: 13,
    controls: [{ k: 'sat', type: 'select', label: 'Specimens', v: 0, opts: [[0, 'Partly saturated'], [1, 'Saturated']] }],
    capFn: (s, p) => +p.sat ? (s < 6 ? 'Saturated: every circle has the same size.' : 'The envelope is horizontal, so one value of c_u describes the clay.') : (s < 6 ? 'Partly saturated: each higher cell pressure gives a larger circle.' : s < 10 ? 'Air compresses, so the soil gets denser and stronger even with drainage closed.' : 'The envelope is curved. It flattens as the air is squeezed out and dissolves.'),
    take: 'φ_u = 0 is only valid for saturated specimens. Circles that grow with cell pressure can be a sign of air in the pores.', src: 'ASTM D2850-25 sections 5.3 and 5.4. Strengths are illustrative.',
    draw(s, p) {
      const sat = +p.sat, c = x => sat ? 130 : 230 - 190 * Math.exp(-x / 600), m = mohr(300, 1200, 60, 420, 630, 200, 100, { yt: false }), cs = [C.blue, C.amber, C.mem], ke = lin(s, 6, 9);
      let o = m.frame;
      [400, 600, 800].forEach((a, j) => { const r = c(a); o += half(m, a, a + 2 * r, lin(s, .6 + j * 1.6, 2 + j * 1.6), cs[j], 4) + G(seg(s, 1.8 + j * 1.6, 2.4 + j * 1.6), T(m.sx(a + r), m.sy(r * .3), Math.round(r), { size: 18, w: 700, a: 'middle', c: cs[j], halo: C.bg })); });
      const pts = []; for (let x = 340; x <= 1190; x += 10) { let t = sat ? 130 : 0; if (!sat) for (let a = 0; a <= 1200; a += 8) { const r = c(a), v = r * r - (x - a - r) ** 2; if (v > 0) t = Math.max(t, Math.sqrt(v)); } pts.push([m.sx(x), m.sy(t)]); }
      const N = Math.max(2, Math.round(pts.length * ke)); if (ke > 0) o += P(poly(pts.slice(0, N)), 'none', C.red, 3.5);
      o += G(seg(s, 8.6, 9.6), T(700, m.sy(sat ? 130 : 196) - 18, sat ? 'horizontal envelope' : 'curved envelope', { size: 20, w: 700, a: 'end', c: C.red }));
      o += T(60, 32, sat ? 'Pores: water only' : 'Pores as cell pressure rises', { size: 18, w: 600 });
      [0, 1, 2].forEach(i => { const x = 116 + i * 130, y = 98, q = sat ? 1 : 1 - i * .05; o += G(seg(s, 1.4 + i * 1.6, 2.2 + i * 1.6), O(x, y, 46, C.waterD, `stroke="${cs[i]}" stroke-width="4"`), ...[[-20, -22, 15], [16, -24, 14], [-26, 12, 14], [2, 2, 14], [26, 8, 14], [-4, 29, 13]].map(([a, b, r]) => O(x + a * q, y + b * q, r, C.soil, `stroke="${C.soilD}" stroke-width="1.5"`)), sat ? '' : [[-2, -14, 8], [-12, 12, 7], [14, 20, 7]].map(([a, b, r]) => O(x + a * q, y + b * q, r * [1, .68, .36][i], '#ffffff', `stroke="${LIGHT.ink}" stroke-width="1.3"`)).join('')); });
      return o + (sat ? '' : G(seg(s, 5.6, 6.4), T(446, 92, 'air bubbles', { size: 17, c: C.mut }), T(446, 114, 'get smaller', { size: 17, c: C.mut })));
    } });

  const defaults = sc => Object.fromEntries((sc.controls || []).map(c => [c.k, c.v]));
  const caption = (sc, s, p) => sc.capFn ? sc.capFn(s, p) : sc.cap.filter(c => c[0] <= s + 1e-6).pop()[1];
  return { instructor, scenes: S, LIGHT, setColors: c => { C = c; }, defaults, caption, plain, html, esc, T, R, area, peakQ, flatQ, stopAt, QF, PARTS };
})();
if (typeof module !== 'undefined') module.exports = UU;

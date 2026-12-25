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
  const S = [];

  // 1 -------------------------------------------------------------------- short vs long
  S.push({ id: '01-Short-vs-Long-Term', group: 'Before the test', title: 'Short-term vs. long-term strength', sub: 'Why a foundation on clay is checked with undrained strength.', dur: 13,
    cap: [[0, 'A footing is loaded quickly. Clay has low permeability, so water cannot leave in time.'], [3, 'Short term: pore water carries the new stress, so Δu = Δσ. Effective stress σ′ has not changed yet.'], [7, 'Long term: water drains, Δu fades, σ′ rises and the soil gets stronger.'], [11, 'The soil is weakest right after loading, so the short-term case controls.']],
    take: 'For loading on clay, design with the undrained (short-term) strength c_u. The UU test measures it.', src: 'Slides 4 and 5. Idealised: Δσ = Δu at the moment of loading.',
    draw(s) {
      const load = seg(s, .6, 2.6), dr = lin(s, 6.6, 11), u = load * Math.exp(-3.6 * dr) * (dr >= 1 ? .97 : 1), T0 = lin(s, .4, 11);
      let o = R(20, 200, 330, 220, C.soil) + G(u * .75, R(20, 200, 330, 220, C.waterD)) + R(20, 420, 330, 26, C.steelD) + T(185, 439, 'Hard stratum', { size: 16, a: 'middle', c: '#fff' });
      o += L(20, 200, 350, 200, C.soilD, 3) + R(125, 172, 120, 40, C.steel) + R(165, 120, 40, 54, C.steel) + T(185, 199, 'Footing', { size: 16, a: 'middle', c: '#fff', w: 600 });
      o += A(185, 120 - 70 * load - 4, 185, 118, C.red, 5) + G(load, T(200, 74, 'Structure load', { size: 17, w: 600, c: C.red }));
      for (let i = 0; i < 6; i++) { const f = ((s * .55 + i / 6) % 1); if (dr > 0 && dr < 1) { const x = i < 3 ? 40 + i * 32 : 266 + (i - 3) * 32; o += G(Math.sin(f * Math.PI), A(x, 300 - f * 110 + 30, x, 300 - f * 110, C.blue, 3)); } }
      o += T(185, 300, 'Clay', { size: 20, w: 700, a: 'middle' }) + T(185, 328, dr > 0 ? 'water drains slowly' : 'no time to drain', { size: 17, a: 'middle' });
      // plots
      const X = 420, W = 270, px = k => X + k * (W - 14), tl = 2.2 / 10.6;
      const uf = k => k < tl ? clamp(k / tl) : Math.exp(-3.6 * clamp((k * 10.6 + .4 - 6.6) / 4.4)), sf = k => clamp(k / tl);
      const plot = (y, h, f, c, w = 3.5, d = '') => { const p = []; for (let i = 0; i <= 90; i++) { const k = i / 90 * T0; p.push([px(k), y - f(k) * h]); } return P(poly(p), 'none', c, w, d); };
      o += axes(X, 230, W, 160, 'time', 'Change in stress') + plot(230, 125, sf, C.red, 3, DASH) + plot(230, 125, uf, C.blue) + plot(230, 125, k => sf(k) - uf(k), C.green);
      o += G(seg(s, 2.6, 3.2), T(X + 78, 96, 'Δσ', { size: 18, w: 700, c: C.red })) + G(seg(s, 3, 3.6), T(X + 78, 130, 'Δu', { size: 18, w: 700, c: C.blue })) + G(seg(s, 9, 10), T(X + W - 40, 134, 'Δσ′', { size: 18, w: 700, c: C.green }));
      o += axes(X, 440, W, 130, 'time', 'Shear strength') + plot(440, 100, k => .42 + .5 * (sf(k) - uf(k)), C.ink);
      o += G(seg(s, 3.2, 4), O(px(tl), 440 - 42, 6, C.red), T(px(tl) + 4, 424, 'c_u: short term', { size: 17, w: 700, c: C.red }));
      return o;
    } });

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
      const cur = +p.part >= 0 ? +p.part : Math.floor((s - .8) / 1.45), on = i => i === cur, h = (i, c) => on(i) ? C.red : c;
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
      const lab = [[0, 0, 226, 24], [0, 1, 338, 58], [1, 0, 415, 78], [1, 1, 365, 106], [0, 2, 302, 102], [1, 2, 433, 160], [1, 3, 414, 214], [0, 3, 330, 199], [0, 5, 330, 340], [0, 4, 332, 270], [1, 4, 396, 280], [1, 5, 401, 360], [0, 6, 330, 378], [0, 7, 246, 404], [1, 6, 474, 400], [1, 7, 434, 464]];
      lab.forEach(([side, row, x, y], i) => { const ly = 34 + row * 60, lx = side ? 548 : 172, f = on(i);
        o += L(lx + (side ? -6 : 6), ly - 6, x, y, f ? C.red : C.line, f ? 2.5 : 1.3) + O(x, y, f ? 4 : 2.5, f ? C.red : C.mut) + T(lx, ly, PARTS[i][0], { size: 18, a: side ? 'start' : 'end', w: f ? 700 : 500, c: f ? C.red : C.ink }); });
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
      const cx = 215, fall = (a, b) => (1 - seg(s, a, b)) * -170, vis = a => seg(s, a, a + .5), cur = s < 2 ? 0 : s < 4 ? 1 : s < 6 ? 2 : s < 8.8 ? 3 : s < 11.2 ? 4 : s < 13 ? 5 : s < 15 ? 6 : s < 17.6 ? 7 : 8;
      let o = R(80, 456, 270, 30, C.steel, 'rx="3"') + R(cx - 52, 376, 104, 82, C.steelD);
      o += T(cx, 477, 'Cell base', { size: 16, a: 'middle', c: '#fff', w: 600 }) + T(cx, 450, 'Pedestal', { size: 16, a: 'middle', c: '#fff', w: 600 });
      o += G(vis(.2), M(0, fall(.2, 1.5), stone(cx, 358, 104, 18)));
      o += G(vis(2.1), M(0, fall(2.1, 3.5), clay(cx, 158, 200, flat(50), { mem: false })));
      o += G(vis(4.1), M(0, fall(4.1, 5.4), R(cx - 52, 106, 104, 52, C.steelD, 'rx="3"') + R(cx - 9, 94, 18, 13, C.steelD) + T(cx, 138, 'Top cap', { size: 16, a: 'middle', c: '#fff', w: 600 })));
      if (s < 2) o += G(vis(.6), T(cx + 66, 373, 'porous stone', { size: 17, w: 600, c: C.mut }));
      const st = seg(s, 6.1, 7.9), rel = seg(s, 9, 9.8), out = seg(s, 9.9, 11);
      if (s > 6) {
        const dy = (1 - st) * -330, mw = lerp(74, 54, rel);
        o += G(vis(6), M(0, dy, L(cx - mw, 108, cx - mw, 432, C.mem, 5) + L(cx + mw, 108, cx + mw, 432, C.mem, 5)));
        o += G(vis(6) * (1 - seg(s, 10.5, 11)), M(0, dy - out * 420, R(cx - 86, 114, 9, 312, C.steel) + R(cx + 77, 114, 9, 312, C.steel) + R(cx + 86, 248, 46, 9, C.amber) + G(st * (1 - rel), ...[0, 1, 2].map(j => A(cx + 92 + j * 22, 280, cx + 110 + j * 22, 280, C.amber, 2.5)), T(cx + 90, 308, 'suction', { size: 17, w: 600, c: C.amber }))));
      }
      if (s > 11.2) {
        const inn = seg(s, 11.3, 12.8), d = seg(s, 13.3, 14.6), u = seg(s, 15.3, 16.6), away = seg(s, 16.7, 17.5), y0 = lerp(-80, 256, inn);
        const sy = lerp(lerp(y0, 368, seg(s, 13.1, 14) * (1 - seg(s, 14.5, 15.6))), 146, seg(s, 14.5, 15.6)) - away * 260;
        o += G(1 - away, R(cx - 76, sy - 26, 8, 66, C.steel) + R(cx + 68, sy - 26, 8, 66, C.steel));
        [[0, 122, u], [1, 142, u], [2, 394, d], [3, 414, d]].forEach(([i, ty, k]) => { const y = lerp(sy - 14 + i * 14, ty, seg(k, .55, 1)), x = lerp(82, 61, seg(k, .55, 1)); o += O(cx - x, y, 6, C.ring) + O(cx + x, y, 6, C.ring); });
      }
      return o + steps(420, 66, ASM, cur, 52);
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
  const DRAWS = ['Equal scales', 'Mark σ_3', 'Mark σ_1', 'Find the centre', 'Set the radius', 'Draw the circle', 'Read c_u'];
  S.push({ id: '14-Mohr-Circle', group: 'Mohr circle', title: 'Drawing the Mohr circle, step by step', sub: 'Seven steps from two stresses to c_u. Try your own values.', dur: 20, controls: [SIG(), DEV],
    capFn: (s, p) => { const a = +p.s3, q = +p.q, b = a + q; return s < 2.6 ? 'Use the same scale on both axes. One grid square is the same stress in each direction.' : s < 4.8 ? `Mark σ_3 = ${a} kPa on the σ axis.` : s < 7.4 ? `Mark σ_1 = ${a} + ${q} = ${b} kPa on the same axis.` : s < 10 ? `Centre = (σ_1 + σ_3) / 2 = (${b} + ${a}) / 2 = ${(a + b) / 2} kPa.` : s < 12.4 ? `Radius = (σ_1 − σ_3) / 2 = (${b} − ${a}) / 2 = ${q / 2} kPa.` : s < 16 ? 'Put the compass on the centre and draw the half circle from σ_3 to σ_1.' : `The top of the circle is the largest shear stress: c_u = ${q / 2} kPa.`; },
    take: 'Centre = (σ_1 + σ_3) / 2. Radius = (σ_1 − σ_3) / 2 = c_u.', src: 'Lab manual sections 8 and 9; slide 20; ASTM D2850-25 section 5.4. Default cell pressure is from the CE363 lab session; the deviator stress is an example.',
    note: '<h3>Worked example</h3><p>Cell pressure 400 kPa, deviator stress at failure 120 kPa.</p><ol><li>σ<sub>3</sub> = 400 kPa</li><li>σ<sub>1</sub> = 400 + 120 = 520 kPa</li><li>Centre = (520 + 400) / 2 = 460 kPa</li><li>Radius = (520 − 400) / 2 = 60 kPa</li><li>c<sub>u</sub> = 60 kPa</li></ol><p>Check: centre − radius = 460 − 60 = 400 kPa, which must equal σ<sub>3</sub>.</p>',
    draw(s, p) {
      const a = +p.s3, q = +p.q, b = a + q, st = nice(q * 1.6 / 5), lo = Math.max(0, Math.floor((a - .25 * q) / st) * st), hi = Math.ceil((b + .15 * q) / st) * st, m = mohr(lo, hi, 58, 410, 400, 340, st, { grid: 1 }), mid = (a + b) / 2, r = q / 2, y = 410, sx = m.sx;
      const t = [0, 2.6, 4.8, 7.4, 10, 12.4, 16], cur = t.filter(v => v <= s).length - 1, k = i => seg(s, t[i] + .2, t[i] + 1.2), kd = lin(s, 12.8, 15.4), kt = seg(s, 16.2, 17.2);
      let o = m.frame;
      o += G(k(2), L(sx(a), y, sx(lerp(a, b, k(2))), y, C.red, 6)) + half(m, a, b, kd, C.blue, 4.5);
      o += G(k(4) * (1 - kd), L(sx(mid), y - 12, sx(mid - r * k(4)), y - 12, C.amber, 4), T(sx(mid - r / 2), y - 24, 'radius', { size: 17, w: 700, a: 'middle', c: C.amber, halo: C.bg }));
      if (kd > 0 && kd < 1) { const th = Math.PI * (1 - kd), px = sx(mid) + r * m.k * Math.cos(th), py = y - r * m.k * Math.sin(th); o += L(sx(mid), y, px, py, C.amber, 3.5) + O(px, py, 7, C.amber); }
      o += G(k(1), O(sx(a), y, 8, C.green), T(sx(a) - 8, y - 16, 'σ_3', { size: 22, w: 700, a: a - lo < .1 * q ? 'start' : 'end', c: C.green, halo: C.bg }));
      o += G(k(2), O(sx(b), y, 8, C.red), T(sx(b) + 8, y - 16, 'σ_1', { size: 22, w: 700, c: C.red, halo: C.bg }));
      o += G(k(3), O(sx(mid), y, 7, C.ink), T(sx(mid), y - 14 - 22 * k(4) * (1 - kd), 'centre', { size: 17, w: 700, a: 'middle', halo: C.bg, op: 1 - kt }));
      o += G(kt, L(sx(mid), y, sx(mid), m.sy(r), C.red, 4), O(sx(mid), m.sy(r), 8, C.red), L(58, m.sy(r), sx(mid), m.sy(r), C.red, 2, DASH), T(sx(mid), m.sy(r) - 18, `c_u = ${r} kPa`, { size: 22, w: 700, a: 'middle', c: C.red, halo: C.bg }));
      return o + steps(512, 62, DRAWS, cur, 52);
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
  return { scenes: S, LIGHT, setColors: c => { C = c; }, defaults, caption, plain, html, esc, T, R, area, peakQ, flatQ, stopAt, QF, PARTS };
})();
if (typeof module !== 'undefined') module.exports = UU;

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
    ['Loading frame', 'Fixed crossbeam. The ram pushes against it while the cell moves up.'], ['Load cell', 'Measures the axial load on the ram.'], ['LVDT', 'Measures axial displacement.'], ['Loading ram', 'Piston that carries the axial load to the top cap.'],
    ['Air vent', 'Open while the cell fills with water, so air can escape.'], ['Clear cylinder', 'Holds the cell pressure and lets you see the specimen deform.'], ['Cell water', 'Applies the all-around pressure σ_3.'], ['Top cap', 'Spreads the ram load over the specimen.'],
    ['End plates', 'Impermeable discs above and below the specimen. Not porous stones in this test.'], ['Specimen', 'Cylinder of clay, height 2 to 2.5 times its diameter.'], ['Membrane', 'Thin rubber sleeve that keeps cell water out of the soil.'], ['O-rings', 'Two on the pedestal and two on the top cap seal the membrane.'],
    ['Pedestal', 'Supports the specimen on the cell base.'], ['Cell water line', 'Connects the cell to the water reservoir or the pressure controller.'], ['Drainage lines', 'Holes in the pedestal, each with its own valve on the base.'], ['Loading unit', 'Motor that lifts the whole cell at a constant speed.']];
  S.push({ id: '02-Triaxial-Cell', group: 'Before the test', title: 'The triaxial cell', sub: 'Name each part and what it does.', dur: 26,
    controls: [{ k: 'part', type: 'select', label: 'Show part', v: -1, opts: [[-1, 'Tour all parts'], ...PARTS.map((p, i) => [i, p[0]])] }],
    capFn(s, p) { const i = +p.part >= 0 ? +p.part : Math.floor((s - .8) / 1.45); return i < 0 ? 'Sixteen parts, from the loading frame down to the motor.' : i >= 16 ? 'Which of these are active in the UU test? Decide that yourself for the schematic in your report.' : PARTS[i][0] + ': ' + PARTS[i][1][0].toLowerCase() + PARTS[i][1].slice(1); },
    take: 'UU is the simplest triaxial test, so many parts of the setup are not used. Your report needs a schematic of the active ones only.', src: 'Lab manual sections 1 to 3; slides 9 to 14.',
    draw(s, p) {
      const cur = +p.part >= 0 ? +p.part : Math.floor((s - .8) / 1.45), on = i => i === cur, h = (i, c) => on(i) ? C.red : c;
      let o = R(232, 24, 8, 430, C.steel) + R(480, 24, 8, 430, C.steel) + R(224, 14, 272, 20, h(0, C.steelD), 'rx="3"');
      o += R(286, 438, 148, 50, h(15, C.steelD), 'rx="4"') + R(330, 420, 60, 20, C.steel);
      o += R(352, 34, 16, 10, C.steel) + R(342, 44, 36, 28, h(1, C.blue), 'rx="3"') + R(355, 72, 10, 118, h(3, C.steelD));
      o += R(365, 80, 36, 6, C.steel) + R(392, 58, 14, 48, h(2, C.ink), 'rx="3"') + R(396, 104, 6, 16, C.steel);
      o += R(296, 134, 128, 256, C.water) + (on(6) ? R(296, 134, 128, 256, C.waterD, 'opacity=".75"') : '') + R(355, 134, 10, 56, h(3, C.steelD));
      o += R(286, 134, 10, 256, h(5, C.waterD), 'opacity=".85"') + R(424, 134, 10, 256, h(5, C.waterD), 'opacity=".85"') + R(276, 118, 168, 17, C.steel, 'rx="2"') + R(306, 104, 9, 15, h(4, C.steelD)) + R(301, 98, 19, 7, h(4, C.steelD));
      o += R(268, 388, 184, 32, C.steel, 'rx="2"') + R(328, 342, 64, 48, h(12, C.steelD));
      o += P('M350 344V404H470', 'none', h(14, C.card), 3) + P('M370 344V396H470', 'none', h(14, C.card), 3) + P('M312 390V404H250', 'none', h(13, C.waterD), 4) + tap(258, 404, h(13, C.ink)) + tap(462, 400, h(14, C.ink));
      o += clay(360, 214, 122, flat(31), { mem: false, fill: on(9) ? C.red : C.soil });
      o += R(328, 208, 64, 6, h(8, C.ink)) + R(328, 336, 64, 6, h(8, C.ink)) + R(328, 188, 64, 20, h(7, C.steelD), 'rx="2"');
      o += L(326, 192, 326, 366, h(10, C.mem), 4) + L(394, 192, 394, 366, h(10, C.mem), 4);
      for (const y of [194, 202, 352, 360]) o += O(323, y, 4, h(11, C.ring)) + O(397, y, 4, h(11, C.ring));
      const lab = [[0, 0, 226, 24], [0, 1, 342, 58], [1, 0, 404, 66], [1, 1, 365, 98], [0, 2, 302, 102], [1, 2, 433, 160], [1, 3, 414, 214], [0, 3, 330, 197], [0, 4, 330, 211], [0, 5, 332, 280], [1, 4, 396, 280], [1, 5, 401, 356], [0, 6, 330, 366], [0, 7, 246, 404], [1, 6, 474, 400], [1, 7, 434, 464]];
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
  const ASM = ['Bottom end plate', 'Clay specimen', 'Top end plate', 'Membrane in stretcher', 'Release the membrane', 'O-ring stretcher on', 'Top cap', 'Two O-rings each end'];
  S.push({ id: '04-Specimen-Assembly', group: 'In the lab', title: 'Assembling the specimen', sub: 'End plates, membrane, top cap and four O-rings, in order.', dur: 20,
    cap: [[0, 'Place an impermeable end plate on the pedestal.'], [2, 'Measure and weigh the specimen first, then set it on the plate.'], [4, 'Add the top end plate. Grease the sides of the pedestal and top cap.'], [6, 'Suction holds the membrane against the stretcher, so it slides over without touching the clay.'], [8.8, 'Stop the suction and unfold both ends. The membrane grips the specimen.'], [11.2, 'Bring four greased O-rings around the specimen on their stretcher.'], [13, 'Set the top cap on the plate and unfold the membrane onto it.'], [15, 'Roll two O-rings onto the pedestal and two onto the top cap. Remove the stretcher upwards.'], [18, 'The clay is now sealed off from the cell water.']],
    take: 'The membrane and four O-rings keep pressurised cell water out of the clay. One leak spoils the test.', src: 'Lab manual section 4 (steps 3 and 4) and section 6 (steps 1 to 13).',
    draw(s) {
      const cx = 215, fall = (a, b) => (1 - seg(s, a, b)) * -190, vis = a => seg(s, a, a + .5), cur = s < 2 ? 0 : s < 4 ? 1 : s < 6 ? 2 : s < 8.8 ? 3 : s < 11.2 ? 4 : s < 13 ? 5 : s < 15 ? 6 : s < 18 ? 7 : 8;
      let o = R(80, 456, 270, 30, C.steel, 'rx="3"') + R(cx - 52, 376, 104, 82, C.steelD);
      o += T(80 + 135, 477, 'Cell base', { size: 16, a: 'middle', c: '#fff', w: 600 }) + T(cx, 440, 'Pedestal', { size: 16, a: 'middle', c: '#fff', w: 600 });
      o += G(vis(.2), M(0, fall(.2, 1.5), R(cx - 52, 366, 104, 10, C.ink)));
      o += G(vis(2.1), M(0, fall(2.1, 3.5), clay(cx, 166, 200, flat(50), { mem: false })));
      o += G(vis(4.1), M(0, fall(4.1, 5.4), R(cx - 52, 156, 104, 10, C.ink)));
      // membrane + stretcher
      const st = seg(s, 6.1, 7.9), rel = seg(s, 9, 9.8), out = seg(s, 9.9, 11), cap = seg(s, 13.1, 14.2), un = seg(s, 14.2, 14.8);
      if (s > 6) {
        const dy = (1 - st) * -260, mw = lerp(74, 53, rel), top = lerp(166, 106, s < 9 ? 0 : s < 13.4 ? .55 * rel : lerp(.55, 1, un)), bot = 376 + 60 * rel;
        o += G(vis(6), M(0, dy, L(cx - mw, s < 9 ? 160 : top, cx - mw, s < 9 ? 384 : bot, C.mem, 5) + L(cx + mw, s < 9 ? 160 : top, cx + mw, s < 9 ? 384 : bot, C.mem, 5)));
        const sy = dy - out * 420;
        o += G(vis(6) * (1 - seg(s, 10.5, 11)), M(0, sy, R(cx - 86, 170, 9, 204, C.steel) + R(cx + 77, 170, 9, 204, C.steel) + R(cx + 86, 258, 46, 9, C.amber) + G(st * (1 - rel), ...[0, 1, 2].map(j => A(cx + 92 + j * 22, 290, cx + 110 + j * 22, 290, C.amber, 2.5)), T(cx + 90, 318, 'suction', { size: 17, w: 600, c: C.amber }))));
      }
      if (s > 13) o += G(vis(13), M(0, (1 - cap) * -120, R(cx - 50, 104, 100, 52, C.steelD, 'rx="3"') + R(cx - 9, 92, 18, 12, C.steelD) + T(cx, 136, 'Top cap', { size: 16, a: 'middle', c: '#fff', w: 600 })));
      if (s > 13) { const top = lerp(133, 106, un); o += L(cx - 53, top, cx - 53, 240, C.mem, 5) + L(cx + 53, top, cx + 53, 240, C.mem, 5); }
      // O-rings
      if (s > 11.2) {
        const inn = seg(s, 11.3, 12.8), d = seg(s, 15.3, 16.2), u = seg(s, 16.3, 17.2), away = seg(s, 17.2, 18), y0 = lerp(-60, 262, inn);
        o += G(1 - away, M(0, -away * 260, R(cx - 74, y0 - 24, 8, 64, C.steel) + R(cx + 66, y0 - 24, 8, 64, C.steel)));
        [[0, 124, u], [1, 142, u], [2, 396, d], [3, 414, d]].forEach(([i, ty, k]) => { const y = lerp(y0 - 14 + i * 14, ty, k), x = lerp(80, 60, seg(k, .6, 1)); o += O(cx - x, y, 6, C.ring) + O(cx + x, y, 6, C.ring); });
      }
      return o + steps(420, 66, ASM, cur, 52);
    } });

  // 5 -------------------------------------------------------------------- filling
  const FIL = ['Ram close to top cap', 'Reservoir on, vent open', 'Cell full, close vent', 'Ram touches top cap', 'Zero the readings', 'Switch to controller', 'Apply cell pressure'];
  S.push({ id: '05-Filling-and-Pressure', group: 'In the lab', title: 'Filling the cell and applying pressure', sub: 'From an empty cell to the all-around pressure σ_3.', dur: 18,
    controls: [{ k: 's3', type: 'range', label: 'Cell pressure σ_3', unit: 'kPa', min: 50, max: 400, step: 10, v: 100 }],
    cap: [[0, 'Bring the ram almost into contact with the top cap.'], [2, 'Open the air vent and connect the reservoir. Air leaves as water rises.'], [7, 'When the cell is full, close the vent.'], [8.6, 'Move the ram until the load reading just changes. That is contact.'], [10.4, 'Set load and displacement to zero.'], [12, 'Disconnect the reservoir and connect the pressure controller.'], [13.6, 'Apply σ_3. It acts equally on every side of the specimen.']],
    take: 'Vent open while filling, closed before pressure. Take zero readings at first contact.', src: 'Lab manual section 6 (steps 16 to 21) and section 7 (step 1).',
    draw(s, p) {
      const f = lin(s, 2.8, 7), cur = s < 2 ? 0 : s < 7 ? 1 : s < 8.6 ? 2 : s < 10.4 ? 3 : s < 12 ? 4 : s < 13.6 ? 5 : 6, pr = seg(s, 13.8, 16), cx = 285, open = s > 2.2 && s < 7.4, res = s > 2.4 && s < 12.2, con = s > 12.8;
      const ram = lerp(-10, 0, seg(s, 8.7, 9.8)), wy = lerp(420, 92, f);
      let o = R(195, 92, 180, 328, C.card) + R(195, wy, 180, 420 - wy, C.water) + G(pr * .35, R(195, 92, 180, 328, C.waterD));
      o += R(185, 92, 10, 328, C.waterD, 'opacity=".8"') + R(375, 92, 10, 328, C.waterD, 'opacity=".8"') + R(172, 74, 226, 19, C.steel, 'rx="2"') + R(172, 420, 226, 34, C.steel, 'rx="2"');
      o += R(cx - 36, 350, 72, 70, C.steelD) + R(cx - 36, 342, 72, 8, C.ink) + clay(cx, 200, 142, flat(35)) + R(cx - 36, 192, 72, 8, C.ink) + R(cx - 36, 166, 72, 26, C.steelD, 'rx="2"');
      o += M(0, ram, R(cx - 6, 40, 12, 126, C.steelD) + R(cx - 20, 16, 40, 30, C.blue, 'rx="3"')) + T(cx + 30, 37, s < 9.6 || s > 13.6 ? 'Load cell' : s < 10.6 ? 'Load: contact' : 'Load: 0 N', { size: 17, w: 600, c: C.blue });
      o += R(212, 56, 9, 18, C.steelD) + (open ? R(207, 40, 19, 7, C.green) : R(207, 50, 19, 7, C.red)) + T(200, 56, open ? 'Vent open' : 'Vent closed', { size: 17, w: 600, a: 'end', c: open ? C.green : C.red });
      if (open && f > 0) for (let j = 0; j < 3; j++) { const k = (s + j / 3) % 1; o += G(1 - k, O(216 + Math.sin(k * 6 + j) * 5, 38 - k * 28, 4, 'none', `stroke="${C.waterD}" stroke-width="2"`)); }
      // plumbing
      o += R(28, 130, 84, 96, C.card, `stroke="${C.steelD}" stroke-width="2.5"`) + R(30, lerp(146, 194, f), 80, 224 - lerp(146, 194, f), C.water) + T(70, 118, 'Reservoir', { size: 17, a: 'middle', w: 600 });
      o += R(22, 300, 96, 64, C.steelD, 'rx="5"') + R(32, 310, 76, 30, C.card, 'rx="3"') + T(70, 332, con ? Math.round(+p.s3 * pr) + ' kPa' : 'off', { size: 17, w: 700, a: 'middle' }) + T(70, 390, 'Pressure', { size: 17, a: 'middle', w: 600 }) + T(70, 411, 'controller', { size: 17, a: 'middle', w: 600 });
      o += L(150, 437, 216, 437, C.waterD, 6) + L(216, 437, 216, 420, C.waterD, 6) + L(150, 440, 150, 266, C.waterD, 6) + P('M112 200H150V266', 'none', res ? C.waterD : C.line, 6, res ? '' : DASH) + P('M118 332H147', 'none', con ? C.waterD : C.line, 6, con ? '' : DASH);
      const len = 8 + 34 * Math.sqrt(+p.s3 / 400);
      o += G(pr, sides(cx, 36, 214, 330, len, C.red, 5) + down(cx - 22, 8, 164, len * .8, C.red, 2) + down(cx + 22, 8, 164, len * .8, C.red, 2) + T(cx, 276, 'σ_3', { size: 24, w: 700, a: 'middle', c: C.red, halo: C.soil }));
      return o + steps(440, 110, FIL, cur, 52);
    } });

  // 6 -------------------------------------------------------------------- pore pressure
  S.push({ id: '06-Pore-Pressure-Response', group: 'In the lab', title: 'Where the cell pressure goes', sub: 'Stage 1: pore water or soil skeleton?', dur: 11,
    controls: [{ k: 's3', type: 'range', label: 'Cell pressure increase Δσ_3', unit: 'kPa', min: 50, max: 400, step: 10, v: 200 }, { k: 'sat', type: 'select', label: 'Specimen', v: 1, opts: [[1, 'Saturated'], [0, 'Partly saturated']] }],
    capFn: (s, p) => +p.sat ? (s < 1.5 ? 'Saturated clay, drainage closed. Now raise the cell pressure.' : s < 6 ? 'The water cannot escape and hardly compresses, so it takes the whole increase.' : 'Δu = Δσ_3, so Δσ′ = 0. The clay skeleton feels no difference.') : (s < 1.5 ? 'Partly saturated clay: the pores hold water and air.' : s < 6 ? 'Air compresses, so the pores shrink and the skeleton takes part of the increase.' : 'Δu is smaller than Δσ_3, so σ′ rises even with drainage closed.'),
    take: 'Saturated and undrained: raising σ_3 raises only the pore pressure. Effective stress, and so strength, stays the same.', src: 'Slides 8 and 21; ASTM D2850-25 sections 5.2 and 5.3. The partly saturated case uses an example value B = 0.6. Pore pressure is not measured in this test.',
    draw(s, p) {
      const k = seg(s, 1.5, 6), sat = +p.sat, B = sat ? 1 : .6, d = +p.s3, len = 10 + 36 * k * Math.sqrt(d / 400), sh = sat ? 0 : 3 * k;
      let o = R(28, 70, 190, 336, C.water, 'rx="6"') + G(.4 * k * Math.sqrt(d / 400), R(28, 70, 190, 336, C.waterD, 'rx="6"'));
      o += plate(123, 122, 84, 14) + clay(123, 136, 200, flat(40 - sh)) + plate(123, 336, 84, 14) + sides(123, 42, 156, 316, len * .9, C.red, 4) + down(123, 26, 118, len * .8, C.red, 3) + up(123, 26, 354, len * .8, C.red, 3) + T(123, 436, 'Cell pressure', { size: 17, a: 'middle', w: 600, c: C.red });
      // magnifier
      const mx = 338, my = 236, r = 92;
      o += L(150, 220, mx - 70, my - 62, C.mut, 1.5) + L(150, 250, mx - 70, my + 62, C.mut, 1.5) + O(mx, my, r, C.waterD, `stroke="${C.ink}" stroke-width="3"`);
      const gs = [[-50, -46, 25], [4, -58, 23], [52, -36, 24], [-60, 12, 23], [-8, -4, 26], [46, 18, 26], [-34, 56, 25], [18, 62, 22]], q = 1 - (sat ? 0 : .05 * k);
      o += gs.map(([x, y, rr]) => O(mx + x * q, my + y * q, rr * 1.1, C.soil, `stroke="${C.soilD}" stroke-width="2"`)).join('');
      if (!sat) o += [[-32, -20, 10], [24, -28, 9], [-34, 27, 9], [18, 32, 10]].map(([x, y, rr]) => O(mx + x * q, my + y * q, rr * (1 - .42 * k), C.card, `stroke="${C.ink}" stroke-width="1.5"`)).join('');
      o += T(mx, 356, sat ? 'pores full of water' : 'pores: water and air', { size: 17, a: 'middle', c: C.mut });
      // bars
      const y0 = 400, H = v => v / 400 * 300;
      o += L(462, y0, 712, y0, C.ink, 2);
      [['Δσ_3', d * k, C.red, 'total'], ['Δu', d * k * B, C.blue, 'water'], ['Δσ′', d * k * (1 - B), C.green, 'skeleton']].forEach(([t, v, c, w], i) => { const x = 502 + i * 84; o += R(x - 27, y0 - H(v), 54, H(v), c) + T(x, y0 - H(v) - 10, Math.round(v), { size: 20, w: 700, a: 'middle', c }) + T(x, y0 + 28, t, { size: 20, w: 700, a: 'middle', c }) + T(x, y0 + 52, w, { size: 17, a: 'middle', c: C.mut }); });
      return o + T(462, 40, 'Change in stress (kPa)', { size: 17, c: C.mut }) + T(28, 40, 'Drainage closed', { size: 17, w: 600, c: C.red });
    } });

  // 7 -------------------------------------------------------------------- shearing
  S.push({ id: '07-Shearing-Stage', group: 'In the lab', title: 'Shearing the specimen', sub: 'Stage 2: the cell moves up and the ram stays put.', dur: 14,
    controls: [{ k: 'rate', type: 'range', label: 'Axial strain rate', unit: '% per min', min: .5, max: 2, step: .1, v: 1 }],
    capFn: (s, p) => { const r = +p.rate; return s < 2 ? 'The loading frame is fixed. The motor lifts the cell at a constant speed.' : s < 7 ? 'The ram is held by the frame, so the rising base shortens the specimen.' : s < 11.5 ? `For a 100 mm specimen, ${r.toFixed(1)} % per minute is ${r.toFixed(1)} mm per minute.` : `At this rate, 15 % strain takes ${n(Math.round(150 / r) / 10)} minutes.`; },
    take: 'You set the displacement rate and measure the load. The specimen gets shorter and wider at constant volume.', src: 'Lab manual section 7 (steps 2 to 4); slides 9 and 15. Example specimen: 50 mm diameter, 100 mm high.',
    draw(s, p) {
      const e = 15 * lin(s, 1.4, 11.5), H0 = 170, u = H0 * e / 100, cx = 165, top = 176, H = H0 - u, w = 42 / Math.sqrt(1 - e / 100);
      let o = R(26, 20, 278, 20, C.steelD, 'rx="3"') + R(32, 20, 9, 470, C.steel) + R(289, 20, 9, 470, C.steel) + T(165, 15, 'Fixed frame', { size: 16, a: 'middle', w: 600 });
      o += R(cx - 18, 40, 36, 28, C.blue, 'rx="3"');
      const by = 356 - u;                                             // underside of specimen
      o += R(80, by - 238, 170, 292, C.water) + R(72, by - 238, 8, 292, C.waterD) + R(250, by - 238, 8, 292, C.waterD) + R(60, by - 252, 210, 15, C.steel, 'rx="2"') + R(60, by + 54, 210, 24, C.steel, 'rx="2"');
      o += R(cx - 6, 68, 12, 84, C.steelD) + R(cx - 44, 150, 88, 20, C.steelD, 'rx="2"') + R(cx - 44, top - 6, 88, 6, C.ink) + clay(cx, top, H, t => w + e * .55 * Math.sin(Math.PI * t)) + R(cx - 44, by - 10, 88, 6, C.ink) + R(cx - 44, by - 4, 88, 58, C.steelD);
      o += R(cx - 22, by + 78, 44, 470 - by - 78, C.steel) + R(cx - 62, 456, 124, 34, C.steelD, 'rx="4"') + T(cx, 479, 'Motor', { size: 16, a: 'middle', c: '#fff', w: 600 });
      o += A(312, 440, 312, 392, C.red, 5) + T(326, 412, 'cell', { size: 17, w: 700, c: C.red }) + T(326, 433, 'moves up', { size: 17, w: 700, c: C.red });
      // readouts
      const Ao = Math.PI * 625, F = flatQ(e) / 1000 * area(Ao, e), t = e / +p.rate, mm = Math.floor(t), ss = Math.floor((t - mm) * 60 + 1e-6);
      [['Time', `${mm}:${String(ss).padStart(2, '0')} min`, C.ink], ['Displacement (LVDT)', e.toFixed(1) + ' mm', C.green], ['Axial strain', e.toFixed(1) + ' %', C.green], ['Load (load cell)', Math.round(F) + ' N', C.blue]].forEach(([a, b, c], i) => { o += T(424, 38 + i * 34, a, { size: 17, c: C.mut }) + T(710, 38 + i * 34, b, { size: 20, w: 700, a: 'end', c }) + L(424, 50 + i * 34, 710, 50 + i * 34, C.line, 1); });
      const X = 440, Y = 440, W = 270, Hh = 210, pts = []; for (let i = 0; i <= 60; i++) { const q = e * i / 60; pts.push([X + q / 15 * 245, Y - flatQ(q) / 1000 * area(Ao, q) / 300 * 190]); }
      o += axes(X, Y, W, Hh, 'displacement (mm)', 'Load (N)') + P(poly(pts), 'none', C.blue, 3.5) + O(...pts[60], 6, C.blue);
      for (const v of [5, 10, 15]) o += L(X + v / 15 * 245, Y, X + v / 15 * 245, Y + 5, C.ink, 2) + T(X + v / 15 * 245, Y + 21, v, { size: 15, a: 'middle', c: C.mut });
      return o;
    } });

  // 8 -------------------------------------------------------------------- area
  S.push({ id: '08-Corrected-Area', group: 'Results', title: 'Corrected area', sub: 'The specimen widens, so the load acts on a larger area.', dur: 12,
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

  // 9 -------------------------------------------------------------------- curve
  S.push({ id: '09-Stress-Strain-Curve', group: 'Results', title: 'Stress–strain curve and failure', sub: 'Find the failure point and know when to stop.', dur: 13,
    controls: [{ k: 'kind', type: 'select', label: 'Soil response', v: 'peak', opts: [['peak', 'Clear peak'], ['flat', 'No peak']] }],
    capFn: (s, p) => { const st = stopAt(p.kind); return p.kind === 'peak' ? (s < 5 ? 'Plot deviator stress against axial strain.' : s < 9 ? 'The highest deviator stress is the stress at failure.' : `Stop here: ${st.why}.`) : (s < 8.6 ? 'Plot deviator stress against axial strain. Here it keeps rising.' : 'No peak was reached, so take failure at 15 % strain and stop.'); },
    take: 'Failure is the peak deviator stress, or the value at 15 % strain, whichever comes first. Then c_u = σ_{dev} / 2 at failure.', src: 'Lab manual section 7 (step 4) and section 8; ASTM D2850-25 section 3.2.1. Curves are illustrative.',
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
      o += G(kc, L(X, sy(60), sx(15), sy(60), C.green, 2, DASH), T(sx(6) + 10, sy(60) + 26, 'c_u = 60 kPa', { size: 18, w: 700, c: C.green }));
      return o;
    } });

  // 10 ------------------------------------------------------------------- moduli
  S.push({ id: '10-Undrained-Moduli', group: 'Results', title: 'Undrained moduli E_0 and E_{50}', sub: 'Two slopes read from the same curve.', dur: 12,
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

  // 11 ------------------------------------------------------------------- failure shapes
  S.push({ id: '11-Failure-Shapes', group: 'Results', title: 'Failure shapes', sub: 'Bulging, a shear plane, or both.', dur: 11,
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

  // Mohr plot frame, equal scales
  function mohr(max, x0, y0, w, step, xl = 'Total normal stress σ (kPa)') {
    const k = w / max, sx = v => x0 + v * k, sy = v => y0 - v * k; let o = '';
    for (let v = step; v <= max * .97; v += step) o += L(sx(v), y0, sx(v), y0 + 6, C.ink, 2) + T(sx(v), y0 + 24, v, { size: 15, a: 'middle', c: C.mut });
    return { k, sx, sy, frame: h => A(x0, y0, x0, y0 - h, C.ink, 2) + A(x0, y0, x0 + w + 14, y0, C.ink, 2) + T(x0 + w + 14, y0 + 50, xl, { size: 17, a: 'end', c: C.mut }) + T(x0 - 6, y0 - h - 12, 'Shear stress τ (kPa)', { size: 17, c: C.mut }) + o };
  }
  const half = (m, a, b, k, c, w = 3.5, x = '') => { const r = (b - a) / 2 * m.k, p = [], cx = m.sx((a + b) / 2); for (let i = 0; i <= 60; i++) { const t = Math.PI * (1 - k * i / 60); p.push([cx + r * Math.cos(t), m.sy(0) - r * Math.sin(t)]); } return P(poly(p), 'none', c, w, x); };

  // 12 ------------------------------------------------------------------- one circle
  S.push({ id: '12-Mohr-Circle', group: 'Results', title: 'Mohr circle from one test', sub: 'From cell pressure and failure stress to c_u.', dur: 12,
    controls: [{ k: 's3', type: 'range', label: 'Cell pressure σ_3', unit: 'kPa', min: 0, max: 400, step: 10, v: 100 }, { k: 'q', type: 'range', label: 'Deviator stress at failure', unit: 'kPa', min: 40, max: 300, step: 10, v: 120 }],
    capFn: (s, p) => { const a = +p.s3, q = +p.q; return s < 2.4 ? (a ? 'Mark the minor principal stress: σ_3 is the cell pressure.' : 'With σ_3 = 0 there is no cell pressure: this is the unconfined compression case.') : s < 5 ? `Add the deviator stress at failure: σ_1 = ${a} + ${q} = ${a + q} kPa.` : s < 8 ? 'Draw the circle through both points. Its diameter is the deviator stress at failure.' : `The radius is the undrained shear strength: c_u = ${q} / 2 = ${q / 2} kPa.`; },
    take: 'Diameter = deviator stress at failure. Radius = c_u.', src: 'Lab manual section 8; slide 20; ASTM D2850-25 section 5.4.',
    draw(s, p) {
      const a = +p.s3, q = +p.q, b = a + q, max = Math.max(b * 1.12, q * 1.25), st = nice(max / 7), m = mohr(max, 60, 420, 620, st), k1 = seg(s, .4, 1.2), k2 = seg(s, 2.4, 4), k3 = lin(s, 5, 7), k4 = seg(s, 8, 9.2), mid = (a + b) / 2, r = q / 2;
      let o = m.frame(372);
      o += half(m, a, b, k3, C.blue, 4) + L(m.sx(a), 420, m.sx(lerp(a, b, k2)), 420, C.red, 7);
      o += G(k1, O(m.sx(a), 420, 8, C.green), T(m.sx(a) + (a < max * .06 ? 10 : 0), 398, 'σ_3', { size: 22, w: 700, a: a < max * .06 ? 'start' : 'end', c: C.green, halo: C.bg }));
      o += G(k2, O(m.sx(b), 420, 8, C.red), T(m.sx(b) + 8, 398, 'σ_1', { size: 22, w: 700, c: C.red, halo: C.bg }));
      o += G(k2 * (1 - k4), T(m.sx(mid), 400, 'σ_{dev} at failure', { size: 18, w: 700, a: 'middle', c: C.red, halo: C.bg }));
      o += G(k4, L(m.sx(mid), 420, m.sx(mid), m.sy(r), C.ink, 3), O(m.sx(mid), 420, 5, C.ink), O(m.sx(mid), m.sy(r), 6, C.ink), T(m.sx(mid), m.sy(r) - 16, `radius = c_u = ${q / 2} kPa`, { size: 20, w: 700, a: 'middle', halo: C.bg }));
      o += G(k1, T(420, 40, 'σ_3 (cell pressure)', { size: 18, c: C.mut }), T(700, 40, a + ' kPa', { size: 20, w: 700, a: 'end', c: C.green })) + G(k2, T(420, 72, 'σ_{dev} at failure', { size: 18, c: C.mut }), T(700, 72, q + ' kPa', { size: 20, w: 700, a: 'end', c: C.red }), L(420, 84, 700, 84, C.line, 1.5), T(420, 108, 'σ_1 = σ_3 + σ_{dev}', { size: 18, c: C.mut }), T(700, 108, b + ' kPa', { size: 20, w: 700, a: 'end', c: C.red }));
      return o;
    } });

  // 13 ------------------------------------------------------------------- three circles
  S.push({ id: '13-Failure-Envelope', group: 'Results', title: 'Three tests, one strength', sub: 'Why saturated clay gives φ_u = 0.', dur: 16,
    controls: [{ k: 'd', type: 'range', label: 'Cell pressure step between tests', unit: 'kPa', min: 40, max: 150, step: 10, v: 100 }, { k: 'cu', type: 'range', label: 'Undrained strength c_u', unit: 'kPa', min: 30, max: 100, step: 5, v: 60 }],
    capFn: (s, p) => { const d = +p.d; return s < 5.5 ? `Three specimens of the same saturated clay at σ_3 = ${d}, ${2 * d} and ${3 * d} kPa.` : s < 9 ? 'All three fail at the same deviator stress. The envelope is horizontal: φ_u = 0.' : s < 12.5 ? 'Subtract each test’s own pore pressure and all three circles land on one spot.' : 'One effective stress circle means one strength. Higher σ_3 only raised the pore pressure.'; },
    take: 'Saturated and undrained: cell pressure moves the circle sideways but does not change its size. Intercept = c_u, slope φ_u = 0.', src: 'Slide 21; ASTM D2850-25 sections 5.2 and 5.4. The effective circle is a concept sketch, since pore pressure is not measured in UU.',
    draw(s, p) {
      const d = +p.d, cu = +p.cu, max = (3 * d + 2 * cu) * 1.1, m = mohr(max, 60, 420, 620, nice(max / 8), 'Normal stress σ (kPa)'), cs = [C.blue, C.amber, C.mem], ke = seg(s, 5.6, 7.4), kv = seg(s, 9.2, 11.8), sp = Math.min(.45 * d, 40);
      let o = m.frame(Math.min(238, Math.max(180, cu * m.k + 60)));
      [1, 2, 3].forEach((i, j) => { const x = 150 + j * 200, kk = seg(s, .3 + j * 1.5, 1.6 + j * 1.5), al = 10 + 26 * i / 3 * d / 110; o += plate(x, 26, 46, 8) + clay(x, 34, 74, flat(20)) + plate(x, 108, 46, 8) + G(kk, sides(x, 21, 44, 98, al, cs[j], 3), down(x, 12, 22, 16, cs[j], 2), T(x, 142, `σ_3 = ${i * d} kPa`, { size: 18, w: 700, a: 'middle', c: cs[j] })); const a = i * d, sh = kv * (a - sp), k = lin(s, .5 + j * 1.5, 1.8 + j * 1.5);
        if (kv > 0) o += G(.35, half(m, a, a + 2 * cu, 1, cs[j], 2, DASH));
        o += half(m, a - sh, a + 2 * cu - sh, k, kv >= 1 ? C.green : cs[j], 4);
        o += G(seg(s, 1.6 + j * 1.5, 2.2 + j * 1.5) * (1 - seg(s, 9, 9.6)), T(m.sx(a + cu), m.sy(cu * .42), 'Test ' + i, { size: 18, w: 700, a: 'middle', c: cs[j], halo: C.bg })); });
      o += L(60, m.sy(cu), 60 + 620 * ke, m.sy(cu), C.red, 3.5) + G(ke, T(690, m.sy(cu) - 14, 'φ_u = 0', { size: 22, w: 700, a: 'end', c: C.red }), T(72, m.sy(cu) - 14, `c_u = ${cu} kPa`, { size: 22, w: 700, c: C.red }));
      o += G(seg(s, 11.8, 12.6), T(m.sx(sp + cu), m.sy(cu * .42), 'σ′ circle', { size: 18, w: 700, a: 'middle', c: C.green, halo: C.bg }));
      return o;
    } });

  // 14 ------------------------------------------------------------------- partly saturated
  S.push({ id: '14-Partly-Saturated', group: 'Results', title: 'If the clay is not saturated', sub: 'Air in the pores gives a curved envelope.', dur: 13,
    controls: [{ k: 'sat', type: 'select', label: 'Specimens', v: 0, opts: [[0, 'Partly saturated'], [1, 'Saturated']] }],
    capFn: (s, p) => +p.sat ? (s < 6 ? 'Saturated: every circle has the same size.' : 'The envelope is horizontal, so one value of c_u describes the clay.') : (s < 6 ? 'Partly saturated: each higher cell pressure gives a larger circle.' : s < 10 ? 'Air compresses, so the soil gets denser and stronger even with drainage closed.' : 'The envelope is curved. It flattens as the air is squeezed out and dissolves.'),
    take: 'φ_u = 0 is only valid for saturated specimens. Different circle sizes can be a sign of air in the pores.', src: 'ASTM D2850-25 sections 5.3 and 5.4. Strengths are illustrative.',
    draw(s, p) {
      const sat = +p.sat, c = x => sat ? 70 : 100 - 62 * Math.exp(-x / 140), m = mohr(600, 60, 420, 620, 100), cs = [C.blue, C.amber, C.mem], ke = lin(s, 6, 9);
      let o = m.frame(210);
      [50, 170, 370].forEach((a, j) => { const r = c(a); o += half(m, a, a + 2 * r, lin(s, .6 + j * 1.6, 2 + j * 1.6), cs[j], 4) + G(seg(s, 1.8 + j * 1.6, 2.4 + j * 1.6), T(m.sx(a + r), m.sy(r * .38), Math.round(r), { size: 18, w: 700, a: 'middle', c: cs[j], halo: C.bg })); });
      const pts = []; for (let x = 0; x <= 590; x += 5) { let t = sat ? 70 : 0; if (!sat) for (let a = 0; a <= 600; a += 4) { const r = c(a), v = r * r - (x - a - r) ** 2; if (v > 0) t = Math.max(t, Math.sqrt(v)); } if (x >= (sat ? 0 : 20)) pts.push([m.sx(x), m.sy(t)]); }
      const N = Math.max(2, Math.round(pts.length * ke)); if (ke > 0) o += P(poly(pts.slice(0, N)), 'none', C.red, 3.5);
      o += G(seg(s, 8.6, 9.6), T(690, m.sy(sat ? 70 : 100) - 16, sat ? 'horizontal envelope' : 'curved envelope', { size: 20, w: 700, a: 'end', c: C.red }));
      // pores inset
      const k = seg(s, 1, 9);
      o += T(60, 38, sat ? 'Pores: water only' : 'Pores as cell pressure rises', { size: 18, w: 600 });
      [0, 1, 2].forEach(i => { const x = 120 + i * 130, y = 104, q = sat ? 1 : 1 - i * .05; o += G(seg(s, 1.4 + i * 1.6, 2.2 + i * 1.6), O(x, y, 46, C.waterD, `stroke="${cs[i]}" stroke-width="4"`), ...[[-20, -22, 15], [16, -24, 14], [-26, 12, 14], [2, 2, 14], [26, 8, 14], [-4, 29, 13]].map(([a, b, r]) => O(x + a * q, y + b * q, r, C.soil, `stroke="${C.soilD}" stroke-width="1.5"`)), sat ? '' : [[-2, -14, 8], [-12, 12, 7], [14, 20, 7]].map(([a, b, r]) => O(x + a * q, y + b * q, r * [1, .68, .36][i], '#ffffff', `stroke="${LIGHT.ink}" stroke-width="1.3"`)).join('')); });
      return o + (sat ? '' : G(seg(s, 5.6, 6.4), T(450, 98, 'air bubbles', { size: 17, c: C.mut }), T(450, 120, 'get smaller', { size: 17, c: C.mut })));
    } });

  const defaults = sc => Object.fromEntries((sc.controls || []).map(c => [c.k, c.v]));
  const caption = (sc, s, p) => sc.capFn ? sc.capFn(s, p) : sc.cap.filter(c => c[0] <= s + 1e-6).pop()[1];
  return { scenes: S, LIGHT, setColors: c => { C = c; }, defaults, caption, plain, html, esc, T, R, area, peakQ, flatQ, stopAt, QF, PARTS };
})();
if (typeof module !== 'undefined') module.exports = UU;

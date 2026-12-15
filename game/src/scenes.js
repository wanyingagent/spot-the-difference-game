// Twin Postcards — scene painters.
// Every level is a hand-built SVG "postcard" painted twice, side by side.
// The left panel is painted with an empty diff set; the right panel with the
// level's diff ids switched on. Each painter reads its diffs through v()/has()
// so the two pictures are identical except for exactly the listed differences.
// Texture (stars, waves, flowers, books...) comes from small seeded RNGs, one
// per element group, so switching a diff on can never shift the texture and
// create accidental extra differences.
(function (global) {
  'use strict';

  // ---- tiny SVG builder ----------------------------------------------------
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const n = (x) => Math.round(x * 10) / 10;
  const R = (x, y, w, h, fill, rx, op) =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx || 0}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  const C = (cx, cy, r, fill, op) =>
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  const E = (cx, cy, rx, ry, fill, op) =>
    `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  const L = (x1, y1, x2, y2, stroke, w, op) =>
    `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${w || 2}" stroke-linecap="round"${op ? ` opacity="${op}"` : ''}/>`;
  const P = (pts, fill, op) =>
    `<polygon points="${pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' ')}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  const PA = (d, fill, stroke, w, op) =>
    `<path d="${d}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round"` : ''}${op ? ` opacity="${op}"` : ''}/>`;
  const T = (txt, x, y, size, fill, weight, anchor) =>
    `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" font-weight="${weight || 400}" text-anchor="${anchor || 'middle'}" font-family="Verdana, Geneva, sans-serif">${txt}</text>`;
  const G = (inner, transform, op) =>
    `<g${transform ? ` transform="${transform}"` : ''}${op ? ` opacity="${op}"` : ''}>${inner}</g>`;
  const grad = (p, id, stops, vertical) =>
    `<linearGradient id="${p}-${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">` +
    stops.map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join('') + '</linearGradient>';

  function cloud(x, y, s, fill, op) {
    return G(E(0, 0, 34, 17, fill) + E(-24, 5, 24, 13, fill) + E(25, 5, 26, 14, fill) + E(2, -11, 22, 15, fill),
      `translate(${x} ${y}) scale(${s})`, op);
  }
  function bird(x, y, s, col) {
    return PA(`M ${x - 11 * s} ${y} Q ${x - 4 * s} ${y - 7 * s} ${x} ${y} Q ${x + 4 * s} ${y - 7 * s} ${x + 11 * s} ${y}`,
      'none', col, 2.4 * s);
  }
  function cat(x, y, s, fur, belly) {
    // sitting cat, side profile facing right
    return G(
      PA('M -16 14 Q -30 10 -27 -6 Q -25 -14 -18 -13 Q -22 2 -12 8 Z', fur) + // tail
      E(0, 2, 17, 15, fur) + E(4, 7, 10, 9, belly) +                        // body
      C(13, -13, 11, fur) +                                                  // head
      P([[5, -20], [7, -31], [13, -22]], fur) + P([[15, -22], [21, -31], [23, -19]], fur) + // ears
      C(17, -14, 1.8, '#22303c') + PA('M 21 -9 Q 23 -7 25 -9', 'none', '#22303c', 1.6) +
      L(-4, 15, 14, 15, fur, 5) + L(10, 4, 12, 15, fur, 5),
      `translate(${x} ${y}) scale(${s})`);
  }
  function pine(x, y, s, dark, light, snow) {
    let out = R(x - 4 * s, y - 6 * s, 8 * s, 14 * s, '#6b4632');
    const tiers = [[46, 0], [36, -34], [25, -64]];
    for (const [w, dy] of tiers) {
      out += P([[x - w * s, y + dy * s], [x + w * s, y + dy * s], [x, y + (dy - 44) * s]], dark);
      out += P([[x - w * 0.55 * s, y + (dy - 16) * s], [x + w * 0.55 * s, y + (dy - 16) * s], [x, y + (dy - 44) * s]], light);
      if (snow) out += PA(`M ${x - w * 0.7 * s} ${y + (dy - 6) * s} Q ${x} ${y + (dy + 4) * s} ${x + w * 0.7 * s} ${y + (dy - 6) * s} L ${x + w * 0.45 * s} ${y + (dy - 18) * s} Q ${x} ${y + (dy - 9) * s} ${x - w * 0.45 * s} ${y + (dy - 18) * s} Z`, '#f4f9ff', null, 0, 0.9);
    }
    return out;
  }
  function lantern(x, y, s, body, cap) {
    return G(L(0, -16, 0, -8, '#3a2c22', 2) + R(-7, -9, 14, 5, cap, 2) +
      E(0, 4, 13, 14, body) + PA('M -13 4 Q 0 10 13 4 M -11 -5 Q 0 0 11 -5 M -11 12 Q 0 17 11 12', 'none', cap, 1.4, 0.55) +
      R(-6, 16, 12, 4, cap, 2) + L(0, 20, 0, 27, '#d9a441', 2.4),
      `translate(${x} ${y}) scale(${s})`);
  }
  function flower(x, y, s, petal, core) {
    let out = '';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      out += C(x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s, 5.4 * s, petal);
    }
    return out + C(x, y, 4.2 * s, core);
  }

  // ---- Level 1: Lantern Harbor ---------------------------------------------
  function harbor(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'sky', [[0, '#ffe3b3'], [0.55, '#ffb98a'], [1, '#ff8f7d']], true)}${grad(p, 'sea', [[0, '#3f9db8'], [1, '#1d6f8e']], true)}</defs>`;
    s += R(0, 0, 560, 330, `url(#${p}-sky)`);
    // sun + rays
    const sunCol = v('sun', '#ffd94d', '#ff7a59');
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rays += L(112 + Math.cos(a) * 52, 96 + Math.sin(a) * 52, 112 + Math.cos(a) * 66, 96 + Math.sin(a) * 66, sunCol, 5);
    }
    s += G(rays, null, 0.85) + C(112, 96, 44, sunCol) + C(112, 96, 44, 'none') +
      C(98, 88, 4, '#8a5a1d') + C(126, 88, 4, '#8a5a1d') +
      PA('M 96 106 Q 112 120 128 106', 'none', '#8a5a1d', 3.4) + E(88, 102, 7, 4.5, '#ffab91', 0.8) + E(136, 102, 7, 4.5, '#ffab91', 0.8);
    s += cloud(268, 66, 0.9, '#fff3e0', 0.95) + cloud(420, 44, 0.7, '#ffe9d6', 0.9) + cloud(60, 196, 0.65, '#ffd9c2', 0.85);
    s += bird(196, 128, 1, '#7a4a3a') + bird(232, 108, 0.8, '#7a4a3a') + bird(320, 140, 0.9, '#7a4a3a');
    if (has('bird')) s += bird(356, 112, 1.05, '#7a4a3a'); // extra bird on the right
    // distant hills + sea
    s += PA('M 0 300 Q 90 252 190 292 Q 280 326 380 292 Q 480 258 560 300 L 560 340 L 0 340 Z', '#c96f5e', null, 0, 0.55);
    s += R(0, 322, 560, 218, `url(#${p}-sea)`);
    const wr = rng(101);
    for (let i = 0; i < 42; i++) {
      const x = 14 + wr() * 530, y = 338 + wr() * 150, w = 14 + wr() * 30;
      s += PA(`M ${n(x)} ${n(y)} q ${n(w / 2)} -5 ${n(w)} 0`, 'none', '#bfe9f2', 2.4, 0.5);
    }
    s += E(112, 352, 70, 9, '#ffd94d', 0.35) + E(112, 376, 46, 7, '#ffd94d', 0.28) + E(112, 398, 28, 5, '#ffd94d', 0.22);
    // lighthouse on rocks (right)
    s += P([[408, 452], [452, 398], [512, 398], [548, 452]], '#7d6a72') + P([[428, 452], [466, 412], [520, 452]], '#97828a');
    const stripe = v('lighthouse', '#e2483d', '#1f9e94');
    s += P([[452, 404], [458, 252], [502, 252], [508, 404]], '#fdf6ec');
    s += P([[455, 356], [504, 356], [506, 388], [454, 388]], stripe);
    s += P([[457, 292], [503, 292], [504, 322], [456, 322]], stripe);
    s += R(450, 238, 60, 16, '#37424e', 3) + R(464, 206, 32, 34, v('lamp', '#ffe9a3', '#9fb4c0'), 3) +
      L(480, 206, 480, 240, '#37424e', 3) + P([[458, 206], [502, 206], [480, 178]], '#37424e') + C(480, 174, 5, '#e2483d');
    if (!has('lamp')) s += P([[464, 214], [396, 196], [396, 238], [464, 232]], '#fff3b0', 0.35);
    s += R(472, 368, 16, 36, '#5b4636', 7) + C(484, 388, 2.4, '#ffd94d');
    // boats
    const boat = (x, y, s2, hull, sail, flag) => G(
      L(0, -86, 0, 6, '#6b4632', 4) +
      P([[3, -82], [3, -8], [46, -8]], sail) + P([[-3, -74], [-3, -8], [-34, -8]], '#fdf6ec') +
      (flag ? P([[0, -88], [24, -81], [0, -74]], flag) : '') +
      P([[-52, 4], [56, 4], [40, 30], [-36, 30]], hull) + R(-52, 0, 108, 7, '#6b4632', 3) +
      C(-24, 17, 6, '#fdf6ec') + C(2, 17, 6, '#fdf6ec') + C(28, 17, 6, '#fdf6ec'),
      `translate(${x} ${y}) scale(${s2})`);
    s += boat(128, 392, 0.82, '#2e7d9b', '#ffd166', '#e2483d');
    s += boat(268, 418, 1.0, '#b5502f', v('sail', '#fdf6ec', '#7fd1c0'), has('flag') ? null : '#1f9e94');
    s += boat(382, 382, 0.62, '#5b7f4e', '#ffb3a0', '#ffd166');
    // buoy
    s += G(P([[-16, 16], [16, 16], [8, -14], [-8, -14]], v('buoy', '#e2483d', '#ffd94d')) +
      R(-12, -2, 24, 8, '#fdf6ec') + C(0, -20, 6, '#37424e') + E(0, 22, 24, 5, '#bfe9f2', 0.6),
      'translate(196 460)');
    // dock
    s += R(0, 492, 560, 48, '#8a6248');
    for (let x = 8; x < 560; x += 46) s += L(x, 494, x, 538, '#6f4c36', 3);
    s += R(0, 492, 560, 8, '#a87a58');
    for (const x of [36, 176, 316, 456]) s += R(x, 470, 14, 34, '#6f4c36', 3) + C(x + 7, 468, 9, '#8a6248');
    // crates + barrels
    s += R(330, 452, 42, 40, '#c08b57', 3) + L(330, 452, 372, 492, '#9a6c40', 3) + L(372, 452, 330, 492, '#9a6c40', 3);
    s += R(376, 462, 36, 30, '#a87a58', 3) + L(376, 462, 412, 492, '#85603f', 3);
    s += G(R(-15, -34, 30, 36, '#9a6c40', 6) + L(-15, -22, 15, -22, '#6f4c36', 3) + L(-15, -8, 15, -8, '#6f4c36', 3), 'translate(428 494)');
    // lantern string across the top
    s += PA('M -6 150 Q 180 196 380 158 Q 480 140 566 166', 'none', '#5b4636', 2.6);
    const lantCols = ['#e2483d', '#ffd166', '#1f9e94', '#ff8fab', '#e2483d', '#ffd166'];
    const lantPos = [[52, 166], [138, 180], [226, 182], [312, 172], [398, 160], [484, 158]];
    lantPos.forEach((pos, i) => {
      const col = i === 3 ? v('lantern', lantCols[i], '#7bc950') : lantCols[i];
      s += lantern(pos[0], pos[1], 0.92, col, '#7a3b2e');
    });
    if (!has('cat')) s += cat(96, 472, 1.05, '#37424e', '#fdf6ec');
    s += G(C(0, 0, 11, '#fdf6ec') + C(-4, -3, 2, '#37424e') + P([[9, -3], [19, 0], [9, 4]], '#ffb703') + L(-3, 10, -3, 17, '#e07a2f', 2.4) + L(4, 10, 4, 17, '#e07a2f', 2.4), 'translate(512 478)');
    return s;
  }

  // ---- Level 2: Market Morning ---------------------------------------------
  function market(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'sky', [[0, '#bfe8ff'], [1, '#e8f7ff']], true)}</defs>`;
    s += R(0, 0, 560, 540, `url(#${p}-sky)`);
    s += C(500, 58, 30, '#ffd94d') + cloud(96, 58, 0.85, '#ffffff', 0.95) + cloud(330, 42, 0.65, '#ffffff', 0.9);
    // background buildings
    const bld = [[0, 120, 120, '#f6c177'], [118, 92, 104, '#e8a2a2'], [220, 132, 116, '#a8c3a0'], [334, 100, 108, '#f2d492'], [440, 124, 120, '#b8a9d9']];
    for (const [x, y, w, col] of bld) {
      s += R(x, y, w, 300 - y, col) + P([[x - 6, y], [x + w + 6, y], [x + w / 2, y - 34]], '#9a5b4f');
      for (let wy = y + 26; wy < 286; wy += 52)
        for (let wx = x + 16; wx < x + w - 24; wx += 40)
          s += R(wx, wy, 24, 32, '#fff7e0', 3) + L(wx + 12, wy, wx + 12, wy + 32, '#c9b18c', 2.4);
    }
    // clock tower centre
    s += R(252, 66, 56, 120, '#f2d492') + P([[244, 66], [316, 66], [280, 30]], '#7a4a5e');
    const hourA = v('clock', -50, 40), minA = v('clock', 15, 165);
    const hand = (deg, len, w) => {
      const a = (deg - 90) * Math.PI / 180;
      return L(280, 104, 280 + Math.cos(a) * len, 104 + Math.sin(a) * len, '#37424e', w);
    };
    s += C(280, 104, 27, '#fffdf4') + C(280, 104, 27, 'none') +
      `<circle cx="280" cy="104" r="27" fill="none" stroke="#7a4a5e" stroke-width="4"/>` +
      hand(hourA, 15, 4.4) + hand(minA, 21, 3) + C(280, 104, 3.4, '#37424e');
    // bunting
    s += PA('M -4 196 Q 280 244 564 192', 'none', '#5b4636', 2.4);
    const bunt = ['#e2483d', '#ffd166', '#1f9e94', '#ff8fab', '#5b8def', '#7bc950'];
    for (let i = 0; i < 14; i++) {
      const x = 16 + i * 40, y = 202 + Math.sin(i / 13 * Math.PI) * 20 - i * 0.4;
      const col = i === 6 ? v('bunting', bunt[i % 6], '#37424e') : bunt[i % 6];
      s += P([[x, y], [x + 26, y - 2], [x + 13, y + 24]], col);
    }
    // ground
    s += R(0, 430, 560, 110, '#d9c39a');
    const gr = rng(202);
    for (let i = 0; i < 26; i++) s += E(16 + gr() * 528, 446 + gr() * 84, 16 + gr() * 14, 5, '#c8ab7e', 0.7);
    // stalls
    const stall = (x, awnA, awnB, goods) => {
      let out = R(x, 330, 8, 116, '#6f4c36') + R(x + 142, 330, 8, 116, '#6f4c36');
      for (let i = 0; i < 6; i++) out += P([[x - 8 + i * 28, 332], [x + 20 + i * 28, 332], [x + 12 + i * 28, 292], [x - 16 + i * 28, 292]], i % 2 ? awnA : awnB);
      out += R(x - 10, 328, 170, 10, '#5b4636', 4);
      out += R(x - 4, 404, 158, 44, '#a87a58', 4) + R(x - 4, 404, 158, 9, '#8a6248', 4);
      return out + goods;
    };
    const fruitPile = (cx, cy, col, leaf) => {
      let out = '';
      const rows = [[0, 0, 5], [-1, -15, 4], [-0.5, -29, 3]];
      for (const [off, dy, cnt] of rows)
        for (let i = 0; i < cnt; i++) out += C(cx + (i - (cnt - 1) / 2) * 21 + off * 6, cy + dy, 10.5, col) + C(cx + (i - (cnt - 1) / 2) * 21 - 3 + off * 6, cy + dy - 3, 3, '#ffffff', 0.45);
      return out + E(cx + 6, cy - 42, 8, 4, leaf);
    };
    // left stall: fruit
    s += stall(26, '#e2483d', '#fdf6ec',
      fruitPile(66, 398, v('fruit', '#ff8c42', '#ffd94d'), '#4e9b47') +
      fruitPile(140, 398, '#e2483d', '#4e9b47'));
    // centre stall: bread + jars
    let centre = '';
    for (let i = 0; i < 4; i++) centre += G(E(0, 0, 17, 10, '#e0a458') + PA('M -8 -6 l 5 6 M 0 -8 l 5 6 M 8 -6 l 5 6', 'none', '#b57a35', 2), `translate(${232 + i * 34} 394)`);
    const jar = (x, col) => G(R(-9, -26, 18, 27, col, 5) + R(-7, -32, 14, 7, '#7a4a2e', 2) + E(-3, -14, 3.4, 8, '#ffffff', 0.4), `translate(${x} 404)`);
    centre += jar(224, '#c94f6d') + jar(248, '#e8a13a');
    if (!has('jar')) centre += jar(272, '#7bc950');
    centre += jar(296, '#5b8def');
    s += stall(196, v('awning', '#1f9e94', '#ff8fab'), '#fdf6ec', centre);
    // right stall: flowers + sign
    let right = '';
    const fr = rng(207);
    const fcols = ['#ff8fab', '#ffd166', '#c77dbb', '#ff6b6b', '#ffffff'];
    for (let i = 0; i < 16; i++) right += flower(404 + fr() * 128, 366 + fr() * 30, 0.85, fcols[i % 5], '#ffb703');
    right += R(398, 396, 140, 10, '#6f8f5a', 4);
    s += stall(386, '#5b8def', '#fdf6ec', right);
    // hanging sign on centre stall
    s += L(280, 338, 280, 352, '#5b4636', 2.6) + R(238, 352, 84, 30, '#fff7e0', 6) +
      `<rect x="238" y="352" width="84" height="30" rx="6" fill="none" stroke="#9a6c40" stroke-width="3"/>` +
      T(v('sign', 'OPEN', 'SALE!'), 280, 374, 19, '#b5502f', 700);
    // bicycle-ish cart + crates + cat + balloons
    s += R(44, 462, 52, 36, '#c08b57', 3) + L(44, 462, 96, 498, '#9a6c40', 3) + L(96, 462, 44, 498, '#9a6c40', 3);
    s += fruitPile(70, 456, '#7bc950', '#4e9b47');
    s += G(C(-26, 18, 19, 'none') + `<circle cx="-26" cy="18" r="19" fill="none" stroke="#37424e" stroke-width="4"/>` +
      `<circle cx="34" cy="18" r="19" fill="none" stroke="#37424e" stroke-width="4"/>` +
      PA('M -26 18 L -4 -14 L 30 -14 L 34 18 M -4 -14 L 8 18 L -26 18 M 30 -14 L 38 -26', 'none', '#b5502f', 4) +
      L(-12, -20, 2, -20, '#37424e', 5) + R(24, -34, 26, 18, '#c08b57', 3), 'translate(452 486)');
    if (!has('cat')) s += cat(180, 500, 0.95, '#e08a3c', '#fff3e0');
    else s += cat(180, 500, 0.95, '#37424e', '#fdf6ec');
    // balloon bunch top-left of right stall
    s += PA('M 372 330 Q 366 292 356 268 M 372 330 Q 378 290 384 264 M 372 330 Q 372 296 370 258', 'none', '#7a6a5a', 1.8) +
      E(354, 248, 17, 21, '#e2483d') + E(386, 244, 17, 21, v('balloon', '#ffd166', '#1f9e94')) + E(370, 236, 17, 21, '#ff8fab');
    return s;
  }

  // ---- Level 3: Garden Tea --------------------------------------------------
  function garden(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'sky', [[0, '#aee3ff'], [1, '#eafbe7']], true)}${grad(p, 'grass', [[0, '#8fd07a'], [1, '#5da653']], true)}</defs>`;
    s += R(0, 0, 560, 320, `url(#${p}-sky)`) + R(0, 300, 560, 240, `url(#${p}-grass)`);
    s += C(492, 62, 32, '#ffd94d') + cloud(110, 60, 0.9, '#ffffff', 0.95) + cloud(320, 44, 0.7, '#ffffff', 0.9);
    if (has('cloud')) s += cloud(420, 118, 0.62, '#ffffff', 0.92);
    s += bird(210, 96, 0.9, '#4a6b7a') + bird(248, 78, 0.75, '#4a6b7a');
    // rolling hill + fence
    s += PA('M 0 318 Q 160 272 330 306 Q 470 332 560 306 L 560 360 L 0 360 Z', '#7cc46a');
    for (let x = 10; x < 560; x += 44) s += R(x, 292, 10, 52, '#fdf6ec', 3) + P([[x - 2, 294], [x + 12, 294], [x + 5, 282]], '#fdf6ec');
    s += R(0, 306, 560, 7, '#efe3cc') + R(0, 326, 560, 7, '#efe3cc');
    // big tree left
    s += PA('M 78 430 Q 88 340 76 268 L 104 268 Q 100 350 116 430 Z', '#7a5238') +
      PA('M 88 300 Q 52 268 34 232 M 96 286 Q 132 254 158 224', 'none', '#7a5238', 13);
    const leafR = rng(303);
    const leafCols = ['#4e9b47', '#65b45a', '#7cc46a', '#3e8a3c'];
    for (let i = 0; i < 46; i++) {
      const a = leafR() * Math.PI * 2, d = leafR() * 92;
      s += C(96 + Math.cos(a) * d, 196 + Math.sin(a) * d * 0.72, 24 + leafR() * 22, leafCols[i % 4], 0.92);
    }
    const appleR = rng(307);
    for (let i = 0; i < 12; i++) s += C(30 + appleR() * 140, 130 + appleR() * 120, 6, '#e2483d') ;
    // birdhouse hanging from tree
    s += L(168, 238, 168, 262, '#5b4636', 2.4) + R(146, 262, 44, 40, '#f2d492', 4) +
      P([[140, 264], [196, 264], [168, 238]], v('birdhouse', '#b5502f', '#1f9e94')) +
      C(168, 280, 9, '#5b4636') + L(156, 296, 180, 296, '#9a6c40', 4) +
      G(C(0, 0, 7, '#5b8def') + C(3, -2, 1.6, '#22303c') + P([[6, -1], [13, 1], [6, 4]], '#ffb703'), 'translate(168 279)');
    // sunflowers right
    const sunflower = (x, y, s2, face) => {
      let out = PA(`M ${x} 470 Q ${x + 6} ${y + 60} ${x} ${y + 16}`, 'none', '#3e8a3c', 6) +
        E(x - 16, y + 74, 17, 8, '#4e9b47') + E(x + 16, y + 96, 17, 8, '#65b45a');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        out += E(x + Math.cos(a) * 24 * s2, y + Math.sin(a) * 24 * s2, 11 * s2, 6 * s2, '#ffd94d');
      }
      out += C(x, y, 19 * s2, '#8a5a2b');
      if (face) out += C(x - 6, y - 3, 2.4, '#3a2a18') + C(x + 6, y - 3, 2.4, '#3a2a18') + PA(`M ${x - 7} ${y + 5} Q ${x} ${y + 12} ${x + 7} ${y + 5}`, 'none', '#3a2a18', 2.4);
      return out;
    };
    s += sunflower(486, 300, 1, true) + sunflower(528, 344, 0.8, has('sunflower')) + sunflower(448, 356, 0.72, false);
    // flower beds
    const bedR = rng(311);
    const bedCols = ['#ff8fab', '#ffd166', '#c77dbb', '#ffffff', '#ff6b6b'];
    for (let i = 0; i < 34; i++) {
      const x = 18 + bedR() * 524, y = 452 + bedR() * 74;
      if (x > 196 && x < 392 && y > 440) continue;
      s += flower(x, y, 0.8, bedCols[i % 5], '#ffb703');
    }
    // a patch of tulips whose colour flips
    for (let i = 0; i < 5; i++) {
      const x = 404 + i * 22;
      s += L(x, 512, x, 484, '#3e8a3c', 3.4) + PA(`M ${x - 8} 470 Q ${x - 8} 488 ${x} 488 Q ${x + 8} 488 ${x + 8} 470 L ${x + 4} 478 L ${x} 468 L ${x - 4} 478 Z`, v('tulips', '#e2483d', '#c77dbb'));
    }
    // picnic blanket + tea table
    s += P([[206, 512], [392, 512], [420, 446], [182, 446]], '#fdf6ec');
    for (let i = 0; i < 5; i++) s += P([[206 + i * 38, 512], [228 + i * 38, 512], [238 + i * 36, 446], [218 + i * 36, 446]], '#e2483d', 0.75);
    s += R(232, 402, 140, 12, '#9a6c40', 5) + R(244, 414, 10, 40, '#7a5238') + R(350, 414, 10, 40, '#7a5238') + R(232, 436, 140, 7, '#85603f', 3);
    // teapot
    const pot = v('teapot', '#1f9e94', '#e2483d');
    s += G(E(0, 0, 30, 22, pot) + PA('M -28 -4 Q -48 -14 -44 -26 L -34 -28 Q -34 -14 -24 -10 Z', pot) +
      PA('M 28 -10 Q 46 -6 40 10 Q 34 20 26 14', 'none', pot, 6) + E(0, -20, 15, 6, pot) + C(0, -27, 5.5, '#ffd94d') +
      flower(0, 2, 0.9, '#ffffff', '#ffd94d'), 'translate(288 380)');
    // cups + cake stand
    const cup = (x) => G(R(-13, -10, 26, 17, '#ffffff', 5) + PA('M 13 -5 Q 24 -2 13 5', 'none', '#c9b18c', 3.4) + E(0, -10, 13, 4, '#b57a35') + E(0, 10, 17, 4, '#e8dcc4'), `translate(${x} 396)`);
    s += cup(238);
    if (!has('cup')) s += cup(338);
    s += G(L(0, 0, 0, -16, '#9aa7b4', 4) + E(0, 2, 20, 5, '#c9d4de') + E(0, -18, 26, 6, '#e8eef4') +
      P([[-20, -20], [20, -20], [12, -38], [-12, -38]], '#ff8fab') + R(-20, -27, 40, 6, '#fff3f6') + C(0, -42, 6, '#e2483d') + L(0, -46, 4, -54, '#3e8a3c', 2.4),
      'translate(302 402)');
    // watering can
    if (!has('can')) s += G(R(-20, -26, 40, 30, '#5b8def', 6) + PA('M -20 -16 L -42 -30 L -46 -22 L -22 -4 Z', '#5b8def') + C(-45, -27, 6, '#3f6fc4') +
      PA('M 20 -22 Q 36 -14 30 2', 'none', '#3f6fc4', 5) + PA('M -12 -26 Q 0 -40 12 -26', 'none', '#3f6fc4', 4),
      'translate(150 492)');
    // butterflies
    const butterfly = (x, y, col) => G(E(-11, -6, 12, 8, col) + E(11, -6, 12, 8, col) + E(-9, 7, 9, 6.4, col, 0.8) + E(9, 7, 9, 6.4, col, 0.8) +
      E(0, 0, 3.4, 11, '#37424e') + PA('M -2 -10 Q -9 -19 -14 -20 M 2 -10 Q 9 -19 14 -20', 'none', '#37424e', 1.8), `translate(${x} ${y})`);
    s += butterfly(392, 210, v('butterfly', '#c77dbb', '#ffb703')) + butterfly(238, 150, '#5b8def') + butterfly(452, 150, '#ff8fab');
    s += cat(516, 502, 0.9, '#f2f2f2', '#ffd9e2');
    return s;
  }

  // ---- Level 4: Snowy Cabin -------------------------------------------------
  function cabin(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'sky', [[0, '#16283f'], [0.7, '#2c4a6b'], [1, '#49698c']], true)}${grad(p, 'snow', [[0, '#eef6ff'], [1, '#cfe2f4']], true)}</defs>`;
    s += R(0, 0, 560, 380, `url(#${p}-sky)`);
    const starR = rng(401);
    for (let i = 0; i < 80; i++) s += C(starR() * 560, starR() * 300, 0.9 + starR() * 1.7, '#ffffff', 0.45 + starR() * 0.55);
    // moon: crescent vs full
    if (has('moon')) s += C(478, 74, 34, '#fdf3c9') + C(466, 64, 6, '#ead9a0') + C(490, 86, 8, '#ead9a0') + C(484, 58, 4.4, '#ead9a0');
    else s += PA('M 500 42 A 36 36 0 1 0 500 108 A 28 28 0 1 1 500 42 Z', '#fdf3c9');
    s += C(478, 74, 52, '#fdf3c9', 0.14);
    // mountains
    s += P([[0, 330], [110, 196], [220, 330]], '#3d5a78') + P([[76, 238], [110, 196], [144, 238], [124, 228], [110, 242], [94, 228]], '#eef6ff');
    s += P([[150, 336], [290, 210], [420, 336]], '#33506e') + P([[252, 250], [290, 210], [328, 250], [306, 240], [290, 254], [272, 240]], '#e6f1fc');
    s += P([[360, 336], [480, 232], [560, 306], [560, 336]], '#3d5a78') + P([[448, 266], [480, 232], [512, 266], [494, 258], [480, 270], [464, 258]], '#eef6ff');
    s += R(0, 330, 560, 210, `url(#${p}-snow)`);
    s += E(120, 420, 180, 34, '#ffffff', 0.55) + E(450, 470, 190, 40, '#ffffff', 0.5);
    // pines
    s += pine(52, 420, 1.15, '#1e4d3a', '#2c6b4f', true) + pine(24, 472, 0.8, '#1e4d3a', '#2c6b4f', true) +
      pine(512, 430, 1.05, '#1e4d3a', '#2c6b4f', true) + pine(458, 404, 0.75, '#24573f', '#33755a', true);
    // decorated pine with star
    s += pine(168, 500, 0.95, '#1e4d3a', '#2c6b4f', true);
    const ornR = rng(409);
    const ornCols = ['#e2483d', '#ffd94d', '#5b8def', '#ff8fab'];
    for (let i = 0; i < 14; i++) s += C(168 + (ornR() - 0.5) * 62, 408 + ornR() * 76, 4.2, ornCols[i % 4]);
    if (!has('star')) s += P([[168, 372], [173, 386], [188, 386], [176, 395], [180, 410], [168, 401], [156, 410], [160, 395], [148, 386], [163, 386]], '#ffd94d');
    // cabin
    s += R(238, 348, 196, 128, '#8a5a3c');
    for (let y = 362; y < 476; y += 18) s += L(240, y, 432, y, '#71472e', 3);
    s += P([[218, 352], [454, 352], [402, 282], [270, 282]], '#6b4632') +
      P([[218, 352], [454, 352], [438, 330], [234, 330]], '#f4f9ff') +
      P([[270, 282], [402, 282], [388, 300], [284, 300]], '#f4f9ff', 0.9);
    // chimney + smoke
    s += R(382, 252, 30, 52, '#9a5b4f') + R(378, 246, 38, 12, '#f4f9ff', 4);
    const smoke = [[398, 228, 11], [408, 206, 15], [424, 180, 20], [446, 150, 26]];
    smoke.forEach((sm, i) => { if (!(has('smoke') && i > 1)) s += C(sm[0], sm[1], sm[2], '#e8f0f8', 0.75 - i * 0.13); });
    // door + windows
    s += R(318, 398, 42, 78, '#5b3a26', 16) + C(350, 440, 3.4, '#ffd94d') +
      G(C(0, 0, 13, 'none') + `<circle cx="0" cy="0" r="13" fill="none" stroke="#3e8a3c" stroke-width="7"/>` + C(-8, 8, 3.6, '#e2483d') + C(9, 7, 3.6, '#e2483d') + C(0, -12, 3.6, '#ffd94d'), 'translate(339 420)');
    const win = (x, lit) => R(x, 382, 46, 46, lit ? '#ffd97a' : '#33506e', 5) +
      `<rect x="${x}" y="382" width="46" height="46" rx="5" fill="none" stroke="#5b3a26" stroke-width="5"/>` +
      L(x + 23, 382, x + 23, 428, '#5b3a26', 4) + L(x, 405, x + 46, 405, '#5b3a26', 4) +
      (lit ? G(C(-8, 4, 6, '#37424e') + E(0, 16, 9, 8, '#b5502f'), `translate(${x + 23} 398)`) : '');
    s += win(258, true) + win(374, !has('window'));
    s += R(252, 428, 58, 10, '#f4f9ff', 4) + R(368, 428, 58, 10, '#f4f9ff', 4);
    // string lights under eave
    s += PA('M 232 360 Q 336 386 442 360', 'none', '#37424e', 2.2);
    for (let i = 0; i < 9; i++) {
      const x = 248 + i * 23, y = 366 + Math.sin(i / 8 * Math.PI) * 12;
      s += C(x, y, 5, ornCols[i % 4]) + C(x, y, 9.5, ornCols[i % 4], 0.25);
    }
    // snowman
    s += C(92, 500, 30, '#ffffff') + C(92, 452, 22, '#ffffff') + C(92, 418, 16, '#ffffff') +
      C(86, 414, 2.4, '#22303c') + C(98, 414, 2.4, '#22303c') +
      (has('carrot') ? '' : P([[92, 419], [116, 423], [92, 426]], '#ff8c42')) +
      PA('M 84 428 Q 92 434 100 428', 'none', '#22303c', 2) +
      R(74, 432, 36, 10, v('scarf', '#e2483d', '#1f9e94'), 5) + R(98, 440, 11, 26, v('scarf', '#e2483d', '#1f9e94'), 4) +
      C(92, 452, 3, '#22303c') + C(92, 468, 3, '#22303c') +
      PA('M 72 450 L 42 428 M 42 428 L 34 420 M 42 428 L 33 432', 'none', '#7a5238', 4) +
      PA('M 112 450 L 140 432 M 140 432 L 148 424 M 140 432 L 150 436', 'none', '#7a5238', 4) +
      R(76, 388, 32, 8, '#37424e', 3) + R(81, 366, 22, 24, '#37424e', 3) + R(81, 382, 22, 6, '#e2483d');
    // sled + lantern + footprints
    s += G(PA('M -44 14 Q 44 14 52 -4', 'none', '#b5502f', 6) + R(-40, -4, 76, 9, v('sled', '#c96f4a', '#5b8def'), 4) +
      L(-30, 4, -30, 13, '#7a5238', 4) + L(22, 4, 22, 13, '#7a5238', 4) + R(-34, -22, 30, 19, '#e2483d', 3) + R(-24, -22, 7, 19, '#ffd94d'),
      'translate(486 502)');
    s += lantern(226, 478, 0.9, '#ffd97a', '#37424e');
    const fpR = rng(419);
    for (let i = 0; i < 7; i++) s += E(250 + i * 22 + fpR() * 6, 508 + (i % 2) * 12, 7, 4.4, '#b9d2e8', 0.8);
    // owl on branch
    if (!has('owl')) s += G(E(0, 0, 14, 17, '#8a6a4a') + E(0, 5, 9, 11, '#e8dcc4') + C(-5.5, -7, 5, '#ffffff') + C(5.5, -7, 5, '#ffffff') +
      C(-5.5, -7, 2.4, '#22303c') + C(5.5, -7, 2.4, '#22303c') + P([[-3, -1], [3, -1], [0, 4]], '#ffb703') +
      P([[-12, -14], [-6, -22], [-3, -13]], '#8a6a4a') + P([[12, -14], [6, -22], [3, -13]], '#8a6a4a'), 'translate(516 356)');
    s += PA('M 486 376 Q 522 366 556 378', 'none', '#5b4636', 6);
    // falling snow
    const snowR = rng(421);
    for (let i = 0; i < 60; i++) s += C(snowR() * 560, snowR() * 520, 1.6 + snowR() * 2.4, '#ffffff', 0.75);
    return s;
  }

  // ---- Level 5: Desert Oasis ------------------------------------------------
  function oasis(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'sky', [[0, '#ffe9b8'], [0.6, '#ffd9a0'], [1, '#ffc98f']], true)}${grad(p, 'pond', [[0, '#7fd8d4'], [1, '#2e9db8']], true)}</defs>`;
    s += R(0, 0, 560, 540, `url(#${p}-sky)`);
    // sun with triangular rays
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, a2 = a + 0.13;
      rays += P([[86 + Math.cos(a) * 50, 84 + Math.sin(a) * 50], [86 + Math.cos(a2) * 50, 84 + Math.sin(a2) * 50],
        [86 + Math.cos(a + 0.065) * (has('sun') ? 62 : 78), 84 + Math.sin(a + 0.065) * (has('sun') ? 62 : 78)]], '#ffb703', 0.8);
    }
    s += rays + C(86, 84, 42, '#ffd94d') + C(72, 76, 4, '#8a5a1d') + C(100, 76, 4, '#8a5a1d') +
      PA('M 70 94 Q 86 108 102 94', 'none', '#8a5a1d', 3.4);
    s += cloud(300, 62, 0.8, '#fff6e0', 0.9) + cloud(472, 96, 0.62, '#fff6e0', 0.85);
    s += bird(196, 120, 0.95, '#9a6a3a') + bird(238, 100, 0.8, '#9a6a3a');
    // dunes
    s += PA('M 0 300 Q 140 226 300 282 Q 440 330 560 272 L 560 540 L 0 540 Z', '#f2c078');
    s += PA('M 0 368 Q 170 300 340 356 Q 470 398 560 356 L 560 540 L 0 540 Z', '#eab26a');
    s += PA('M 0 452 Q 200 398 400 444 Q 500 466 560 446 L 560 540 L 0 540 Z', '#e2a458');
    const duneR = rng(503);
    for (let i = 0; i < 22; i++) s += PA(`M ${n(duneR() * 520)} ${n(330 + duneR() * 190)} q 22 -6 44 0`, 'none', '#d1913f', 2.6, 0.55);
    // pond
    s += E(330, 478, 150, 44, `url(#${p}-pond)`) + E(330, 470, 132, 36, '#a8e6e0', 0.5);
    const ripR = rng(509);
    for (let i = 0; i < 12; i++) s += PA(`M ${n(226 + ripR() * 190)} ${n(452 + ripR() * 44)} q 14 -4 28 0`, 'none', '#e6fbfa', 2.6, 0.8);
    // lily pads + flower
    s += G(PA('M 0 0 L 20 -8 A 22 12 0 1 0 20 8 Z', '#4e9b47'), 'translate(272 486)') +
      G(PA('M 0 0 L 16 -6 A 17 10 0 1 0 16 6 Z', '#65b45a'), 'translate(392 466)');
    if (!has('lily')) s += flower(282, 478, 0.95, '#ff8fab', '#ffd94d');
    // palms
    const palm = (x, y, s2, lean, coconuts) => {
      let out = PA(`M ${x} ${y} Q ${x + lean * 26} ${y - 90 * s2} ${x + lean * 52} ${y - 168 * s2}`, 'none', '#9a6c40', 13 * s2);
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.08 + i * 0.17);
        const tx = x + lean * 52, ty = y - 168 * s2;
        out += PA(`M ${tx} ${ty} Q ${tx + Math.cos(a) * 62 * s2} ${ty - Math.sin(a) * 52 * s2 - 14} ${tx + Math.cos(a) * 96 * s2} ${ty - Math.sin(a) * 30 * s2 + 26 * s2}`,
          'none', i % 2 ? '#3e8a3c' : '#4e9b47', 7 * s2);
      }
      const tx = x + lean * 52, ty = y - 168 * s2;
      for (let i = 0; i < coconuts; i++) out += C(tx - 12 + i * 13, ty + 12 + (i % 2) * 7, 8 * s2, '#7a5238');
      return out;
    };
    s += palm(120, 470, 1.05, 1, v('coconuts', 3, 1)) + palm(492, 452, 0.9, -1, 3) + palm(66, 430, 0.7, 1, 2);
    // tent
    s += P([[196, 420], [300, 420], [248, 322]], '#fdf3e0') +
      P([[196, 420], [248, 322], [224, 420]], v('tent', '#c94f6d', '#1f9e94')) +
      P([[300, 420], [248, 322], [274, 420]], v('tent', '#c94f6d', '#1f9e94'), 0.75) +
      P([[230, 420], [266, 420], [248, 362]], '#5b4636') +
      L(248, 322, 248, 296, '#7a5238', 4) +
      (has('flag') ? '' : P([[248, 296], [282, 305], [248, 315]], '#e2483d')) +
      L(196, 420, 172, 442, '#9a6c40', 3) + L(300, 420, 326, 442, '#9a6c40', 3);
    // rug + pots + lantern by tent
    s += P([[206, 446], [292, 446], [306, 428], [194, 428]], '#b5502f') +
      P([[220, 444], [280, 444], [288, 432], [214, 432]], '#e8a13a') + P([[238, 442], [262, 442], [266, 434], [234, 434]], '#1f9e94');
    const pot = (x, y, s2, col) => G(PA('M -8 -30 L 8 -30 L 13 -12 Q 18 8 8 16 L -8 16 Q -18 8 -13 -12 Z', col) +
      R(-10, -35, 20, 7, '#7a4a2e', 2) + PA('M -14 -2 Q 0 5 14 -2', 'none', '#fdf3e0', 3), `translate(${x} ${y}) scale(${s2})`);
    s += pot(322, 436, 1, '#c96f4a');
    if (!has('pot')) s += pot(356, 442, 0.8, '#1f9e94');
    s += lantern(186, 404, 0.85, '#ffd97a', '#7a3b2e');
    // camel resting right of pond
    s += G(
      PA('M -58 26 Q -64 -6 -30 -14 L 34 -16 Q 62 -12 58 22 Q 56 34 40 34 L -40 34 Q -56 34 -58 26 Z', '#d9a05f') +
      E(-18, -22, 24, 17, '#d9a05f') + E(24, -22, 22, 16, '#d9a05f') +
      R(-34, -34, 62, 26, v('blanket', '#c94f6d', '#5b8def'), 7) +
      PA('M -26 -34 l 10 26 M -6 -34 l 10 26 M 14 -34 l 10 26', 'none', '#ffd94d', 3.4) +
      PA('M 52 -12 Q 78 -30 82 -58', 'none', '#d9a05f', 17) +
      E(90, -64, 19, 12, '#d9a05f') + E(104, -58, 10, 7.5, '#e8bc7e') +
      C(88, -68, 2.8, '#3a2a18') + P([[76, -76], [80, -88], [87, -75]], '#c98f4a') +
      PA('M 98 -52 Q 104 -48 110 -52', 'none', '#8a5a2b', 2.2) +
      PA('M -58 18 Q -76 30 -72 44', 'none', '#c98f4a', 6) + C(-72, 46, 5, '#8a5a2b') +
      E(-34, 38, 24, 9, '#c98f4a') + E(34, 38, 24, 9, '#c98f4a'),
      'translate(438 396)');
    // cactus with flower
    s += G(R(-13, -86, 26, 88, '#3e8a3c', 13) + PA('M -13 -52 Q -38 -52 -36 -78', 'none', '#3e8a3c', 17) +
      PA('M 13 -64 Q 38 -64 36 -92', 'none', '#4e9b47', 17) +
      flower(0, -94, 1.05, v('cactus', '#ff8fab', '#ffd94d'), '#ffffff') +
      L(-5, -70, -5, -14, '#2f6e2e', 3) + L(6, -70, 6, -14, '#2f6e2e', 3),
      'translate(60 520)');
    // rocks + grass tufts
    s += E(150, 516, 30, 13, '#c9a06a') + E(516, 510, 36, 15, '#c9a06a') + E(492, 522, 22, 10, '#b98f56');
    const tuftR = rng(521);
    for (let i = 0; i < 16; i++) {
      const x = 30 + tuftR() * 500, y = 440 + tuftR() * 88;
      s += PA(`M ${n(x)} ${n(y)} q -4 -14 -9 -18 M ${n(x)} ${n(y)} q 0 -16 3 -22 M ${n(x)} ${n(y)} q 5 -13 11 -16`, 'none', '#7a9b4a', 2.8);
    }
    return s;
  }

  // ---- Level 6: The Night Library -------------------------------------------
  function library(p, diff) {
    const has = (id) => diff.has(id);
    const v = (id, a, b) => (has(id) ? b : a);
    let s = `<defs>${grad(p, 'wall', [[0, '#4a3a52'], [1, '#382c40']], true)}${grad(p, 'floor', [[0, '#8a6248'], [1, '#6f4c36']], true)}</defs>`;
    s += R(0, 0, 560, 420, `url(#${p}-wall)`) + R(0, 420, 560, 120, `url(#${p}-floor)`);
    for (let x = 20; x < 560; x += 64) s += L(x, 424, x - 26, 538, '#5f4030', 3);
    // round window with moon + stars
    s += C(452, 118, 74, '#1d2c47') + `<circle cx="452" cy="118" r="74" fill="none" stroke="#9a6c40" stroke-width="10"/>` +
      L(452, 44, 452, 192, '#9a6c40', 6) + L(378, 118, 526, 118, '#9a6c40', 6);
    const winR = rng(601);
    for (let i = 0; i < 26; i++) {
      const a = winR() * Math.PI * 2, d = winR() * 62;
      s += C(452 + Math.cos(a) * d, 118 + Math.sin(a) * d, 1.6, '#ffffff', 0.85);
    }
    s += PA('M 486 76 A 26 26 0 1 0 486 124 A 20 20 0 1 1 486 76 Z', '#fdf3c9');
    if (!has('star')) s += P([[416, 78], [420, 90], [432, 90], [422, 98], [426, 110], [416, 102], [406, 110], [410, 98], [400, 90], [412, 90]], '#ffd94d');
    // bookshelves left + centre
    const shelf = (x, y, w, rows, seed, flipRow) => {
      let out = R(x, y, w, rows * 74 + 14, '#6f4c36', 5);
      const br = rng(seed);
      const cols = ['#c94f6d', '#1f9e94', '#e8a13a', '#5b8def', '#7bc950', '#c77dbb', '#e2483d', '#3f7d8c'];
      for (let r2 = 0; r2 < rows; r2++) {
        const shelfY = y + 12 + r2 * 74;
        let bx = x + 10;
        while (bx < x + w - 26) {
          const bw = 13 + br() * 9, bh = 44 + br() * 14;
          let col = cols[Math.floor(br() * cols.length)];
          if (flipRow === r2 && bx > x + w * 0.42 && bx < x + w * 0.72) col = v('books', '#c94f6d', '#ffd94d');
          const lean = br() > 0.9 ? ` transform="rotate(-9 ${n(bx)} ${n(shelfY + 58)})"` : '';
          out += `<g${lean}>${R(bx, shelfY + 58 - bh, bw, bh, col, 2)}${R(bx + 2.5, shelfY + 64 - bh, bw - 5, 4, '#fdf3e0', 1.6)}</g>`;
          bx += bw + 2.4;
          if (br() > 0.93) bx += 16;
        }
        out += R(x + 4, shelfY + 58, w - 8, 8, '#85603f', 3);
      }
      return out;
    };
    s += shelf(22, 44, 168, 4, 607, -1) + shelf(204, 44, 150, 3, 613, 1);
    // ladder against centre shelf
    s += G(L(-16, 0, -26, 252, '#9a6c40', 7) + L(20, 0, 10, 252, '#9a6c40', 7) +
      [0, 1, 2, 3, 4, 5, 6].map((i) => L(-17 - i * 1.4, 26 + i * 34, 19 - i * 1.4, 26 + i * 34, '#c08b57', 6)).join('') +
      (has('rung') ? '' : L(-21, 196, 15, 196, '#e2483d', 7)),
      'translate(196 128)');
    // clock on wall
    const hourA = v('clock', 305, 125), minA = v('clock', 60, 300);
    const hand = (deg, len, w) => {
      const a = (deg - 90) * Math.PI / 180;
      return L(386, 268, 386 + Math.cos(a) * len, 268 + Math.sin(a) * len, '#37424e', w);
    };
    s += C(386, 268, 36, '#fdf6ec') + `<circle cx="386" cy="268" r="36" fill="none" stroke="#9a6c40" stroke-width="6"/>` +
      [0, 90, 180, 270].map((d) => { const a = d * Math.PI / 180; return C(386 + Math.cos(a) * 28, 268 + Math.sin(a) * 28, 2.8, '#9a6c40'); }).join('') +
      hand(hourA, 19, 5) + hand(minA, 27, 3.6) + C(386, 268, 4, '#b5502f');
    // globe
    s += G(PA('M -26 62 Q 0 74 26 62 L 20 48 L -20 48 Z', '#7a5238') + L(0, 48, 0, 34, '#7a5238', 6) +
      `<circle cx="0" cy="0" r="42" fill="none" stroke="#c9a441" stroke-width="4" transform="rotate(-18)"/>` +
      C(0, 0, 38, '#3f8fb8') +
      PA('M -30 -18 Q -12 -30 2 -20 Q 10 -8 -4 -2 Q -22 2 -30 -18 Z', v('globe', '#7bc950', '#e8a13a')) +
      PA('M 12 8 Q 30 2 32 18 Q 24 32 10 26 Q 2 16 12 8 Z', '#7bc950') +
      PA('M -24 16 Q -12 12 -8 24 Q -16 34 -26 28 Z', '#65b45a') +
      E(-14, -18, 12, 6, '#ffffff', 0.35),
      'translate(96 408)');
    // armchair + side table + lamp
    s += G(R(-52, -78, 104, 96, '#7a4a5e', 26) + R(-40, -64, 80, 66, '#8f5a6e', 20) +
      R(-66, -30, 30, 58, '#7a4a5e', 14) + R(36, -30, 30, 58, '#7a4a5e', 14) +
      R(-44, 8, 88, 30, '#a06a80', 12) + R(-58, 36, 12, 22, '#5b4636') + R(46, 36, 12, 22, '#5b4636') +
      R(-26, -34, 40, 40, '#e8a13a', 9) + flower(-6, -14, 0.9, '#fff3e0', '#b5502f'),
      'translate(300 448)');
    s += G(R(-34, 0, 68, 9, '#6f4c36', 4) + L(-24, 9, -30, 52, '#5b4636', 6) + L(24, 9, 30, 52, '#5b4636', 6) +
      R(-26, -16, 34, 15, '#1f9e94', 3) + R(-22, -29, 30, 13, '#c94f6d', 3),
      'translate(410 452)');
    // floor lamp
    s += G(E(0, 96, 26, 7, '#37424e') + L(0, 96, 0, -34, '#37424e', 6) +
      P([[-30, -34], [30, -34], [19, -78], [-19, -78]], v('lamp', '#ffd97a', '#ff8fab')) +
      C(0, -52, 44, v('lamp', '#ffd97a', '#ff8fab'), 0.22),
      'translate(486 408)');
    // rug
    s += E(292, 508, 172, 30, '#7a4a5e') + E(292, 508, 140, 22, '#c94f6d') + E(292, 508, 104, 15, '#e8a13a');
    // plant
    s += G(PA('M -20 0 L 20 0 L 14 40 L -14 40 Z', v('plant', '#c96f4a', '#1f9e94')) + R(-22, -8, 44, 11, v('plant', '#b5502f', '#17857c'), 4) +
      PA('M 0 -8 Q -30 -34 -42 -30 Q -34 -8 -8 -4 M 0 -8 Q -12 -44 2 -56 Q 14 -36 4 -6 M 0 -8 Q 26 -38 42 -32 Q 36 -8 8 -4', '#4e9b47'),
      'translate(520 462)');
    // sleeping cat on rug
    if (!has('cat')) s += G(E(0, 0, 34, 15, '#e08a3c') + C(28, -6, 13, '#e08a3c') +
      P([[19, -15], [21, -26], [27, -16]], '#e08a3c') + P([[30, -17], [36, -26], [38, -14]], '#e08a3c') +
      PA('M 22 -6 Q 26 -3 30 -6', 'none', '#7a4a1d', 2) + PA('M -32 2 Q -50 0 -48 -14', 'none', '#e08a3c', 7) +
      PA('M -18 -10 l 4 12 M -4 -13 l 4 13 M 10 -12 l 4 12', 'none', '#c96f2f', 4) +
      T('z', 52, -26, 17, '#cdbfd8', 700) + T('z', 64, -42, 22, '#cdbfd8', 700),
      'translate(196 500)');
    // teacup steam on side table book
    s += PA('M 446 420 q 5 -9 0 -17 M 458 420 q 5 -9 0 -17', 'none', '#e8dcc4', 2.6, 0.8);
    return s;
  }

  const LEVELS = [
    {
      id: 'harbor', title: 'Lantern Harbor', paint: harbor,
      diffs: [
        { id: 'sun', x: 112, y: 96, r: 52, label: 'The sun changed colour' },
        { id: 'bird', x: 356, y: 112, r: 34, label: 'An extra bird appeared' },
        { id: 'lantern', x: 312, y: 172, r: 34, label: 'A lantern turned green' },
        { id: 'lighthouse', x: 480, y: 322, r: 46, label: 'The lighthouse stripes changed colour' },
        { id: 'lamp', x: 480, y: 222, r: 36, label: 'The lighthouse lamp went out' },
        { id: 'sail', x: 292, y: 382, r: 48, label: 'A sail turned mint green' },
        { id: 'flag', x: 280, y: 336, r: 34, label: 'The boat lost its flag' },
        { id: 'buoy', x: 196, y: 458, r: 36, label: 'The buoy turned yellow' },
        { id: 'cat', x: 96, y: 468, r: 40, label: 'The dock cat vanished' },
      ],
    },
    {
      id: 'market', title: 'Market Morning', paint: market,
      diffs: [
        { id: 'clock', x: 280, y: 104, r: 40, label: 'The clock shows a different time' },
        { id: 'bunting', x: 269, y: 228, r: 34, label: 'A bunting flag turned dark' },
        { id: 'fruit', x: 66, y: 376, r: 46, label: 'Oranges became lemons' },
        { id: 'awning', x: 271, y: 312, r: 52, label: 'The middle awning turned pink' },
        { id: 'sign', x: 280, y: 367, r: 42, label: 'The sign now says SALE!' },
        { id: 'jar', x: 272, y: 388, r: 32, label: 'A jam jar is missing' },
        { id: 'balloon', x: 386, y: 244, r: 36, label: 'A balloon changed colour' },
        { id: 'cat', x: 180, y: 496, r: 40, label: 'The market cat changed colour' },
      ],
    },
    {
      id: 'garden', title: 'Garden Tea', paint: garden,
      diffs: [
        { id: 'cloud', x: 420, y: 118, r: 44, label: 'An extra cloud drifted in' },
        { id: 'birdhouse', x: 168, y: 262, r: 40, label: 'The birdhouse roof changed colour' },
        { id: 'butterfly', x: 392, y: 210, r: 36, label: 'A butterfly turned gold' },
        { id: 'sunflower', x: 528, y: 344, r: 42, label: 'A sunflower grew a face' },
        { id: 'teapot', x: 288, y: 378, r: 48, label: 'The teapot turned red' },
        { id: 'cup', x: 338, y: 394, r: 34, label: 'A teacup is missing' },
        { id: 'can', x: 150, y: 486, r: 42, label: 'The watering can vanished' },
        { id: 'tulips', x: 448, y: 482, r: 46, label: 'The tulips turned purple' },
      ],
    },
    {
      id: 'cabin', title: 'Snowy Cabin', paint: cabin,
      diffs: [
        { id: 'moon', x: 478, y: 74, r: 46, label: 'The crescent moon became full' },
        { id: 'smoke', x: 434, y: 166, r: 44, label: 'Chimney smoke rings are missing' },
        { id: 'star', x: 168, y: 390, r: 34, label: 'The tree-top star is gone' },
        { id: 'window', x: 397, y: 405, r: 42, label: 'A cabin window went dark' },
        { id: 'owl', x: 516, y: 354, r: 38, label: 'The owl flew away' },
        { id: 'carrot', x: 104, y: 422, r: 32, label: 'The snowman lost his carrot nose' },
        { id: 'scarf', x: 92, y: 446, r: 38, label: "The snowman's scarf changed colour" },
        { id: 'sled', x: 486, y: 496, r: 46, label: 'The sled turned blue' },
      ],
    },
    {
      id: 'oasis', title: 'Desert Oasis', paint: oasis,
      diffs: [
        { id: 'sun', x: 86, y: 84, r: 62, label: "The sun's rays got shorter" },
        { id: 'coconuts', x: 174, y: 306, r: 42, label: 'Coconuts are missing from the palm' },
        { id: 'tent', x: 248, y: 372, r: 54, label: 'The tent stripes changed colour' },
        { id: 'flag', x: 264, y: 304, r: 34, label: 'The tent flag is gone' },
        { id: 'blanket', x: 441, y: 374, r: 48, label: "The camel's blanket turned blue" },
        { id: 'pot', x: 356, y: 434, r: 36, label: 'A clay pot is missing' },
        { id: 'lily', x: 282, y: 480, r: 36, label: 'The pond flower vanished' },
        { id: 'cactus', x: 60, y: 426, r: 38, label: 'The cactus flower turned yellow' },
      ],
    },
    {
      id: 'library', title: 'The Night Library', paint: library,
      diffs: [
        { id: 'star', x: 416, y: 92, r: 36, label: 'A star in the window is missing' },
        { id: 'books', x: 288, y: 152, r: 48, label: 'A row of books turned gold' },
        { id: 'rung', x: 193, y: 324, r: 38, label: 'The red ladder rung is gone' },
        { id: 'clock', x: 386, y: 268, r: 44, label: 'The wall clock shows a different time' },
        { id: 'globe', x: 96, y: 408, r: 52, label: 'A continent on the globe changed colour' },
        { id: 'lamp', x: 486, y: 356, r: 48, label: 'The lampshade turned pink' },
        { id: 'plant', x: 520, y: 478, r: 42, label: 'The plant pot changed colour' },
        { id: 'cat', x: 196, y: 496, r: 48, label: 'The sleeping cat vanished' },
      ],
    },
  ];

  global.TwinScenes = { rng, R, C, E, L, P, PA, T, G, grad, cloud, bird, cat, pine, lantern, flower, LEVELS };
})(typeof window !== 'undefined' ? window : globalThis);

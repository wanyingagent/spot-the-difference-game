// Twin Postcards — a spot-the-difference game.
// Two near-identical postcards sit side by side; click (or keyboard-aim and
// press Enter) on either picture where they differ. Found differences get a
// ring on BOTH panels, the counter shows how many remain, and each level
// ends with stars for speed, accuracy and hints saved.
// The whole screen is one SVG built by buildSVG(state), a pure function, so
// the same code that plays in the browser also renders the screenshots.
(function (global) {
  'use strict';
  const S = global.TwinScenes;
  const { R, C, E, L, P, PA, T, G } = S;
  const W = 1280, H = 800;
  const PANEL = { w: 560, h: 540, y: 128, leftX: 36, rightX: 684 };
  const HINTS_PER_LEVEL = 3;

  function newState(levelIdx) {
    return {
      levelIdx: levelIdx || 0,
      found: [],            // diff ids found, in order
      mistakes: 0,
      hintsLeft: HINTS_PER_LEVEL,
      hintsUsed: 0,
      hintId: null,         // diff currently ringed by a hint
      score: 0,
      elapsed: 0,           // seconds, ticked by the browser shell
      message: 'Click a difference on either postcard!',
      lastLabel: '',
      wrong: [],            // {panel, x, y} recent wrong clicks (scene coords)
      cross: { panel: 0, x: 280, y: 270, show: false },
      win: false,
      muted: false,
      stars: {},            // levelIdx -> 1..3, best so far
      totalScore: 0,
    };
  }

  const level = (st) => S.LEVELS[st.levelIdx];
  const remaining = (st) => level(st).diffs.length - st.found.length;
  const fmtTime = (sec) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');

  function starsFor(st) {
    let stars = 3;
    if (st.mistakes >= 3 || st.hintsUsed >= 2) stars = 2;
    if (st.mistakes >= 6 || st.hintsUsed >= 3) stars = 1;
    return stars;
  }

  // ---- game rules (pure; the shell feeds it clicks and keys) ----------------
  function guess(st, panel, x, y) {
    if (st.win) return st;
    let best = null, bestScore = 1;
    for (const d of level(st).diffs) {
      if (st.found.includes(d.id)) continue;
      const dist = Math.hypot(x - d.x, y - d.y) / d.r;
      if (dist <= 1 && dist < bestScore) { best = d; bestScore = dist; }
    }
    if (best) {
      st.found.push(best.id);
      st.score += 100;
      st.lastLabel = best.label;
      if (st.hintId === best.id) st.hintId = null;
      st.message = remaining(st) === 0 ? 'Postcard complete!' : 'Found it! ' + remaining(st) + ' to go.';
      if (remaining(st) === 0) {
        st.win = true;
        const bonus = Math.max(0, 300 - st.elapsed * 2) + st.hintsLeft * 50;
        st.score += bonus;
        st.bonus = bonus;
        const earned = starsFor(st);
        st.stars[st.levelIdx] = Math.max(st.stars[st.levelIdx] || 0, earned);
        st.totalScore += st.score;
      }
    } else {
      st.mistakes += 1;
      st.score = Math.max(0, st.score - 25);
      st.wrong.push({ panel, x, y });
      if (st.wrong.length > 3) st.wrong.shift();
      st.message = 'Not there — keep looking! (-25)';
      st.lastLabel = '';
    }
    return st;
  }

  function useHint(st) {
    if (st.win || st.hintsLeft <= 0) {
      if (!st.win) st.message = 'No hints left on this postcard.';
      return st;
    }
    const open = level(st).diffs.filter((d) => !st.found.includes(d.id));
    if (!open.length) return st;
    const pick = open[Math.floor(Math.random() * open.length)];
    st.hintId = pick.id;
    st.hintsLeft -= 1;
    st.hintsUsed += 1;
    st.score = Math.max(0, st.score - 50);
    st.message = 'Hint: look inside the dashed ring. (-50)';
    return st;
  }

  function startLevel(st, idx) {
    const keep = { stars: st.stars, totalScore: st.totalScore, muted: st.muted };
    Object.assign(st, newState(idx), keep);
    st.message = level(st).title + ' — find ' + level(st).diffs.length + ' differences!';
    return st;
  }

  // ---- drawing ---------------------------------------------------------------
  function panelSVG(st, side) {
    const lv = level(st);
    const x0 = side === 0 ? PANEL.leftX : PANEL.rightX;
    const prefix = side === 0 ? 'L' : 'R';
    const diffSet = side === 0 ? new Set() : new Set(lv.diffs.map((d) => d.id));
    let s = `<clipPath id="clip-${prefix}"><rect x="${x0}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="18"/></clipPath>`;
    s += `<g clip-path="url(#clip-${prefix})"><g transform="translate(${x0} ${PANEL.y})">`;
    s += lv.paint(prefix, diffSet);
    // found rings on both panels
    for (const d of lv.diffs) {
      if (!st.found.includes(d.id)) continue;
      s += `<circle cx="${d.x}" cy="${d.y}" r="${Math.max(26, d.r - 4)}" fill="none" stroke="#22c55e" stroke-width="5"/>` +
        `<circle cx="${d.x}" cy="${d.y}" r="${Math.max(26, d.r - 4)}" fill="none" stroke="#ffffff" stroke-width="9" opacity="0.35"/>` +
        G(C(0, 0, 13, '#22c55e') + PA('M -6 0 L -1.5 5 L 7 -5', 'none', '#ffffff', 3.6),
          `translate(${d.x + Math.max(26, d.r - 4) * 0.72} ${d.y - Math.max(26, d.r - 4) * 0.72})`);
    }
    // hint ring
    if (st.hintId) {
      const d = lv.diffs.find((q) => q.id === st.hintId);
      if (d) s += `<circle class="hint-ring" cx="${d.x}" cy="${d.y}" r="${d.r + 16}" fill="none" stroke="#f59e0b" stroke-width="4" stroke-dasharray="10 8"/>`;
    }
    // wrong-click marks on the panel that was clicked
    for (const w of st.wrong) {
      if (w.panel !== side) continue;
      s += G(`<circle r="17" fill="none" stroke="#ef4444" stroke-width="4"/>` +
        PA('M -8 -8 L 8 8 M 8 -8 L -8 8', 'none', '#ef4444', 4), `translate(${w.x} ${w.y})`);
    }
    // keyboard crosshair
    if (st.cross.show && st.cross.panel === side) {
      const cx = st.cross.x, cy = st.cross.y;
      s += `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="#111827" stroke-width="3" opacity="0.85"/>` +
        `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.35"/>` +
        L(cx - 34, cy, cx - 12, cy, '#111827', 3) + L(cx + 12, cy, cx + 34, cy, '#111827', 3) +
        L(cx, cy - 34, cx, cy - 12, '#111827', 3) + L(cx, cy + 12, cx, cy + 34, '#111827', 3) +
        C(cx, cy, 3.4, '#ef4444');
    }
    s += '</g></g>';
    s += `<rect x="${x0}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="18" fill="none" stroke="#ffffff" stroke-width="6"/>` +
      `<rect x="${x0}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="18" fill="none" stroke="#2b3a4a" stroke-width="2" opacity="0.35"/>`;
    // postcard stamp corner
    s += G(R(-30, -22, 60, 44, '#ffffff', 4) + R(-25, -17, 50, 34, side === 0 ? '#7fd1c0' : '#ffb3a0', 3) +
      T(side === 0 ? 'A' : 'B', 0, 8, 24, '#2b3a4a', 700), `translate(${x0 + PANEL.w - 44} ${PANEL.y + 36}) rotate(6)`);
    return s;
  }

  function pipsSVG(st) {
    const lv = level(st);
    let s = '';
    const total = lv.diffs.length;
    const startX = 640 - (total * 34) / 2 + 17;
    for (let i = 0; i < total; i++) {
      const x = startX + i * 34, done = i < st.found.length;
      s += C(x, 700, 13, done ? '#22c55e' : '#33475c') +
        (done ? PA(`M ${x - 6} 700 L ${x - 1.5} 705 L ${x + 7} 694`, 'none', '#ffffff', 3.4)
              : T('?', x, 706, 15, '#9fb4c8', 700));
    }
    return s;
  }

  function button(x, y, w, label, action, fill, fg) {
    return `<g data-action="${action}" class="btn" cursor="pointer">${R(x, y, w, 44, fill, 22)}${T(label, x + w / 2, y + 29, 18, fg || '#ffffff', 700)}</g>`;
  }

  function starSVG(cx, cy, r, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 ? r * 0.45 : r;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    return P(pts, fill);
  }

  function buildSVG(st) {
    const lv = level(st);
    const left = remaining(st);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Twin Postcards spot the difference game">`;
    s += `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2c3f"/><stop offset="1" stop-color="#101a28"/></linearGradient></defs>`;
    s += R(0, 0, W, H, 'url(#bg)');
    // header
    s += T('TWIN POSTCARDS', 36, 52, 34, '#ffffff', 800, 'start');
    s += T('spot the difference', 38, 80, 17, '#9fb4c8', 400, 'start');
    s += T('Level ' + (st.levelIdx + 1) + ' of ' + S.LEVELS.length + ' · ' + lv.title, 640, 50, 25, '#ffd166', 700);
    // big remaining counter
    s += G(R(-118, -34, 236, 62, left === 0 ? '#14532d' : '#7c2d12', 16) +
      T(left === 0 ? 'ALL FOUND!' : left + (left === 1 ? ' difference left' : ' differences left'), 0, 8, 24, '#ffffff', 800),
      'translate(640 92)');
    // stats right
    s += T('Score ' + st.score, 1244, 44, 21, '#ffffff', 700, 'end');
    s += `<text id="timer" x="1244" y="74" font-size="19" fill="#9fb4c8" text-anchor="end" font-family="Verdana, Geneva, sans-serif">Time ${fmtTime(st.elapsed)} · Mistakes ${st.mistakes}</text>`;
    s += panelSVG(st, 0) + panelSVG(st, 1);
    // progress pips + message line
    s += pipsSVG(st);
    s += T(st.lastLabel ? 'Found: ' + st.lastLabel : st.message, 640, 742, 20, st.lastLabel ? '#7ee2a0' : '#dbe7f3', 600);
    // level pills (left) + actions (right)
    S.LEVELS.forEach((l, i) => {
      const x = 36 + i * 56, active = i === st.levelIdx;
      const stars = st.stars[i] || 0;
      s += `<g data-action="level:${i}" class="btn" cursor="pointer">${C(x + 24, 706, 24, active ? '#ffd166' : '#33475c')}` +
        T(String(i + 1), x + 24, 714, 20, active ? '#2b3a4a' : '#dbe7f3', 800) +
        [0, 1, 2].map((k) => starSVG(x + 12 + k * 12, 744, 5.5, k < stars ? '#ffd166' : '#33475c')).join('') + '</g>';
    });
    s += button(902, 684, 128, 'Hint (' + st.hintsLeft + ')', 'hint', st.hintsLeft > 0 ? '#b45309' : '#475569');
    s += button(1042, 684, 96, 'Restart', 'restart', '#33475c');
    s += button(1150, 684, 94, st.muted ? 'Sound: off' : 'Sound: on', 'mute', '#33475c');
    s += T('Mouse: click a difference · Keyboard: arrows/WASD aim, Enter check, H hint, R restart, 1–6 level',
      640, 782, 15.5, '#7d93ab', 400);
    // win overlay
    if (st.win) {
      const stars = starsFor(st);
      const isLast = st.levelIdx === S.LEVELS.length - 1;
      s += R(0, 0, W, H, '#0b1220', 0, 0.62);
      s += G(R(-270, -196, 540, 392, '#ffffff', 26) +
        T('Postcard complete!', 0, -128, 34, '#1d2c3f', 800) +
        T(lv.title + ' · all ' + lv.diffs.length + ' differences found', 0, -92, 19, '#5b6b7d', 400) +
        [0, 1, 2].map((i) => starSVG(-72 + i * 72, -34, 30, i < stars ? '#ffb703' : '#cbd5e1')).join('') +
        T('Time ' + fmtTime(st.elapsed) + '   ·   Mistakes ' + st.mistakes + '   ·   Hints used ' + st.hintsUsed, 0, 34, 19, '#37475c', 600) +
        T('Level score ' + st.score + '  (time + hint bonus +' + (st.bonus || 0) + ')', 0, 68, 19, '#37475c', 600) +
        T('Total score ' + st.totalScore, 0, 100, 21, '#b45309', 800),
        'translate(640 400)');
      s += button(430, 532, 190, isLast ? 'Play again' : 'Next postcard >', 'next', '#16a34a');
      s += button(640, 532, 190, 'Replay level', 'restart', '#33475c');
    }
    s += '</svg>';
    return s;
  }

  // Screenshot states: ?shot=harbor|market|garden|cabin|oasis|library
  // Each shows a game mid-play: some differences ringed, several still
  // unfound, and the remaining counter doing its job.
  function shotState(name) {
    const plan = {
      harbor: { level: 0, found: ['sun', 'lantern', 'cat'], elapsed: 74, score: 275, mistakes: 1, hintsLeft: 2, hintsUsed: 1 },
      market: { level: 1, found: ['fruit', 'sign'], elapsed: 41, score: 200, mistakes: 0, hintsLeft: 3, hintsUsed: 0 },
      garden: { level: 2, found: ['butterfly', 'teapot', 'can', 'tulips'], elapsed: 118, score: 350, mistakes: 2, hintsLeft: 2, hintsUsed: 1 },
      cabin: { level: 3, found: ['moon', 'scarf', 'window'], elapsed: 63, score: 300, mistakes: 0, hintsLeft: 3, hintsUsed: 0 },
      oasis: { level: 4, found: ['tent', 'blanket', 'cactus', 'lily'], elapsed: 96, score: 375, mistakes: 1, hintsLeft: 2, hintsUsed: 1 },
      library: { level: 5, found: ['lamp', 'globe', 'cat'], elapsed: 88, score: 300, mistakes: 0, hintsLeft: 3, hintsUsed: 0 },
    }[name] || { level: 0, found: ['sun', 'lantern', 'cat'], elapsed: 74, score: 275, mistakes: 1, hintsLeft: 2, hintsUsed: 1 };
    const st = newState(plan.level);
    Object.assign(st, plan);
    delete st.level;
    const last = level(st).diffs.find((d) => d.id === st.found[st.found.length - 1]);
    st.lastLabel = last ? last.label : '';
    st.message = 'Found it! ' + remaining(st) + ' to go.';
    st.stars = { 0: 3 };
    return st;
  }

  global.TwinGame = { newState, guess, useHint, startLevel, buildSVG, shotState, remaining, starsFor, PANEL, W, H };

  // ---- browser shell (skipped when loaded by the screenshot script) ---------
  if (typeof document === 'undefined') return;
  const mount = document.getElementById('app');
  const status = document.getElementById('status');
  if (!mount) return;
  const params = new URLSearchParams(location.search);
  let st = params.has('shot') ? shotState(params.get('shot')) : newState(0);
  try {
    const saved = JSON.parse(localStorage.getItem('twin-postcards') || '{}');
    if (saved.stars) st.stars = saved.stars;
    if (saved.totalScore) st.totalScore = saved.totalScore;
  } catch (e) { /* private mode: play without saving */ }

  let audio = null;
  function beep(freq, dur, type) {
    if (st.muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* no audio: stay silent */ }
  }

  function render() {
    mount.innerHTML = buildSVG(st);
    status.textContent = st.message + ' ' + remaining(st) + ' differences remain.';
    try { localStorage.setItem('twin-postcards', JSON.stringify({ stars: st.stars, totalScore: st.totalScore })); } catch (e) {}
  }

  function act(action) {
    if (action === 'hint') { useHint(st); beep(880, 0.15, 'triangle'); }
    else if (action === 'restart') { startLevel(st, st.levelIdx); }
    else if (action === 'mute') { st.muted = !st.muted; }
    else if (action === 'next') { startLevel(st, (st.levelIdx + 1) % S.LEVELS.length); }
    else if (action.startsWith('level:')) { startLevel(st, Number(action.slice(6))); }
    render();
  }

  mount.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (btn) { act(btn.getAttribute('data-action')); return; }
    const svg = mount.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const x = (ev.clientX - rect.left) / rect.width * W;
    const y = (ev.clientY - rect.top) / rect.height * H;
    for (let side = 0; side < 2; side++) {
      const x0 = side === 0 ? PANEL.leftX : PANEL.rightX;
      if (x >= x0 && x <= x0 + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h) {
        const before = st.found.length;
        guess(st, side, x - x0, y - PANEL.y);
        if (st.found.length > before) { beep(660, 0.12); setTimeout(() => beep(990, 0.18), 90); if (st.win) setTimeout(() => beep(1320, 0.3), 220); }
        else beep(180, 0.16, 'square');
        render();
        return;
      }
    }
  });

  document.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    const step = ev.shiftKey ? 8 : 26;
    let handled = true;
    if (k === 'arrowleft' || k === 'a') st.cross.x = Math.max(8, st.cross.x - step);
    else if (k === 'arrowright' || k === 'd') st.cross.x = Math.min(PANEL.w - 8, st.cross.x + step);
    else if (k === 'arrowup' || k === 'w') st.cross.y = Math.max(8, st.cross.y - step);
    else if (k === 'arrowdown' || k === 's') st.cross.y = Math.min(PANEL.h - 8, st.cross.y + step);
    else if (k === 'tab') { st.cross.panel = 1 - st.cross.panel; }
    else if (k === 'enter' || k === ' ') {
      const before = st.found.length;
      guess(st, st.cross.panel, st.cross.x, st.cross.y);
      beep(st.found.length > before ? 990 : 180, 0.15);
    }
    else if (k === 'h') { act('hint'); return; }
    else if (k === 'r') { act('restart'); return; }
    else if (k === 'm') { act('mute'); return; }
    else if (k >= '1' && k <= '6') { act('level:' + (Number(k) - 1)); return; }
    else handled = false;
    if (handled) { st.cross.show = true; ev.preventDefault(); render(); }
  });

  if (!params.has('shot')) {
    setInterval(() => {
      if (st.win) return;
      st.elapsed += 1;
      const t = document.getElementById('timer');
      if (t) t.textContent = 'Time ' + fmtTime(st.elapsed) + ' · Mistakes ' + st.mistakes;
    }, 1000);
  }
  render();
})(typeof window !== 'undefined' ? window : globalThis);

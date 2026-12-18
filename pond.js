// The painted pond and its koi. Everything is drawn with short brush dabs on a canvas.
const Pond = (() => {
  const cv = document.getElementById('pond'), c = cv.getContext('2d'), T = Math.PI * 2;
  const U = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  let W = 0, H = 0, bg, rings = [], hearts = [], last = 0;

  const dab = (g, x, y, l, w, a, col, al = 1) => {
    const X = Math.cos(a) * l / 2, Y = Math.sin(a) * l / 2;
    g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - X, y - Y); g.quadraticCurveTo(x + Y * .25, y - X * .25, x + X, y + Y); g.stroke(); g.globalAlpha = 1;
  };
  const lily = (g, X, Y, q) => {
    const leaf = ['#4f7f5b', '#5f8f62', '#3f6e58', '#6d9a66', '#47766a', '#7b9f62'];
    for (const [dy, cols, al] of [[9, ['#2b4f68', '#3d5480'], .45], [0, leaf, .9], [-2, ['#8fb07a', '#b7c98a', '#a79cc7'], .5]])
      for (let i = 0; i < (dy < 0 ? q * .7 : q * 2.8); i++) { const a = U(0, T), d = Math.sqrt(Math.random()) * q; dab(g, X + Math.cos(a) * d, Y + dy + Math.sin(a) * d * .45, U(12, 28), U(4, 9), U(-.15, .15), pick(cols), al); }
    if (q > 50) for (let i = 0; i < 26; i++) { const a = U(Math.PI * 1.02, Math.PI * 1.98), r = U(4, 17); dab(g, X + Math.cos(a) * r * 1.15, Y - 4 + Math.sin(a) * r, U(9, 16), U(4, 7), a, pick(['#f6dbe2', '#eeb3c6', '#fff3ee', '#dd8fae']), .95); }
  };
  function paintBackground() {
    const d = Math.min(devicePixelRatio || 1, 2), box = cv.parentElement.getBoundingClientRect();
    W = box.width; H = box.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    const g = bg.getContext('2d'), s = U(0, 99); g.fillStyle = '#4d7d98'; g.fillRect(0, 0, W, H);
    const wave = (x, y) => Math.sin(x / 190 + s) + Math.sin(y / 120 + x / 310 + s * 2) + Math.sin((x - y * 1.7) / 150 + s * 3) * .8;
    const zones = [['#2f6272', '#35706f', '#3b5f86'], ['#4b7ea3', '#5b8fb0', '#4a86a0', '#6a86b8'], ['#6fa5b8', '#83b2c0', '#7f9fca', '#6aa39f'], ['#9fb9d6', '#a99fd0', '#b9a9d4', '#8fc0c4'], ['#d3b4cf', '#e2bccb', '#c9c3e2']];
    for (const [k, l, w, al] of [[170, 64, 20, .8], [62, 38, 9, .75], [44, 24, 5, .7]])
      for (let i = 0, n = Math.min(26000, W * H / k); i < n; i++) {
        const x = U(-10, W + 10), y = U(-10, H + 10), z = Math.max(0, Math.min(4, Math.floor((wave(x, y) + 2.6) / 5.2 * 5 + U(-.7, .7))));
        dab(g, x, y, U(l * .5, l * 1.4), U(w * .5, w * 1.3), U(-.16, .16) + Math.sin(x / 140 + y / 60) * .1, pick(zones[z]), al);
      }
    const q = Math.min(1, W / 800);
    for (const [a, b, r] of [[.02, .93, 110], [.16, 1, 80], [.95, .96, 100], [.8, 1.02, 70], [.97, .1, 78], [.06, .05, 62]]) lily(g, a * W, b * H, Math.max(44, r * q));
  }

  // ---- koi ----
  const wide = [8, 12, 14.5, 15.5, 15.5, 14.5, 13, 11, 9, 7.4, 6, 4.8, 3.9, 3.3], BODY = 14, SPINE = 23;
  const paints = { white: ['#fbeee2', '#f3dcd3', '#e6d6e4', '#fff8ee'], orange: ['#e26a34', '#ee8646', '#cf5636', '#f2a05e'], ink: ['#3b4560', '#4d5573', '#2f3a52'] };
  const makeKoi = (size, base, spot, i) => {
    const x = W * (.3 + .2 * i), y = H * (.35 + .15 * i), spots = [[1, .2, 1.1], [4.5, -.5, 1], [8, .45, 1], [11, -.1, .7]];
    const f = { size, x, y, dir: U(0, T), v: 30, beat: i * 2, lift: 0, goal: null, trick: null, spine: Array.from({ length: SPINE }, (_, k) => ({ x: x - k * 8 * size, y })) };
    f.dabs = Array.from({ length: 150 }, () => {
      const k = Math.floor(U(0, BODY - 2)), o = U(-1, 1), on = spots.some(([a, b, m]) => Math.hypot((k - a) / 2.1, (o - b) / .95) < m * .9);
      return { k, o, l: U(1, 2.4), w: U(3, 6.5), j: U(-1.5, 1.5), col: Math.abs(o) > .78 && Math.random() < .4 ? '#a58fb4' : pick(paints[on ? spot : base]) };
    });
    return f;
  };
  let school = [];
  const angle = (P, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(SPINE - 1, k + 1)]; return Math.atan2(a.y - b.y, a.x - b.x); };

  const TRICKS = {
    spin: { time: 2.3, move: (f, t) => { f.dir += 6.4 * t; return 250 * f.size / 2; } },
    jump: { time: 1.25, move: (f, t, u) => { f.lift = Math.sin(Math.PI * u); steer(f, W / 2, H / 2, 2.2 * t); return 190; }, end: f => { for (let i = 0; i < 4; i++) rings.push({ x: f.x, y: f.y, r: 4 + i * 9, max: 90 + i * 22 }); } },
    race: { time: 3.2, move: (f, t, u) => { const a = f.lap + u * T * 1.5; steer(f, W * (.5 + .36 * Math.cos(a)), H * (.5 + .32 * Math.sin(a)), 9 * t); if (Math.random() < .25) rings.push({ x: f.x, y: f.y, r: 2, max: 34 }); return Math.max(420, W * .75); } },
    hearts: { time: 2.6, move: (f, t) => { if (Math.random() < 9 * t) hearts.push({ x: f.x + U(-14, 14), y: f.y, s: U(.7, 1.5), age: 0, w: U(0, T), col: pick(['#f28fb0', '#f9c1d1', '#e0608c']) }); f.dir += Math.sin(f.beat) * t; return 34; } },
    huh: { time: 1.7, move: () => 6 }
  };
  function steer(f, x, y, most) { const want = Math.atan2(y - f.y, x - f.x), d = Math.atan2(Math.sin(want - f.dir), Math.cos(want - f.dir)); f.dir += Math.max(-most, Math.min(most, d)); }

  function swim(f, t) {
    let speed;
    if (f.trick) {
      f.trick.at += t; const trick = TRICKS[f.trick.name], u = Math.min(1, f.trick.at / trick.time);
      speed = trick.move(f, t, u);
      if (u === 1) { trick.end && trick.end(f); f.trick = null; f.lift = 0; }
    } else {
      if (!f.goal || Math.hypot(f.goal.x - f.x, f.goal.y - f.y) < 60) f.goal = { x: U(W * .18, W * .82), y: U(H * .2, H * .8) };
      steer(f, f.goal.x, f.goal.y, 1.5 * t); speed = 44;
    }
    f.v += (speed - f.v) * Math.min(1, 5 * t); f.beat += t * (3 + f.v / 22);
    const a = f.dir + Math.sin(f.beat) * .2;
    f.x = Math.max(24, Math.min(W - 24, f.x + Math.cos(a) * f.v * t)); f.y = Math.max(24, Math.min(H - 24, f.y + Math.sin(a) * f.v * t));
    const P = f.spine; P[0].x = f.x; P[0].y = f.y;
    let ahead = f.dir + Math.PI;                                   // each joint may only bend a little, so the body curves and never folds
    for (let k = 1; k < SPINE; k++) {
      const u = P[k - 1], p = P[k], l = 8 * f.size, raw = Math.atan2(p.y - u.y, p.x - u.x), bend = Math.atan2(Math.sin(raw - ahead), Math.cos(raw - ahead));
      ahead += Math.max(-.3, Math.min(.3, bend)); p.x = u.x + Math.cos(ahead) * l; p.y = u.y + Math.sin(ahead) * l;
    }
  }

  function drawKoi(f) {
    const P = f.spine, s = f.size, up = f.lift;
    for (let k = 0; k < SPINE - 1; k++) dab(c, P[k].x + 10 + up * 50, P[k].y + 16 + up * 80, 18 * s, (k < BODY ? wide[k] * 1.5 : 7) * s, angle(P, k), k % 2 ? '#2d5068' : '#35587a', .22);
    c.save(); c.translate(P[5].x, P[5].y); c.scale(1 + up * .55, 1 + up * .55); c.translate(-P[5].x, -P[5].y);
    for (let u = -5; u <= 5; u++) for (let k = BODY - 2; k < SPINE - 1 - Math.abs(u) % 2; k++) {          // tail
      const q = (k - BODY + 2) / (SPINE - BODY + 1), z = angle(P, k) + Math.PI / 2, o = u / 5 * s * (2.5 + 26 * q ** 1.1) + Math.sin(f.beat - k * .55) * q * 8 * s;
      dab(c, P[k].x + Math.cos(z) * o, P[k].y + Math.sin(z) * o, 13 * s, (1.6 + q * 2.6) * s, angle(P, k) - u / 5 * q * .7, ['#f6e7e2', '#e3cfe0', '#fff6ee', '#f0c3b4'][(u + k + 9) % 4], .5);
    }
    const a = angle(P, 3), flap = Math.sin(f.beat * .6) * .2;                                              // fins
    for (const k of [1, -1]) for (let i = 0; i < 6; i++) { const z = a + k * (Math.PI / 2 + .35 + i * .14 + flap); for (let d = 1; d < 4; d++) dab(c, P[3].x + Math.cos(z) * (6 + d * 7.5) * s, P[3].y + Math.sin(z) * (6 + d * 7.5) * s, 10 * s, (4.4 - d * .7) * s, z, ['#f8e9e2', '#ead2dc', '#f3c9b8'][(i + d) % 3], .65); }
    for (const q of f.dabs) { const p = P[q.k], A = angle(P, q.k), z = A + Math.PI / 2, o = q.o * wide[q.k] * s * .74 + q.j * .6; dab(c, p.x + Math.cos(z) * o, p.y + Math.sin(z) * o, (8 + q.l * 4) * s, q.w * s * (q.k > 9 ? .6 : 1), A - q.o * .12, q.col, .94); }
    const h = angle(P, 0); for (const k of [1, -1]) dab(c, f.x + Math.cos(h + k * 1.1) * 8 * s, f.y + Math.sin(h + k * 1.1) * 8 * s, 2 * s, 2.8 * s, h, '#26324c', .95);
    c.restore();
    if (f.trick && f.trick.name === 'huh') { c.font = `400 ${44 * Math.min(1.3, s)}px "Young Serif",Georgia,serif`; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#1c3a4d'; c.fillStyle = '#fff'; const y = Math.max(50, f.y - 34 * s); c.strokeText('?', f.x, y); c.fillText('?', f.x, y); }
  }
  const drawHeart = h => {
    c.save(); c.translate(h.x + Math.sin(h.w + h.age * 3) * 10, h.y); c.scale(h.s, h.s); c.globalAlpha = Math.max(0, 1 - h.age / 2.4); c.fillStyle = h.col; c.beginPath(); c.moveTo(0, 8);
    c.bezierCurveTo(-18, -5, -9, -18, 0, -8); c.bezierCurveTo(9, -18, 18, -5, 0, 8); c.fill(); c.restore();
  };

  function frame(now) {
    const t = Math.min(.04, (now - last) / 1000 || 0); last = now;
    if (!document.hidden) {
      school.forEach(f => swim(f, t));
      rings = rings.filter(r => (r.r += 70 * t) < r.max); hearts = hearts.filter(h => (h.y -= 46 * t, h.age += t) < 2.4);
      c.drawImage(bg, 0, 0, W, H);
      for (const r of rings) { c.strokeStyle = `rgb(250 238 244/${.8 * (1 - r.r / r.max)})`; c.lineWidth = 3.4; c.setLineDash([11, 8, 5, 10]); c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .7, 0, 0, T); c.stroke(); }
      c.setLineDash([]); for (let i = school.length - 1; i >= 0; i--) drawKoi(school[i]); hearts.forEach(drawHeart);
    }
    requestAnimationFrame(frame);
  }
  function start() {
    paintBackground(); const s = W < 600 ? 1.25 : 1.9;
    school = [makeKoi(s, 'white', 'orange', 0), makeKoi(s * .5, 'orange', 'white', 1), makeKoi(s * .46, 'white', 'ink', 2)];
    for (let i = 0; i < 120; i++) school.forEach(f => swim(f, .03)); requestAnimationFrame(frame);
  }
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { const b = cv.parentElement.getBoundingClientRect(); if (Math.abs(b.width - W) > 2 || Math.abs(b.height - H) > 80) paintBackground(); }, 150); });
  start();
  return { perform(name) { const f = school[0]; f.lift = 0; f.lap = Math.atan2((f.y / H - .5) / .32, (f.x / W - .5) / .36); f.trick = { name, at: 0 }; } };
})();

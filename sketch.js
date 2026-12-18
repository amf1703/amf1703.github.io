// Turning a drawing into something the network can read.
const GRID = 16;

// Keep drawings small: at most `max` evenly spaced points across all strokes.
function thin(strokes, max = 40) {
  const total = strokes.reduce((n, s) => n + s.length, 0), step = Math.max(1, total / max);
  return strokes.map(s => {
    if (s.length < 3) return s.slice();
    const keep = []; for (let i = 0; i < s.length - 1; i += step) keep.push(s[Math.floor(i)]);
    keep.push(s[s.length - 1]); return keep;
  });
}

// Centre the drawing, scale it to fit, and paint it on a 16x16 grid of 0..1 values.
// tilt / zoom / squash / shift let us make slightly different copies of one drawing.
function toGrid(strokes, { tilt = 0, zoom = 1, squash = 1, shift = [0, 0] } = {}) {
  const all = strokes.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
  const k = (GRID - 4) / size * zoom, c = Math.cos(tilt), s = Math.sin(tilt), mid = (GRID - 1) / 2;
  const move = ([x, y]) => { x = (x - cx) * k * squash; y = (y - cy) * k; return [x * c - y * s + mid + shift[0], x * s + y * c + mid + shift[1]]; };
  const g = new Float32Array(GRID * GRID);
  for (const stroke of strokes) {
    const p = stroke.map(move);
    for (let n = 0; n < Math.max(1, p.length - 1); n++) {
      const [ax, ay] = p[n], [bx, by] = p[n + 1] || p[n], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - 1)), x1 = Math.min(GRID - 1, Math.ceil(Math.max(ax, bx) + 1));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - 1)), y1 = Math.min(GRID - 1, Math.ceil(Math.max(ay, by) + 1));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
        const v = 1.25 - Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (v > 0) g[y * GRID + x] = Math.max(g[y * GRID + x], Math.min(1, v));
      }
    }
  }
  return g;
}

const between = (a, b) => a + Math.random() * (b - a);

// Three drawings are not much to learn from, so we show the network wobbly copies of them.
const wobble = strokes => toGrid(strokes, { tilt: between(-.26, .26), zoom: between(.82, 1.1), squash: between(.8, 1.2), shift: [between(-1, 1), between(-1, 1)] });

// Random squiggles teach the koi what "I don't know that one" looks like.
function scribble() {
  const points = [], count = 3 + Math.floor(Math.random() * 6);
  for (let i = 0; i < count; i++) points.push([between(0, 100), between(0, 100)]);
  if (Math.random() < .5) return toGrid([points]);
  const soft = [];
  for (let i = 1; i < points.length - 1; i++) for (let t = 0; t < 1; t += .2) {
    const a = points[i - 1], b = points[i], c = points[i + 1], q = 1 - t;
    soft.push([0, 1].map(d => q * q * (a[d] + b[d]) / 2 + 2 * q * t * b[d] + t * t * (b[d] + c[d]) / 2));
  }
  return toGrid([soft]);
}

// Ready-made symbols for people who want to see it work first.
const EXAMPLES = {
  spin: [Array.from({ length: 26 }, (_, i) => [50 + 40 * Math.cos(i / 25 * 6.28), 50 + 40 * Math.sin(i / 25 * 6.28)])],
  jump: [[[10, 80], [30, 45], [50, 10], [70, 45], [90, 80]]],
  race: [[[65, 5], [30, 50], [68, 50], [32, 95]]],
  hearts: [Array.from({ length: 30 }, (_, i) => { const t = i / 29 * 6.28; return [50 + 2.6 * 16 * Math.sin(t) ** 3, 46 - 2.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; })]
};

// Connects the drawing pad, the network and the koi.
const $ = id => document.getElementById(id);
const TRICK_LIST = ['spin', 'jump', 'race', 'hearts'], NAMES = { spin: 'Spin', jump: 'Jump', race: 'Race', hearts: 'Hearts' };
const NEEDED = 3, SURE = .6, STEPS = 420;
let lessons = { spin: [], jump: [], race: [], hearts: [] }, brain = null, known = [], mode = 'teach', current = 'spin', training = 0;

try { const saved = JSON.parse(localStorage.getItem('koi-lessons')); if (saved && TRICK_LIST.every(t => Array.isArray(saved[t]))) lessons = saved; } catch {}
const save = () => { try { localStorage.setItem('koi-lessons', JSON.stringify(lessons)); } catch {} };
const say = text => { $('say').textContent = text; };
const taught = () => TRICK_LIST.filter(t => lessons[t].length >= NEEDED);

// ---- training: a few steps per frame so you can watch it happen ----
function train(done) {
  known = taught(); const run = ++training; if (!known.length) { brain = null; draw(); return; }
  brain = new Brain(GRID * GRID, 24, known.length + 1); let step = 0; document.body.classList.add('learning');
  const tick = () => {
    if (run !== training) return;
    for (const until = performance.now() + 12; step < STEPS && performance.now() < until; step++) {
      const batch = []; for (let i = 0; i < 24; i++) { const k = i % (known.length + 1), set = lessons[known[k]]; batch.push(set ? { x: wobble(set[Math.floor(Math.random() * set.length)]), answer: k } : { x: scribble(), answer: k }); }
      brain.learn(batch);
    }
    $('progress').style.width = step / STEPS * 100 + '%'; drawNeurons();
    if (step < STEPS) requestAnimationFrame(tick); else { document.body.classList.remove('learning'); draw(); done && done(); }
  };
  tick();
}

// ---- the drawing pad ----
const pad = $('pad'), p = pad.getContext('2d'); let strokes = [], down = false, timer;
const fit = () => { const r = pad.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); pad.width = r.width * d; pad.height = r.height * d; p.setTransform(d, 0, 0, d, 0, 0); ink(); };
function ink(fade = 1) {
  p.clearRect(0, 0, pad.width, pad.height); p.lineWidth = 9; p.lineCap = p.lineJoin = 'round'; p.strokeStyle = `rgb(163 63 104/${fade})`;
  for (const s of strokes) { p.beginPath(); s.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (s.length === 1) p.lineTo(s[0][0] + .1, s[0][1]); p.stroke(); }
}
const at = e => { const r = pad.getBoundingClientRect(); return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top)]; };
pad.addEventListener('pointerdown', e => { if (document.body.classList.contains('learning')) return; pad.setPointerCapture(e.pointerId); clearTimeout(timer); down = true; strokes.push([at(e)]); ink(); $('ghost').hidden = true; });
pad.addEventListener('pointermove', e => { if (!down) return; const s = strokes[strokes.length - 1], q = at(e), l = s[s.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 3) { s.push(q); ink(); } });
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, () => { if (!down) return; down = false; timer = setTimeout(finish, 650); });

function finish() {
  const drawing = thin(strokes), all = strokes.flat(), span = i => Math.max(...all.map(q => q[i])) - Math.min(...all.map(q => q[i]));
  let f = 1; const fade = () => { if (down) return; f -= .08; ink(Math.max(0, f)); if (f > 0) requestAnimationFrame(fade); else { strokes = []; ink(); $('ghost').hidden = false; } };
  const big = Math.max(span(0), span(1)) > 28; fade(); const mine = strokes; strokes = mine;
  if (!big) return say('That was tiny. Draw it a bit bigger.');
  mode === 'teach' ? teach(drawing) : ask(drawing);
}
function teach(drawing) {
  lessons[current].push(drawing); if (lessons[current].length > 8) lessons[current].shift(); save(); showGrid(toGrid(drawing)); draw();
  const left = NEEDED - lessons[current].length;
  if (left > 0) return say(`Good. Draw the same symbol ${left} more ${left > 1 ? 'times' : 'time'}.`);
  say('Learning…'); const name = current;
  train(() => { Pond.perform(name); const next = TRICK_LIST.find(t => lessons[t].length < NEEDED); say(next ? `Your koi knows ${NAMES[name]}. Teach another trick, or press Play.` : `Your koi knows every trick. Press Play.`); if (next) { current = next; draw(); } });
}
function ask(drawing) {
  if (!brain) return say('Your koi has not learned anything yet. Teach it a trick first.');
  const x = toGrid(drawing), sure = brain.predict(x), best = sure.indexOf(Math.max(...sure)), name = known[best];
  showGrid(x); bars(sure); drawNeurons(brain.hidden);
  if (!name || sure[best] < SURE) { Pond.perform('huh'); return say('Your koi does not know that one.'); }
  Pond.perform(name); say(`${NAMES[name]}! It was ${Math.round(sure[best] * 100)}% sure.`);
}

// ---- what is happening inside ----
function showGrid(x) { const g = $('sees').getContext('2d'), im = g.createImageData(GRID, GRID); x.forEach((v, i) => im.data.set([255 - 92 * v, 255 - 192 * v, 255 - 151 * v, 255], i * 4)); g.putImageData(im, 0, 0); }
function drawNeurons(lit) {
  const cv = $('neurons'), g = cv.getContext('2d'), cols = 8, gap = 1; g.clearRect(0, 0, cv.width, cv.height); if (!brain) return;
  for (let j = 0; j < 24; j++) {
    const w = brain.w1.subarray(j * 256, j * 256 + 256), top = Math.max(...w.map(Math.abs)) || 1, im = g.createImageData(GRID, GRID), on = lit ? .25 + .75 * Math.abs(lit[j]) : 1;
    w.forEach((v, i) => { const a = Math.abs(v) / top, col = v > 0 ? [224, 106, 52] : [47, 98, 140]; im.data.set([...col.map(q => 255 + (q - 255) * a * on), 255], i * 4); });
    g.putImageData(im, (j % cols) * (GRID + gap), Math.floor(j / cols) * (GRID + gap));
  }
}
function bars(sure) { [...known, 'none'].forEach((t, i) => { const row = $('bars').querySelector(`[data-t=${t}]`); if (row) { row.querySelector('i').style.width = sure[i] * 100 + '%'; row.querySelector('b').textContent = Math.round(sure[i] * 100) + '%'; } }); }

// ---- buttons ----
function draw() {
  $('tricks').innerHTML = TRICK_LIST.map(t => `<button data-t="${t}" aria-pressed="${mode === 'teach' && t === current}"><span>${NAMES[t]}</span><em aria-label="${Math.min(NEEDED, lessons[t].length)} of ${NEEDED} drawings">${[0, 1, 2].map(i => `<u class="${i < lessons[t].length ? 'on' : ''}"></u>`).join('')}</em></button>`).join('');
  for (const b of $('tricks').children) b.onclick = () => { current = b.dataset.t; if (mode !== 'teach') setMode('teach'); else { draw(); hint(); } };
  for (const m of ['teach', 'play']) $(m).setAttribute('aria-pressed', mode === m);
  $('ghost').textContent = mode === 'teach' ? `Draw a symbol for ${NAMES[current]}` : 'Draw a symbol you taught';
  $('bars').innerHTML = [...known, 'none'].map(t => `<div data-t="${t}"><span>${NAMES[t] || 'No idea'}</span><s><i></i></s><b></b></div>`).join('');
  drawNeurons();
}
const hint = () => { const left = Math.max(0, NEEDED - lessons[current].length); say(left ? `Draw any symbol you like for ${NAMES[current]}, ${left} ${left > 1 ? 'times' : 'time'}.` : `${NAMES[current]} is learned. Draw it again to give your koi more practice.`); };
function setMode(m) { mode = m; draw(); m === 'teach' ? hint() : say(known.length ? `Draw your symbol for ${known.map(t => NAMES[t]).join(', ')}.` : 'Teach your koi a trick first, or use the example symbols.'); }
$('teach').onclick = () => setMode('teach'); $('play').onclick = () => setMode('play');
$('example').onclick = () => {
  for (const t of TRICK_LIST) lessons[t] = [0, 1, 2].map(() => EXAMPLES[t].map(s => s.map(([x, y]) => [x + between(-3, 3), y + between(-3, 3)]))); save(); say('Learning…');
  train(() => { setMode('play'); Pond.perform('hearts'); say('Ready. Draw a circle, an arrow tip, a lightning bolt or a heart.'); });
};
$('reset').onclick = () => { lessons = { spin: [], jump: [], race: [], hearts: [] }; save(); current = 'spin'; brain = null; known = []; $('sees').getContext('2d').clearRect(0, 0, GRID, GRID); $('progress').style.width = 0; setMode('teach'); };
addEventListener('resize', fit); fit(); draw(); hint();
if (taught().length) train(() => setMode('play'));

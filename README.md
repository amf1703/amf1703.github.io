# Amina Fatima, portfolio

Personal site: plain HTML, CSS and JavaScript, with an interactive koi pond drawn on canvas.
Built with AI assistance.

## Teach a Koi

Draw a symbol, pick a trick, and a tiny neural network learns it live in your browser. Draw it again and the koi performs.

**Try it:** https://amf1703.github.io/koi-trainer

### How it works

1. **See.** `sketch.js` centres your drawing, scales it and shrinks it to a 16 x 16 grid.
2. **Practise.** Three drawings are not much to learn from, so the network trains on tilted, stretched and shifted copies of them.
3. **Learn.** `brain.js` is the neural network, written without any libraries: 256 inputs, 24 hidden neurons, one output per trick. It trains with backpropagation and momentum, 420 small batches per lesson.
4. **Say "I don't know".** The network has an extra answer trained on random scribbles, so an unfamiliar symbol gets a question mark.

Everything runs on your device. No drawing is uploaded.

### Files

| File | What it does |
|---|---|
| `brain.js` | The neural network |
| `sketch.js` | Turns drawings into numbers, makes practice copies and scribbles |
| `pond.js` | The painted pond and the koi's tricks, on canvas |
| `app.js` | Drawing pad, training loop and buttons |

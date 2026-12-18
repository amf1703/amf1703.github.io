// A small neural network, written from scratch.
// 256 inputs (a 16x16 picture) -> 24 hidden neurons -> one output per answer.
class Brain {
  constructor(inputs, hidden, outputs) {
    this.n = [inputs, hidden, outputs];
    const random = (count, size) => Float32Array.from({ length: count }, () => (Math.random() * 2 - 1) * size);
    this.w1 = random(inputs * hidden, 0.04);   // strength of every input -> hidden link
    this.b1 = new Float32Array(hidden);
    this.w2 = random(hidden * outputs, 0.3);   // strength of every hidden -> output link
    this.b2 = new Float32Array(outputs);
    this.speed = [this.w1, this.b1, this.w2, this.b2].map(a => new Float32Array(a.length)); // momentum
  }

  // Turn a picture into a list of confidences that add up to 1.
  predict(x) {
    const [I, H, O] = this.n, h = new Float32Array(H), out = new Float32Array(O);
    for (let j = 0; j < H; j++) {
      let sum = this.b1[j];
      for (let i = 0; i < I; i++) if (x[i]) sum += x[i] * this.w1[j * I + i];
      h[j] = Math.tanh(sum);
    }
    let top = -Infinity;
    for (let k = 0; k < O; k++) {
      let sum = this.b2[k];
      for (let j = 0; j < H; j++) sum += h[j] * this.w2[k * H + j];
      out[k] = sum; top = Math.max(top, sum);
    }
    let total = 0;
    for (let k = 0; k < O; k++) total += out[k] = Math.exp(out[k] - top);   // softmax
    for (let k = 0; k < O; k++) out[k] /= total;
    this.hidden = h;
    return out;
  }

  // Look at a batch of examples, measure the mistakes, nudge every link to make them smaller.
  learn(batch, rate = 0.06) {
    const [I, H, O] = this.n;
    const g = [this.w1, this.b1, this.w2, this.b2].map(a => new Float32Array(a.length));
    let loss = 0;
    for (const { x, answer } of batch) {
      const out = this.predict(x), h = this.hidden;
      loss -= Math.log(out[answer] + 1e-9);
      const back = new Float32Array(H);
      for (let k = 0; k < O; k++) {
        const error = out[k] - (k === answer ? 1 : 0);
        g[3][k] += error;
        for (let j = 0; j < H; j++) { g[2][k * H + j] += error * h[j]; back[j] += error * this.w2[k * H + j]; }
      }
      for (let j = 0; j < H; j++) {
        const error = back[j] * (1 - h[j] * h[j]);                           // slope of tanh
        g[1][j] += error;
        for (let i = 0; i < I; i++) if (x[i]) g[0][j * I + i] += error * x[i];
      }
    }
    [this.w1, this.b1, this.w2, this.b2].forEach((weights, p) => {
      const v = this.speed[p];
      for (let i = 0; i < weights.length; i++) {
        v[i] = 0.85 * v[i] - rate * (g[p][i] / batch.length + 0.0012 * weights[i]); // the last part keeps links small
        weights[i] += v[i];
      }
    });
    return loss / batch.length;
  }
}

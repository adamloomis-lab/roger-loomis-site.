// The gold seam. One generator draws every crack on the site, so they all look like
// they came from the same broken bowl. It runs at build time and ships as plain SVG.

export type Pt = [number, number];

export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Walk through the given points, breaking each leg the way fired clay breaks. */
export function crack(through: Pt[], seed: string, jag = 14, step = 46): Pt[] {
  const r = rng(seed);
  const out: Pt[] = [through[0]];
  for (let i = 1; i < through.length; i++) {
    const [ax, ay] = through[i - 1];
    const [bx, by] = through[i];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.round(len / step));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let k = 1; k < n; k++) {
      const t = (k + (r() - 0.5) * 0.7) / n;
      const o = (r() - 0.5) * 2 * jag * (r() > 0.72 ? 1.5 : 0.8);
      out.push([ax + (bx - ax) * t + nx * o, ay + (by - ay) * t + ny * o]);
    }
    out.push([bx, by]);
  }
  // A second, finer pass, so the line wanders between its big turns.
  const fine: Pt[] = [out[0]];
  for (let i = 1; i < out.length; i++) {
    const [ax, ay] = out[i - 1];
    const [bx, by] = out[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    for (const t of len > step * 0.5 ? [0.3 + r() * 0.1, 0.64 + r() * 0.12] : [0.5]) {
      const o = (r() - 0.5) * jag * 0.42;
      fine.push([ax + (bx - ax) * t - ((by - ay) / len) * o, ay + (by - ay) * t + ((bx - ax) / len) * o]);
    }
    fine.push([bx, by]);
  }
  return fine;
}

const f = (n: number) => Math.round(n * 10) / 10;

export const line = (p: Pt[]) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');

/** A poured bead of gold: a closed shape around the crack with an uneven width. */
export function bead(p: Pt[], seed: string, min = 3, max = 10, taper: 'none' | 'end' | 'both' = 'none') {
  const r = rng(seed + ':bead');
  const L: Pt[] = [];
  const R: Pt[] = [];
  const n = p.length;
  let w = min + r() * (max - min);
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const target = min + r() * r() * (max - min) + (r() > 0.9 ? (max - min) * 0.9 : 0);
    w = w * 0.45 + target * 0.55;
    const t = i / (n - 1);
    let k = 1;
    if (taper !== 'none') k = Math.min(1, (1 - t) * 3.2);
    if (taper === 'both') k = Math.min(k, t * 3.2);
    const lw = (w / 2) * k * (0.8 + r() * 0.4) + 0.2;
    const rw = (w / 2) * k * (0.8 + r() * 0.4) + 0.2;
    L.push([p[i][0] + nx * lw, p[i][1] + ny * lw]);
    R.unshift([p[i][0] - nx * rw, p[i][1] - ny * rw]);
  }
  // Curve through the midpoints: molten metal has no hard corners.
  const all = [...L, ...R];
  const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s0 = m(all[all.length - 1], all[0]);
  let d = `M${f(s0[0])} ${f(s0[1])}`;
  all.forEach((q, i) => {
    const e = m(q, all[(i + 1) % all.length]);
    d += `Q${f(q[0])} ${f(q[1])} ${f(e[0])} ${f(e[1])}`;
  });
  return d + 'Z';
}

/** Hairline cracks that leave the main one and fade out. */
export function branches(p: Pt[], seed: string, count: number, reach: number, spread = 1) {
  const r = rng(seed + ':branch');
  const out: Pt[][] = [];
  for (let i = 0; i < count; i++) {
    const k = Math.floor(((i + 0.25 + r() * 0.5) / count) * (p.length - 2)) + 1;
    const [x, y] = p[k];
    const [px, py] = p[k - 1];
    const base = Math.atan2(y - py, x - px);
    const side = i % 2 ? 1 : -1;
    const ang = base + side * (0.7 + r() * 0.8) * spread;
    const len = reach * (0.45 + r() * 0.55);
    out.push(crack([[x, y], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], `${seed}:${i}`, 9, 30));
  }
  return out;
}

/** The same crack as a CSS polygon, so a surface can be split exactly along it. */
export function halves(p: Pt[], w: number, h: number) {
  const pc = p.map(([x, y]) => `${((x / w) * 100).toFixed(2)}% ${((y / h) * 100).toFixed(2)}%`);
  return {
    a: `polygon(-5% -5%, 105% -5%, 105% ${((p[p.length - 1][1] / h) * 100).toFixed(2)}%, ${[...pc].reverse().join(', ')}, -5% ${((p[0][1] / h) * 100).toFixed(2)}%)`,
    b: `polygon(-5% ${((p[0][1] / h) * 100).toFixed(2)}%, ${pc.join(', ')}, 105% ${((p[p.length - 1][1] / h) * 100).toFixed(2)}%, 105% 105%, -5% 105%)`,
  };
}

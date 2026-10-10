// Circuit-board drawing shared by the homepage hero animation
// (components/motion/circuit-signals) and the social share image (app/opengraph-image).

export type Trace = { pts: [number, number][]; len: number[]; total: number };

/** Small seeded random generator, so the board looks the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS: [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** Routes PCB-style traces on a grid: straight runs with 45° bends, never crossing. */
export function routeTraces(w: number, h: number, cell: number, count: number): Trace[] {
  const rand = rng(0xcad);
  const cols = Math.ceil(w / cell) + 1;
  const rows = Math.ceil(h / cell) + 1;
  const used = new Uint8Array(cols * rows);
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !used[r * cols + c];
  const traces: Trace[] = [];

  for (let attempt = 0; attempt < count * 6 && traces.length < count; attempt++) {
    let c = Math.floor(rand() * cols);
    let r = Math.floor(rand() * rows);
    if (!free(c, r)) continue;
    let dir = Math.floor(rand() * 4) * 2; // start straight
    const cells: [number, number][] = [[c, r]];
    used[r * cols + c] = 1;
    const steps = 5 + Math.floor(rand() * 14);
    let sinceTurn = 0;
    for (let s = 0; s < steps; s++) {
      const diagonal = dir % 2 === 1;
      if ((diagonal && sinceTurn >= 1 + Math.floor(rand() * 2)) || (!diagonal && sinceTurn > 2 && rand() < 0.22)) {
        dir = (dir + (rand() < 0.5 ? 1 : 7)) % 8;
        sinceTurn = 0;
      }
      const [dc, dr] = DIRS[dir];
      // diagonals may not cut between two used cells
      if (dir % 2 === 1 && (!free(c + dc, r) || !free(c, r + dr))) break;
      if (!free(c + dc, r + dr)) break;
      c += dc;
      r += dr;
      used[r * cols + c] = 1;
      cells.push([c, r]);
      sinceTurn++;
    }
    if (cells.length < 4) continue;
    // keep only the corners, so each trace is a few long segments
    const pts: [number, number][] = [];
    cells.forEach(([cc, rr], i) => {
      const prev = cells[i - 1];
      const next = cells[i + 1];
      const corner = !prev || !next || cc - prev[0] !== next[0] - cc || rr - prev[1] !== next[1] - rr;
      if (corner) pts.push([cc * cell, rr * cell]);
    });
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    traces.push({ pts, len, total: len[len.length - 1] });
  }
  return traces;
}

/** The point `d` pixels along a trace. */
export function pointAt(t: Trace, d: number): [number, number] {
  if (d <= 0) return t.pts[0];
  if (d >= t.total) return t.pts[t.pts.length - 1];
  let i = 1;
  while (t.len[i] < d) i++;
  const k = (d - t.len[i - 1]) / (t.len[i] - t.len[i - 1]);
  const [x0, y0] = t.pts[i - 1];
  const [x1, y1] = t.pts[i];
  return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
}

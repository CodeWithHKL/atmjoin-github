// Generates the background masks (run: node scripts/generate-patterns.mjs):
// - public/camo/tone-1..3.svg: digital camo for the "Ready to apply?" strip
// - public/topo/contours.svg: topographic contour lines for the "Need help?" strip
// Camo: periodic value noise on a pixel grid, cut into tones. Each file is a colour-free mask of the cells at or above
// one tone; the page fills each mask with a colour token, so the colours stay in the theme. The noise wraps at the
// tile edge, so the tile repeats without a seam. A fixed seed keeps the output the same on every run.
import { mkdirSync, writeFileSync } from "node:fs";

const CELL = 6;
const COLS = 96;
const ROWS = 48;
const SEED = 20261129;

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let random = mulberry32(SEED);
const smooth = (t) => t * t * (3 - 2 * t);

// One octave: random values on a coarse grid that wraps, blended smoothly between grid points.
function octave(gridX, gridY) {
  const grid = Array.from({ length: gridY }, () => Array.from({ length: gridX }, random));
  return (x, y) => {
    const gx = x * gridX;
    const gy = y * gridY;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const tx = smooth(gx - x0);
    const ty = smooth(gy - y0);
    const at = (i, j) => grid[(j + gridY) % gridY][(i + gridX) % gridX];
    const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
    const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
    return top * (1 - ty) + bottom * ty;
  };
}

const octaves = [
  [octave(8, 4), 0.6],
  [octave(16, 8), 0.28],
  [octave(32, 16), 0.12],
];

const values = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    values.push(octaves.reduce((sum, [noise, w]) => sum + w * noise(c / COLS, r / ROWS), 0));
  }
}
// Cut at quantiles so the four tones always share the tile evenly, whatever the seed.
const sorted = [...values].sort((a, b) => a - b);
const cuts = [0.3, 0.6, 0.82].map((q) => sorted[Math.floor(q * sorted.length)]);
const tone = (v) => cuts.filter((cut) => v >= cut).length;

mkdirSync("public/camo", { recursive: true });
for (const level of [1, 2, 3]) {
  const rects = [];
  for (let r = 0; r < ROWS; r++) {
    let start = -1;
    for (let c = 0; c <= COLS; c++) {
      const on = c < COLS && tone(values[r * COLS + c]) >= level;
      if (on && start < 0) start = c;
      if (!on && start >= 0) {
        rects.push(`<rect x="${start * CELL}" y="${r * CELL}" width="${(c - start) * CELL}" height="${CELL}"/>`);
        start = -1;
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CELL}" height="${ROWS * CELL}" shape-rendering="crispEdges">${rects.join("")}</svg>\n`;
  writeFileSync(`public/camo/tone-${level}.svg`, svg);
  console.log(`tone-${level}.svg: ${rects.length} rects, ${svg.length} bytes`);
}

// Topographic contours: a smoother noise field traced at even heights (marching squares), every fifth line an
// "index contour" drawn thicker, as on a field map. The field wraps, so the tile repeats without a seam.
{
  const TW = 960;
  const TH = 480;
  const STEP = 8;
  const NX = TW / STEP;
  const NY = TH / STEP;
  random = mulberry32(SEED + 1);
  const field = [
    [octave(4, 2), 0.7],
    [octave(8, 4), 0.25],
    [octave(16, 8), 0.05],
  ];
  const h = (i, j) => field.reduce((sum, [noise, w]) => sum + w * noise((i % NX) / NX, (j % NY) / NY), 0);
  const grid = Array.from({ length: NY + 1 }, (_, j) => Array.from({ length: NX + 1 }, (_, i) => h(i, j)));
  const LEVELS = 22;
  const all = grid.flat();
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const thin = [];
  const thick = [];
  // Whole pixels: invisible at this faintness and keeps the file small
  const r1 = (n) => Math.round(n);
  for (let k = 1; k < LEVELS; k++) {
    const level = lo + ((hi - lo) * k) / LEVELS;
    const segs = [];
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const corners = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
        const pts = [];
        const edges = [[0, 1, i, j, i + 1, j], [1, 2, i + 1, j, i + 1, j + 1], [3, 2, i, j + 1, i + 1, j + 1], [0, 3, i, j, i, j + 1]];
        for (const [a, b, x0, y0, x1, y1] of edges) {
          const va = corners[a];
          const vb = corners[b];
          if ((va < level) !== (vb < level)) {
            const t = (level - va) / (vb - va);
            pts.push([r1((x0 + (x1 - x0) * t) * STEP), r1((y0 + (y1 - y0) * t) * STEP)]);
          }
        }
        if (pts.length === 2) segs.push(pts);
        if (pts.length === 4) segs.push([pts[0], pts[1]], [pts[2], pts[3]]);
      }
    }
    // Chain touching segments into polylines so the file stays small.
    const key = ([x, y]) => `${x},${y}`;
    const byPoint = new Map();
    segs.forEach((seg, n) => seg.forEach((pt) => byPoint.set(key(pt), [...(byPoint.get(key(pt)) ?? []), n])));
    const used = new Set();
    const lines = [];
    for (let n = 0; n < segs.length; n++) {
      if (used.has(n)) continue;
      used.add(n);
      const line = [...segs[n]];
      for (const atEnd of [true, false]) {
        for (;;) {
          const tip = atEnd ? line[line.length - 1] : line[0];
          const next = (byPoint.get(key(tip)) ?? []).find((m) => !used.has(m));
          if (next === undefined) break;
          used.add(next);
          const [a, b] = segs[next];
          const other = key(a) === key(tip) ? b : a;
          if (atEnd) line.push(other);
          else line.unshift(other);
        }
      }
      lines.push("M" + line.map(([x, y]) => `${x} ${y}`).join("L"));
    }
    (k % 5 === 0 ? thick : thin).push(...lines);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" fill="none" stroke="#000" stroke-linejoin="round"><path stroke-width="1" d="${thin.join("")}"/><path stroke-width="2" d="${thick.join("")}"/></svg>
`;
  mkdirSync("public/topo", { recursive: true });
  writeFileSync("public/topo/contours.svg", svg);
  console.log(`contours.svg: ${thin.length + thick.length} lines, ${svg.length} bytes`);
}

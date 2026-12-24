// 公开版使用独立的动作曲线和碰撞点。与引擎共用动作编号和连段窗口。
const db = { cha: {}, names: {}, skills: {}, damage: [], rules: [] };
function demoClip(id, count, strikes = [], steps = {}, power = 148) {
  const frames = [];
  for (let i = 0; i < count; i++) {
    const layers = [],
      direction = (id === 34 && i > 4) || (id === 47 && i === 5) || id === 48 ? -1 : 1;
    if (strikes.includes(i)) {
      for (const side of id === 97 ? [1, -1] : [direction]) {
        for (const x of [16, 36, 52]) for (const y of [-14, -34]) layers.push([0, x * side, y]);
        if ((id >= 10 && id <= 12) || id === 97 || id === 55 || id === 66) layers.push([0, 31 * side, 14]);
      }
      if (!strikes.includes(i - 1) || (id === 97 && i % 4 === 0)) layers.push([289]);
    }
    if (id === 1 && (i === 1 || i === 6)) layers.push([296]);
    if (id === 29 && !i) layers.push([287]);
    if ((id === 4 && !i) || (id === 15 && i === 10)) layers.push([292]);
    if (id === 16 && i === 7) layers.push([291]);
    if (id === 123 && !i) layers.push([314]);
    if (id === 52 && i === 4) layers.push([299]);
    const dx = steps[i] || 0;
    frames.push({ frame: i, rect: [-14, -39, 28, 39], layers, delta: [dx, 0] });
  }
  db.cha[id] = frames;
  const row = Array(12).fill(0);
  row[0] = id;
  row[11] = power;
  db.damage.push(row);
}
for (const [id, n] of [
  [0, 22],
  [1, 10],
  [2, 7],
  [3, 7],
  [4, 5],
  [15, 18],
  [16, 23],
  [19, 5],
  [20, 6],
  [24, 4],
  [25, 7],
  [26, 5],
  [28, 4],
  [29, 8],
  [32, 3],
  [52, 8],
  [75, 2],
  [119, 4],
  [120, 8],
  [121, 4],
  [123, 5],
])
  demoClip(id, n);
demoClip(5, 7, [3], { 1: 4, 2: 8, 3: 6 }, 122);
demoClip(6, 8, [3, 4], { 1: 9, 2: 11, 3: 8 }, 134);
demoClip(7, 10, [2, 3, 7, 8], { 1: 8, 2: 9, 6: 9, 7: 7 }, 150);
demoClip(8, 8, [2, 3], { 1: 14, 2: 14 }, 180);
demoClip(9, 7, [3], { 1: 9, 2: 12, 3: 7 }, 212);
demoClip(10, 7, [3, 4]);
demoClip(11, 6, [3, 4]);
demoClip(12, 7, [2, 3]);
demoClip(13, 9, [], { 1: 35, 2: 18, 3: 11, 4: 6, 5: 5 });
demoClip(14, 7, [], { 1: 29, 2: 25, 3: 18, 4: 9 });
demoClip(90, 10, [0, 2, 4, 6, 8], {}, 15);
demoClip(91, 5, [1], {}, 120);
demoClip(98, 21, [5, 6, 7], { 3: 3, 4: 2 }, 0);
demoClip(99, 4, [0], {}, 310);
demoClip(34, 9, [2, 5], {}, 188);
demoClip(47, 10, [4, 5, 6], {}, 128);
demoClip(48, 8, [3], {}, 194);
demoClip(50, 4, [1, 2], { 0: 13, 1: 22, 2: 26, 3: 33 }, 80);
demoClip(51, 6, [1], { 0: 15, 1: 14 }, 185);
demoClip(53, 8, [2, 3, 4], { 1: 27, 2: 27, 3: 18, 4: 12 }, 180);
demoClip(55, 10, [2, 6], {}, 165);
demoClip(57, 10, [5], { 3: 18 }, 391);
demoClip(58, 8, [4], { 2: 9 }, 191);
demoClip(66, 4, [0, 1, 2, 3]);
demoClip(67, 8, [0], {}, 240);
demoClip(71, 6, [1, 2], {}, 184);
demoClip(74, 8, [0, 1, 2, 3, 4], { 1: 20, 2: 26, 3: 30, 4: 26, 5: 17 });
demoClip(
  97,
  20,
  Array.from({ length: 20 }, (_, i) => i),
  {},
  76,
);
for (const id of [40, 41, 42, 43, 44, 45]) demoClip(id, 7, id === 44 ? [1, 4] : [2], { 1: 12 }, 177);
for (let i = 78; i <= 89; i++) demoClip(i, i === 89 ? 5 : 3, [1], {}, 126);
for (const [id, action, cost] of [
  [0, 34, 9],
  [1, 66, 8],
  [2, 48, 7],
  [3, 71, 8],
  [4, 53, 9],
  [6, 55, 9],
  [8, 57, 10],
  [9, 58, 9],
  [10, 50, 7],
  [15, 47, 12],
  [16, 52, 5],
  [20, 42, 10],
  [25, 74, 11],
  [26, 40, 10],
  [27, 44, 12],
  [29, 123, 16],
  [30, 90, 10],
  [33, 98, 10],
  [36, 97, 14],
]) {
  const stats = Array(9).fill(0);
  stats[8] = cost;
  db.skills[action] = { id, stats };
}
function rule(source, front, rear, skill, key = -5) {
  db.rules.push([db.rules.length, key, source, front, 9, 8, 252, 252, rear, 9, 8, 252, 252, skill]);
}
rule(0, 60, 60, 0);
rule(0, 0, 60, 2);
rule(0, 150, 251, 10);
rule(13, 60, 60, 15);
rule(13, 150, 251, 4);
rule(13, 60, 251, 3);
for (const id of [6, 7, 8]) rule(id, 60, 251, 33, -2);
rule(6, 251, 251, 26, -3);
rule(7, 251, 251, 20, -3);
rule(8, 251, 251, 27, -3);

// 由衰减包络、扫频和滤波噪声合成短音效，无需外部音频文件。
const soundBank = {};
function makeCue(id) {
  const slash = [10, 11, 12, 15, 17, 20, 40].includes(id),
    ring = [9, 21, 35, 41, 42].includes(id);
  const n = Math.round(22050 * (ring ? 0.42 : slash ? 0.145 : 0.24));
  const out = new Int16Array(n),
    noise = rng(id * 377);
  let low = 0;
  for (let j = 0; j < n; j++) {
    const t = j / 22050,
      u = j / n,
      env = Math.min(1, j / 64) * Math.exp(-6 * u) * (1 - u);
    const w = noise() * 2 - 1;
    low += (w - low) * (0.22 + 0.15 * Math.cos(u * 4));
    const pitch = ring ? 700 + id * 19 : 120 + id * 12;
    const sample = ring
      ? Math.sin(TAU * t * pitch) * 0.45 + Math.sin(TAU * t * pitch * 1.48) * 0.3
      : slash
        ? low * Math.sin(Math.PI * u) * 2.5
        : low + Math.sin(TAU * t * pitch * (1 - 0.43 * u)) * 0.46;
    out[j] = Math.round(26000 * env * clamp(sample, -1, 1) * (id === 17 ? 0.4 : 1));
  }
  return btoa(String.fromCharCode(...new Uint8Array(out.buffer)));
}
for (let i = 1; i <= 42; i++) soundBank[i] = makeCue(i);

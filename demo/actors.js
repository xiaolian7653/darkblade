// 公开演示角色。以脚底为原点，用关节、斗篷和带弧度的刀刃绘制姿势。
function isHit(row) {
  return [0, 1, 15].includes(row[0]);
}
function silhouette(color, ...pts) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fill();
}
function layers(e, fr, alpha = 1, clean = false) {
  const { a, i } = e,
    n = db.cha[a].length;
  const hits = fr.layers.filter(isHit);
  const attack = db.cha[a].some((f) => f.layers.some(isHit));
  const times = db.cha[a].filter((f) => f.layers.some(isHit)).map((f) => f.frame);
  let nearest = times.reduce((best, f) => (Math.abs(f - i) < Math.abs(best - i) ? f : best), times[0] ?? 0);
  const elapsed = i - nearest,
    cut = clamp(elapsed / 2, -1, 1),
    spin = a === 97 || a === 74;
  const running = a === 1,
    dash = a === 13 || a === 14,
    guard = [28, 29, 31].includes(a),
    down = [24, 25].includes(a);
  const airborne = e.y < 0,
    side = hits[0]?.[1] < 0 ? -1 : 1;
  const phase = (i * TAU) / n,
    step = running ? Math.sin(phase) : 0,
    breathe = a === 0 ? Math.cos(phase) * 0.65 : 0;
  const reach = attack ? Math.max(0, 1 - Math.abs(elapsed) * 0.36) : 0;
  const lean = guard ? 1 : dash ? 12 : running ? 8 : a === 19 || a === 20 ? -6 : 4 + reach * 5;
  const ink = '#070f22',
    shade = '#132143',
    steel = '#506589',
    rim = '#adb9d1';
  const accent = ['#ff344d', '#41dbff', '#c180ff'][e.team],
    trim = ['#ffba77', '#c9faff', '#f3dcff'][e.team];
  g.save();
  g.globalAlpha *= alpha;
  if (down) {
    g.translate(-6, -6);
    g.rotate(-1.41);
    g.translate(0, 26);
  } else if (side < 0) g.scale(-1, 1);
  const pelvis = reach * 4,
    hip = -16 + breathe + Math.abs(step) * 2 + (dash ? 5 : guard ? 2 : 0);
  const shoulder = pelvis + lean,
    neck = hip - (dash ? 7 : 12);
  for (const leg of [-1, 1]) {
    const x = running ? step * leg * 14 : airborne ? leg * 10 : leg * (12 + reach * 4);
    const y = airborne
      ? -4 - (leg < 0 ? 7 : 0)
      : -1 - (running ? Math.max(0, leg * Math.cos(phase)) * 8 : 0);
    const dx = x - pelvis,
      dy = y - hip,
      len = Math.hypot(dx, dy) || 1;
    const lift = Math.sqrt(Math.max(0, 12 ** 2 - len ** 2 / 4));
    const kx = (x + pelvis) * 0.5 + (dy / len) * lift,
      ky = (hip + y) * 0.5 - (dx / len) * lift;
    limb(g, pelvis, hip, kx, ky, 7, 4, ink);
    limb(g, kx, ky, x, y, 4.6, 3.4, ink);
    limb(g, x, y, x + 3, y, 3, 2.4, ink);
    if (leg > 0) {
      limb(g, kx, ky, x, y - 2, 3.4, 2.4, shade);
      limb(g, kx, ky, kx + 1, ky + 1, 2, 2, steel);
    }
  }
  const trail = 22 + (dash ? 16 : running ? 9 : 0);
  const flutter = Math.sin(phase + 1) * 2;
  silhouette(
    ink,
    shoulder - 3,
    neck - 3,
    shoulder - trail,
    neck + 5 + flutter,
    shoulder - trail + 6,
    neck + 7 + flutter,
    shoulder - trail - 4,
    neck + 16 + flutter,
    pelvis + 4,
    hip + 3,
    shoulder + 4,
    neck,
  );
  silhouette(
    shade,
    shoulder - 3,
    neck,
    shoulder - trail + 2,
    neck + 5 + flutter,
    shoulder - trail + 9,
    neck + 6 + flutter,
    pelvis,
    hip,
  );
  limb(g, pelvis, hip, shoulder, neck, 9, 12, ink);
  silhouette(steel, shoulder - 4, neck, shoulder + 5, neck, shoulder + 3, neck + 5, pelvis + 2, hip);
  silhouette(shade, shoulder - 4, neck + 1, shoulder + 3, neck + 2, pelvis + 2, hip, pelvis - 4, hip);
  limb(g, pelvis - 4, hip, pelvis + 4, hip - 1, 1.5, 1.5, accent);
  limb(g, shoulder - 3, neck, shoulder - 10, neck + 5, 5, 3, ink);
  limb(g, shoulder - 10, neck + 5, pelvis - 4, hip, 3, 3, shade);
  const headX = shoulder + 1,
    headY = neck - 6;
  g.save();
  g.translate(headX, headY);
  silhouette(ink, -8, 5, -6, -4, -2, -8, 4, -6, 7, -2, 5, 5, 0, 7);
  silhouette(shade, -7, 2, -5, -4, -2, -7, 4, -5, 6, -2, -2, -3);
  silhouette(steel, -5, -4, -2, -7, 4, -5, 6, -2, 3, -4, -2, -6);
  silhouette(accent, -1, -1, 6, -2, 4, 0.7, 1, 1);
  limb(g, 2, -0.4, 4, -1, 1, 1, '#fff5c8');
  if (e.team) {
    silhouette(steel, -5, -2, -10, -10, -1, -5);
    if (e.boss) silhouette(trim, -5, -6, -6, -13, 0, -8, 5, -14, 4, -5);
  }
  g.restore();
  ribbon(
    g,
    [
      [shoulder + 5, neck - 1],
      [shoulder, neck],
      [shoulder - 7, neck - 2],
      [shoulder - 14, neck - 4 + flutter],
      [shoulder - trail, neck - 2 - flutter],
      [shoulder - trail - 7, neck - 6],
    ],
    (t) => 4 * (1 - t) + 0.25,
    accent,
  );
  const handX = shoulder + (guard ? 9 : 6 + reach * 9),
    handY = neck + (guard ? 3 : 8 - reach * 6 + cut * 2);
  const elbowX = handX - 8,
    elbowY = handY + 3;
  limb(g, shoulder, neck, elbowX, elbowY, 5, 4, ink);
  limb(g, elbowX, elbowY, handX, handY, 4.3, 3, steel);
  limb(g, elbowX, elbowY - 1, handX, handY - 1, 1.1, 0.7, rim);
  blob(g, handX, handY, 2.3, ink);
  const up = a === 71 || a === 6 || a === 55 || a % 2 === 0;
  const angle = guard
    ? -1.33
    : spin
      ? phase * 3
      : attack
        ? (up ? -1 : 1) * cut * 1.28 - 0.19
        : running || dash
          ? -2.92
          : -0.52;
  if (!clean && attack && (hits.length || spin || Math.abs(elapsed) < 2)) {
    g.save();
    g.translate(shoulder, neck + 5);
    g.rotate(angle);
    g.scale(1, up ? -1 : 1);
    const sweep = spin ? 4.8 : 1.72;
    for (const [rad, col, w] of [
      [34, accent + '55', 10],
      [37, accent, 3.1],
      [38, trim, 1.2],
    ]) {
      const points = Array.from({ length: 19 }, (_, j) => {
        const t = j / 18,
          u = -sweep * (1 - t) + 0.18;
        return [Math.cos(u) * rad, Math.sin(u) * rad * 0.8];
      });
      ribbon(g, points, (t) => w * Math.sin(t * Math.PI) ** 0.7, col);
    }
    g.restore();
  }
  g.save();
  g.translate(handX, handY);
  g.rotate(angle);
  const type = e.wp % 6,
    length = 21 + Math.floor(e.wp / 6) * 0.95,
    width = 1.3 + type * 0.41;
  if (!clean) {
    g.shadowColor = accent;
    g.shadowBlur = 7;
  }
  limb(g, -5, 0, 4, 0, 1.8, 1.4, ink);
  limb(g, 3, -3, 3, 3, 1.3, 1.1, trim);
  silhouette(accent, 4, -width, length - 6, -width, length, -3 - type * 0.4, length - 4, 1, 4, width);
  silhouette(
    '#effdff',
    4,
    -width + 0.25,
    length - 5,
    -width + 0.2,
    length,
    -3 - type * 0.4,
    length - 5,
    -0.4,
    4,
    0,
  );
  if (type > 2) silhouette(trim, 6, 1, length - 6, 1, length - 9, width + 2, 9, width);
  g.restore();
  g.restore();
}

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
  const progress = dbS.freeze || !e.mode ? 0 : clamp(e.time, 0, 1);
  const clock = Math.min(i + progress, n - 0.001);
  const hits = fr.layers.filter(isHit);
  const attack = db.cha[a].some((f) => f.layers.some(isHit));
  const times = db.cha[a].filter((f) => f.layers.some(isHit)).map((f) => f.frame);
  let nearest = times.reduce((best, f) => (Math.abs(f - i) < Math.abs(best - i) ? f : best), times[0] ?? 0);
  const elapsed = clock - nearest,
    cut = clamp(elapsed / 2, -1, 1),
    spin = a === 97 || a === 74;
  const running = a === 1,
    dash = a === 13 || a === 14,
    guard = e.mode === 'guard' || a === 32 || a === 29,
    windup = e.mode === 'warn',
    wind = windup ? 1 - e.plan / e.wind : 0,
    braced = a === 29 ? 1 - clock / n : 0,
    thrust = [90, 91, 98, 99].includes(a),
    kick =
      a === 40
        ? Math.max(0, 1 - Math.abs(clock - 2.4) * 0.4)
        : a === 98
          ? clamp((clock - 15) / 4, 0, 1)
          : a === 99
            ? 1 - clock / n
            : 0,
    down = [24, 25, 26].includes(a);
  const airborne = e.y < 0,
    side = hits[0]?.[1] < 0 ? -1 : 1;
  const phase = (clock * TAU) / n,
    step = running ? Math.sin(phase) : 0,
    breathe = a === 0 ? Math.cos(phase) * 0.65 : 0;
  const reach =
    a === 90
      ? 0.76 + 0.24 * Math.cos(clock * Math.PI)
      : a === 91
        ? Math.max(0, 1 - i * 0.3)
        : thrust
          ? clamp((clock - 2) / 3, 0, 1) * (a === 99 ? 0 : 1)
          : attack
            ? Math.max(0, 1 - Math.abs(elapsed) * 0.36)
            : 0;
  const lean = guard
    ? 2 - 4 * braced
    : windup
      ? lerp(3, -4, Math.sin(wind * 2.3))
      : thrust
        ? 4 + reach * 5 - kick * 13
        : dash
          ? 12
          : running
            ? 8
            : a === 19 || a === 20
              ? -8 + (3 * i) / n
              : 4 + reach * 5;
  const ink = '#070f22',
    shade = '#132143',
    steel = '#506589',
    rim = '#adb9d1';
  const accent = ['#ff344d', '#41dbff', '#c180ff'][e.team],
    trim = ['#ffba77', '#c9faff', '#f3dcff'][e.team];
  g.save();
  g.globalAlpha *= alpha;
  if (e.mode === 'rising') {
    const u = clock / n,
      handFirst = a === 15;
    const lift = clamp((u - (handFirst ? 0.22 : 0.04)) / (handFirst ? 0.59 : 0.68), 0, 1);
    const bend = Math.sin(Math.PI * lift);
    g.translate(-3 * bend, (1 - lift * lift * (3 - 2 * lift)) * (handFirst ? 46 : 40));
    g.rotate((handFirst ? -0.34 : 0.44) * bend);
  }
  if (down) {
    const fall = a === 24 ? clamp(clock / 3, 0, 1) : a === 26 ? 1 - clamp(clock / (n - 1), 0, 1) : 1;
    g.translate(-6 * fall, -6 * fall);
    g.rotate(-1.41 * fall);
    g.translate(0, 26 * fall);
  } else if (side < 0) g.scale(-1, 1);
  const pelvis = (windup ? -3 * Math.sin(wind * Math.PI) : reach * 4) - braced * 3,
    hip =
      -16 +
      breathe +
      Math.abs(step) * 2 +
      (dash ? 5 : guard ? 2 : windup ? 3 * Math.sin(wind * Math.PI) : 0);
  const shoulder = pelvis + lean,
    neck = hip - (dash ? 7 : 12);
  for (const leg of [-1, 1]) {
    const x =
      leg > 0 && kick > 0
        ? lerp(15, 27, kick)
        : running
          ? step * leg * 14
          : airborne
            ? leg * 10
            : leg * (12 + reach * 4);
    const y =
      leg > 0 && kick > 0
        ? -1 - kick * 17
        : airborne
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
  const drawBack = Math.sin(wind * Math.PI * 0.7);
  let handX =
      shoulder +
      (guard
        ? 11 - 3 * braced
        : windup
          ? 7 - 11 * drawBack
          : thrust
            ? 3 + reach * 12 - kick * 5
            : 6 + reach * 9),
    handY =
      neck + (guard ? 6 - braced * 3 : windup ? 6 - 15 * drawBack : thrust ? 6 : 8 - reach * 6 + cut * 2);
  if (guard) {
    limb(g, shoulder - 3, neck + 2, shoulder, neck + 11, 4.8, 4, ink);
    limb(g, shoulder, neck + 11, handX - 1, handY + 4, 4, 3, shade);
  }
  if (e.mode === 'rising') {
    const u = clock / n,
      k = clamp((u - 0.36) / 0.38, 0, 1);
    if (a === 15) {
      handX = lerp(shoulder + 2, handX, k);
      handY = lerp(neck - 20, handY, k);
    } else {
      handX = lerp(shoulder + 14, handX, k);
      handY = lerp(neck + 3, handY, k);
    }
  }
  const elbowX = handX - 8,
    elbowY = handY + 3;
  limb(g, shoulder, neck, elbowX, elbowY, 5, 4, ink);
  limb(g, elbowX, elbowY, handX, handY, 4.3, 3, steel);
  limb(g, elbowX, elbowY - 1, handX, handY - 1, 1.1, 0.7, rim);
  blob(g, handX, handY, 2.3, ink);
  if (e.mode === 'rising' && clock / n < (a === 15 ? 0.55 : 0.4)) {
    g.restore();
    return;
  }
  const up = a === 71 || a === 6 || a === 55 || a % 2 === 0;
  let angle = windup
    ? -0.48 - 1.78 * drawBack
    : thrust
      ? -0.035 - kick * 0.18
      : guard
        ? -1.34 - braced * 0.28
        : spin
          ? phase * 3
          : attack
            ? (up ? -1 : 1) * cut * 1.28 - 0.19
            : running || dash
              ? -2.92
              : -0.52;
  if (attack && !spin && !thrust && !windup && i > times.at(-1)) {
    const back = clamp((clock - times.at(-1) - 0.6) / Math.max(1, n - times.at(-1) - 0.6), 0, 1);
    angle = lerp(angle, -0.52, back * back * (3 - 2 * back));
  }
  if (!clean && !windup && !thrust && attack && (hits.length || spin || Math.abs(elapsed) < 2)) {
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

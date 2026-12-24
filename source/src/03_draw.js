function limb(c, x1, y1, x2, y2, w1, w2, col) {
  const dx = x2 - x1,
    dy = y2 - y1,
    L = Math.hypot(dx, dy) || 1,
    nx = -dy / L,
    ny = dx / L;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  c.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  c.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  c.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(x1, y1, w1 * 0.5, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(x2, y2, w2 * 0.5, 0, TAU);
  c.fill();
}
function ribbon(c, pts, wFn, col) {
  if (pts.length < 2) return;
  const L = [],
    R = [],
    n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      a = pts[i > 0 ? i - 1 : 0],
      b = pts[i < n - 1 ? i + 1 : n - 1];
    let dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const w = wFn(i / (n - 1)) * 0.5;
    L.push([p[0] - dy * w, p[1] + dx * w]);
    R.push([p[0] + dy * w, p[1] - dx * w]);
  }
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
  c.closePath();
  c.fill();
}
function blob(c, x, y, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

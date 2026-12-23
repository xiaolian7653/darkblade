const cache = new Map();
let palette = 0,
  suppressFx = false;
function piece(group, id) {
  const key = palette + group + ':' + id;
  if (cache.has(key)) return cache.get(key);
  const raw = db.images[group][id];
  if (!raw) return null;
  const arr = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)),
    dv = new DataView(arr.buffer),
    s = (i) => dv.getInt16(i * 2, true);
  const [w, h, x, y, n, mask] = [0, 1, 2, 3, 4, 5].map(s),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d'),
    buf = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const ix = arr[12 + n * 4 + i],
      v = 12 + 4 * ix;
    if (mask && arr[v] === 255 && arr[v + 1] === 0 && arr[v + 2] === 255) continue;

    let r = arr[v + 2],
      b = arr[v],
      g = arr[v + 1],
      h = Math.max(r, g, b);
    if (h > 40 && Math.max(r, g, b) - Math.min(r, g, b) > 12) {
      const l = Math.min(r, g, b);
      if (palette === 1) [r, g, b] = group === 'costume' ? [l, 0.82 * h, h] : [0.67 * h, l, h];
      else if (palette === 2) [r, g, b] = [0.91 * h, l, h];
      else if (palette === 0) [r, g, b] = [h, l + 0.13 * (h - l), l + 0.21 * (h - l)];
    }
    buf.data.set([r, g, b, arr[v + 3]], 4 * i);
  }
  ctx.putImageData(buf, 0, 0);
  let a = { c, x, y };
  cache.set(key, a);
  return a;
}
function angle(v) {
  return (-Math.floor(((v & 255) * 360) / 256) * Math.PI) / 180;
}
function paint(group, t) {
  const [id, x, y, fade, flip, bright, gamma, zoom, ang, filter] = t;
  const a = piece(group, id);
  if (!a) return;
  if (filter && suppressFx) return;
  g.save();
  g.translate(x, y);
  g.scale(flip & 1 ? -1 : 1, flip & 2 ? -1 : 1);
  g.rotate(angle(ang));
  const sc = 1 + zoom * (zoom >= 0 ? 0.05 : 0.01);
  g.scale(sc, sc);
  g.globalAlpha *= (256 - fade) / 256;
  if (filter) g.globalCompositeOperation = 'screen';
  g.drawImage(a.c, -a.x, -a.y);
  g.restore();
}
function point(x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function mount(group, t, id) {
  const row = db[group][id]?.[0];
  if (!row) return;
  for (const a of row.layers) {
    if (group === 'weapon' && a[0] >= 263 && a[0] <= 288) continue;
    const q = a.slice();
    q[8] = (t[8] + a[8]) & 255;
    q[4] = t[4];
    const th = angle(group === 'weapon' ? t[8] : q[8]),
      c = Math.cos(th),
      s = Math.sin(th);
    q[1] = t[1] + (c * a[1] - s * a[2]) * (t[4] ? -1 : 1);
    q[2] = t[2] + s * a[1] + c * a[2];
    paint(group, q);
  }
}
function isHit(v) {
  return v[0] === 0 || v[0] === 1 || v[0] === 15;
}

function layers(e, f, alpha = 1, clean = false) {
  palette = e.team;
  suppressFx = clean;
  g.save();
  g.globalAlpha *= alpha;
  g.imageSmoothingEnabled = false;
  for (const t of f.layers) {
    const id = t[0];
    if (id >= 2 && id <= 4) {
      if (e.wp >= 0) mount('weapon', t, 3 * e.wp + id - 2);
    } else if (id >= 6 && id <= 8) mount('costume', t, id - 6);
    else if (!isHit(t) && id !== 5 && id !== 26 && !(id >= 250 && id <= 321)) paint('cha', t);
  }

  g.restore();
}

// 静态层在 2x 像素网格上烘焙一次，实时只移动镜头和环境特效。
const DGY = 505,
  DLEN = 3400;
let dbS = null,
  dbBG = null;
function dbMkBg() {
  const r = rng(8421),
    bg = { lamps: [], motes: [] };
  let c;
  function layer(w, h = 256) {
    const a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    c = a.getContext('2d');
    return a;
  }
  const box = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  };
  function poly(color, ...xy) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(Math.round(xy[i]), Math.round(xy[i + 1]));
    c.closePath();
    c.fill();
  }
  function stroke(col, x, y, X, Y, w = 1) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function grad(y, h, stops, w = c.canvas.width) {
    const grd = c.createLinearGradient(0, y, 0, y + h);
    for (const [p, col] of stops) grd.addColorStop(p, col);
    box(0, y, w, h, grd);
  }
  function glow(x, y, d, col) {
    const q = c.createRadialGradient(x, y, 0, x, y, d);
    q.addColorStop(0, col);
    q.addColorStop(1, col.slice(0, 7) + '00');
    box(x - d, y - d, 2 * d, 2 * d, q);
  }
  // 周期噪声产生碎云、月海和雾带。
  const noiseMap = Float32Array.from({ length: 65536 }, () => r());
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = x - i,
      b = y - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const n = (u, v) => noiseMap[(u & 255) + 256 * (v & 255)];
    return lerp(lerp(n(i, j), n(i + 1, j), a), lerp(n(i, j + 1), n(i + 1, j + 1), a), b);
  }
  function detail(x, y) {
    return (
      0.48 * noise(x, y) +
      0.26 * noise(x * 2, y * 2) +
      0.15 * noise(x * 4, y * 4) +
      0.075 * noise(x * 8, y * 8) +
      0.035 * noise(x * 16, y * 16)
    );
  }
  bg.sky = layer(710);
  grad(0, 256, [
    [0, '#060d27'],
    [0.36, '#182f5d'],
    [0.7, '#4188a9'],
    [1, '#abebde'],
  ]);
  const mx = 347,
    my = 114,
    radius = 64;
  glow(mx, my, 232, '#279deaa8');
  glow(mx, my, 126, '#69f1ffe8');
  glow(mx, my, 83, '#cfffffff');
  for (let i = 0; i < 730; i++) {
    const x = r() * 710,
      y = r() * 184;
    box(x, y, 1, 1, 'rgba(211,252,255,' + r() ** 3 + ')');
    if (r() < 0.025) {
      glow(x, y, 6, '#aee8ff88');
      box(x - 1, y, 3, 1, '#cff8ff85');
      box(x, y - 2, 1, 5, '#cff8ff77');
    }
  }
  for (let i = -radius; i <= radius; i++)
    for (let j = -radius; j <= radius; j++) {
      const d = Math.hypot(i, j) / radius;
      if (d > 1) continue;
      const f = detail(i / 15 + 18, j / 16 + 12),
        m = detail(i / 7, j / 9);
      const k = Math.round(clamp((f - 0.48) * 5 + m * 0.4, 0, 1) * 5) / 5;
      const dim = k * 0.76 * (1 - d ** 4) + 0.14 * (1 + j / radius);
      box(
        mx + i,
        my + j,
        1,
        1,
        'rgb(' +
          Math.round(245 - 100 * dim) +
          ',' +
          Math.round(255 - 41 * dim) +
          ',' +
          Math.round(245 - 22 * dim) +
          ')',
      );
    }
  for (let i = 0; i < 95; i++) {
    const h = r() * TAU,
      d = r() ** 0.5 * 59,
      s = 1 + 4 * r() ** 4;
    c.beginPath();
    c.ellipse(mx + Math.cos(h) * d, my + Math.sin(h) * d, s * (1 - (0.4 * d) / 59), s, h, 0, TAU);
    c.strokeStyle = '#82c6da40';
    c.stroke();
    c.fillStyle = '#faffed40';
    c.fill();
  }
  bg.clouds = layer(1024, 237);
  const cloud = c.createImageData(1024, 237);
  for (let y = 0; y < 237; y++)
    for (let x = 0; x < 1024; x++) {
      const X = x / 64,
        Y = y / 22;
      const bend = detail(X, Y * 0.51) * 1.14;
      let f = detail(X, Y + bend);
      f += 0.04 * Math.sin(Y * 2.7 + X) - 0.06 * Math.cos(Y * 1.8);
      const a = clamp((f - 0.465) * 4.5, 0, 1);
      if (a <= 0) continue;
      const l = clamp((0.65 - f) * 4, 0, 1),
        v = Math.round(l * 6) / 6;
      const lum =
        (0.52 + 0.48 * Math.cos(((x - 340) * TAU) / 1024)) * (0.32 + 0.68 * Math.sin((Math.PI * y) / 236));
      const i = (y * 1024 + x) * 4;
      cloud.data.set(
        [22 + 127 * v * lum, 42 + 159 * v * lum, 76 + 166 * v * lum, 210 * a * (1 - 0.55 * lum)],
        i,
      );
    }
  c.putImageData(cloud, 0, 0);
  // 远山和针叶林
  function fir(x, y, h, col) {
    box(x, y - h, 1, h, col);
    for (let i = 0; i < 5; i++) {
      const w = (0.045 + i * 0.033) * h,
        k = y - h + i * h * 0.16;
      poly(col, x, k - 2, x + w, k + h * 0.29, x, k + h * 0.24, x - w, k + h * 0.29);
    }
  }
  bg.forest = layer(824);
  for (let i = 0; i < 2; i++) {
    const col = ['#386585', '#274f72'][i];
    for (let x = 0; x < 824; x++) {
      const y = 141 + i * 24 + 21 * Math.cos((x - 340) * 0.015) + 28 * detail(x / 60, 16 + i);
      box(x, y, 1, 257 - y, col);
      if (r() < 0.36) fir(x, y + 2, 5 + r() * 18, col);
    }
    grad(132, 120, [
      [0, '#70dbed00'],
      [1, '#7ce4dcaa'],
    ]);
  }
  bg.castle = layer(984);
  const wall = '#142e50',
    roof = '#0e213e',
    light = '#38607b',
    shade = '#102842';
  function lancet(x, y, w, h) {
    const lit = r() < 0.33;
    if (lit) glow(x, y + h * 0.56, w * 2.4, '#ffbf7044');
    const col = lit ? '#ffd193' : '#3e7794';
    poly(
      roof,
      x - w / 2 - 1,
      y + h + 1,
      x - w / 2 - 1,
      y + 4,
      x,
      y - 2,
      x + w / 2 + 1,
      y + 4,
      x + w / 2 + 1,
      y + h + 1,
    );
    poly(col, x - w / 2, y + h, x - w / 2, y + 3, x, y, x + w / 2, y + 3, x + w / 2, y + h);
    if (w > 3) box(x, y + 2, 1, h - 2, shade);
    if (h > 9) box(x - w / 2, y + h * 0.44, w, 1, shade);
  }
  function spire(x, y, w, h, cap) {
    const z = y - h;
    box(x - w / 2, z, w, h, wall);
    box(x - w / 2, z, w * 0.25, h, shade);
    box(x + w / 2 - 2, z, 2, h, light);
    for (let i = 0; i < h; i += 23) {
      box(x - w / 2 - 1, z + i, w + 2, 2, roof);
      box(x - w / 2 - 1, z + i, w + 2, 1, light);
    }
    poly(
      roof,
      x - w * 0.64,
      z + 2,
      x - w * 0.31,
      z - cap * 0.31,
      x,
      z - cap,
      x + w * 0.32,
      z - cap * 0.31,
      x + w * 0.64,
      z + 2,
    );
    poly('#1d405e', x, z - cap, x + w * 0.32, z - cap * 0.31, x + w * 0.64, z + 1, x, z);
    box(x, z - cap - 7, 1, 12, roof);
    box(x - 2, z - cap - 4, 5, 1, roof);
    if (w > 8) {
      for (let i = 0; i < Math.min(h - 15, 53); i += 23)
        for (let j = -1; j <= 1; j += 2) lancet(x + j * w * 0.21, z + 5 + i, Math.max(2, w * 0.2), 12);
    }
  }
  function cathedral(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (let i = 0; i < 9; i++) spire(-58 + r() * 116, 0, 7 + r() * 11, 42 + r() * 45, 17 + r() * 43);
    spire(-12, 0, 19, 108, 51);
    spire(-31, 0, 10, 93, 31);
    box(-40, -63, 80, 64, wall);
    for (let j = -1; j <= 1; j += 2) {
      spire(34 * j, 0, 18, 82, 42);
      spire(50 * j, 0, 8, 49, 19);
      for (let k = 0; k < 2; k++) {
        c.beginPath();
        c.moveTo(34 * j, -64 + k * 14);
        c.quadraticCurveTo(37 * j, -48 + k * 14, 51 * j, -41 + k * 14);
        c.lineWidth = 3;
        c.strokeStyle = wall;
        c.stroke();
      }
    }
    poly(roof, -27, -56, 0, -89, 27, -56);
    poly(wall, -22, -58, 0, -84, 22, -58, 22, 0, -22, 0);
    for (let i = -2; i <= 2; i++) lancet(8 * i, -37, 4, 30);
    glow(0, -57, 18, '#ff995244');
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      stroke('#d7ad83', 4 * Math.cos(a), -57 + 4 * Math.sin(a), 9 * Math.cos(a), -57 + 9 * Math.sin(a), 2);
    }
    for (const d of [2, 10, 12]) {
      c.beginPath();
      c.arc(0, -57, d, 0, TAU);
      c.lineWidth = 1;
      c.strokeStyle = d === 12 ? roof : '#ffc386';
      c.stroke();
    }
    c.restore();
  }
  for (let j = 0; j < 24; j++) {
    const x = j * 44,
      z = 185 + Math.round(Math.sin((x - 239) / 71) * 6);
    box(x, z, 46, 6, wall);
    box(x, z, 46, 1, light);
    box(x, z - 5, 3, 6, wall);
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(x + 44, z);
    c.lineTo(x + 44, 244);
    c.lineTo(x + 40, 244);
    c.quadraticCurveTo(x + 44, z + 12, x + 22, z + 6);
    c.quadraticCurveTo(x, z + 12, x + 4, 244);
    c.lineTo(x, 244);
    c.fillStyle = shade;
    c.fill();
  }
  cathedral(116, 188, 0.89);
  cathedral(541, 186, 0.72);
  cathedral(865, 182, 0.95);
  for (const x of [23, 205, 476, 640, 679, 730, 777]) {
    spire(x, 189, 14, 35 + r() * 29, 19 + r() * 19);
    spire(x + 13, 189, 7, 25 + r() * 14, 23);
  }
  grad(132, 116, [
    [0, '#6cd6e600'],
    [0.65, '#65bfd7aa'],
    [1, '#ace8df'],
  ]);
  bg.trees = layer(1306);
  function branch(x, y, h, a, w, depth) {
    const X = x + Math.cos(a) * h,
      Y = y + Math.sin(a) * h;
    poly('#0b2139', x - w, y, x + w, y, X + w * 0.57, Y, X - w * 0.57, Y);
    stroke('#0c223a', x, y, X, Y, Math.max(0.62, w));
    if (depth) {
      branch(X, Y, h * (0.66 + 0.22 * r()), a + (r() - 0.5) * 1.12, w * 0.67, depth - 1);
      branch(
        X,
        Y,
        h * (0.46 + 0.37 * r()),
        a + (r() > 0.5 ? -1 : 1) * (0.38 + r() * 0.74),
        w * 0.54,
        depth - 1,
      );
    }
  }
  for (const x of [5, 651, 978, 1295]) {
    for (let j = -1; j <= 1; j++) branch(x, 255, 38 + 18 * r(), -1.57 + j * 0.3, 6, 7);
  }
  bg.graves = layer(1306);
  for (let i = 0; i < 116; i++) {
    const x = r() * 1306,
      h = r() * 38 + 12,
      y = 257 + r() * 12;
    c.save();
    c.translate(x, y);
    c.rotate((r() - 0.5) * 0.42);
    const col = r() < 0.46 ? '#244862' : '#163751';
    if (i % 3) {
      box(-2, -h, 4, h, col);
      box(-8, -h * 0.76, 16, 4, col);
      box(-5, -h * 0.32, 10, h * 0.34, col);
      box(-8, -h * 0.76, 16, 1, '#5694a9');
    } else {
      poly(col, -7, 0, -7, -h + 5, -4, -h, 4, -h, 7, -h + 5, 7, 0);
      box(-4, -h, 8, 1, '#6298a9');
      box(0, -h + 5, 1, 9, light);
      box(-3, -h + 8, 7, 1, light);
    }
    c.restore();
  }
  grad(167, 89, [
    [0, '#75c9e400'],
    [0.65, '#7bdce677'],
    [1, '#9ee8e6b0'],
  ]);

  bg.rail = layer(1702);
  for (let x = 0; x < 1710; x += 76) {
    box(x - 3, 222, 6, 32, '#13344b');
    box(x - 5, 220, 10, 4, '#1a4056');
    box(x - 5, 220, 10, 1, '#95dbea');
    poly('#103044', x - 4, 219, x, 213, x + 4, 219);
    for (let j = 0; j < 2; j++) {
      c.beginPath();
      c.moveTo(x, 224 + j * 6);
      c.quadraticCurveTo(x + 38, 248 + j * 6, x + 76, 224 + j * 6);
      c.strokeStyle = '#163852';
      c.setLineDash([2, 1]);
      c.lineWidth = 1.5;
      c.stroke();
      c.setLineDash([]);
    }
    if (x % 304 === 0 || x === 76 || x === 1064) {
      box(x - 2, 198, 4, 26, '#0c2844');
      box(x - 7, 198, 14, 3, '#0b243e');
      poly('#101f36', x - 7, 187, x, 179, x + 7, 187);
      box(x - 5, 187, 10, 11, '#371f36');
      box(x - 4, 187, 8, 11, '#ffaf54');
      box(x - 2, 187, 4, 10, '#fff6b5');
      box(x - 7, 186, 14, 2, '#0a1d32');
      box(x, 187, 1, 11, '#785045');
      box(x, 176, 1, 7, '#0c1f32');
      glow(x, 192, 22, '#ff9f4b88');
      bg.lamps.push([x * 2, 384]);
    }
  }
  // 由错开的湿石砖、细小的石缝、碎草组成可滚动的战斗平台。
  bg.path = layer(1704, 108);
  box(0, 0, 1704, 108, '#040d1b');
  for (let row = 0; row < 6; row++) {
    for (let x = -32; x < 1704;) {
      const w = Math.floor(19 + r() * 42),
        y = row === 0 ? 0 : row * 10 - 4;
      box(x, y, w - 1, row ? 9 : 5, row ? pickStone() : r() < 0.45 ? '#37617a' : '#274964');
      function pickStone() {
        return ['#132b43', '#142b40', '#1c3448', '#102438'][Math.floor(r() * 4)];
      }
      box(x + 1, y, w - 3, 1, row ? '#325066' : '#87c6d5');
      for (let j = 0; j < 6; j++)
        box(x + r() * (w - 8), y + 1 + r() * (row ? 8 : 4), r() * 7, 1, j % 2 ? '#0a162651' : '#90bdd924');
      x += w;
    }
  }
  grad(0, 108, [
    [0, '#050e2100'],
    [0.26, '#050d20bc'],
    [0.62, '#050d1afa'],
    [1, '#040a17'],
  ]);
  bg.grass = layer(1704, 26);
  for (let i = 0; i < 410; i++) {
    const x = r() * 1704;
    for (let j = 0; j < 9; j++) {
      const k = x + r() * 13,
        h = r() ** 2 * 9;
      poly('#132d40', k - 1, 26, k, 26, k - 5 + r() * 10, 26 - h);
    }
  }
  bg.mist = layer(1024, 80);
  const fog = c.createImageData(1024, 80);
  for (let j = 0; j < 80; j++)
    for (let i = 0; i < 1024; i++) {
      const v = detail(i / 64, j / 14 + 6);
      fog.data.set(
        [160, 235, 247, Math.max(0, v - 0.29) * Math.sin((j / 80) * Math.PI) * 190],
        (j * 1024 + i) * 4,
      );
    }
  c.putImageData(fog, 0, 0);
  for (let j = 0; j < 95; j++) bg.motes.push([r() * 1500, r() * 336, r() * 11 + 5, r() * TAU]);
  return bg;
}
function dbDrawBg() {
  const B = dbBG,
    S = dbS,
    t = S.t,
    cx = S.camX;
  g.save();
  g.imageSmoothingEnabled = false;
  function paintLayer(img, x, y = 0) {
    g.drawImage(img, Math.round(x), Math.round(y), img.width * 2, img.height * 2);
  }
  function flow(img, x, y) {
    let a = ((x % 2048) + 2048) % 2048;
    paintLayer(img, -a, y);
    if (a > 768) paintLayer(img, 2048 - a, y);
  }
  paintLayer(B.sky, -cx * 0.045);
  flow(B.clouds, cx * 0.085 + t * 5, 0);
  paintLayer(B.forest, -cx * 0.16);
  // 试招的相机起点位于关卡中段，在该处为浮空技留出干净的月面。
  const scroll = S.practice ? Math.max(0, cx - 990) : cx;
  paintLayer(B.castle, -scroll * 0.102);
  g.globalAlpha = 0.82;
  paintLayer(B.trees, -scroll * 0.064);
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const x = 1100 - ((t * 31 + i * 19 + cx * 0.13 + 273) % 1550) + 18 * Math.sin(i * 3);
    const y = 209 + Math.sin(i * 2) * 24 + Math.sin(t + i) * 6 + Math.sin(t * 0.44) * 19,
      dy = Math.sin(t * 6 + i * 2) * 4 - 2;
    g.fillStyle = '#0c2641';
    g.beginPath();
    g.moveTo(x - 8, y + dy);
    g.quadraticCurveTo(x - 4, y - 4, x, y);
    g.quadraticCurveTo(x + 5, y - 4, x + 8, y + dy);
    g.quadraticCurveTo(x + 4, y - 1, x, y + 3);
    g.fill();
  }
  // 远景保留月面构图，近景绕地平线缩放，脚下的石砖与战斗坐标同步。
  const nearLayer = (img, offset, top = 0) => {
    g.drawImage(
      img,
      Math.round(-offset),
      DGY + (top - DGY) * zoom,
      img.width * 2 * zoom,
      img.height * 2 * zoom,
    );
  };
  nearLayer(B.graves, Math.min(cx * 0.595, B.graves.width * 2 * zoom - W));
  flow(B.mist, cx * 0.65 - t * 19, 370);
  nearLayer(B.rail, cx * 0.96);
  for (const [px, py] of B.lamps) {
    const x = px * zoom - cx * 0.96,
      y = DGY + (py - DGY) * zoom;
    if (x < -60 || x > 1340) continue;
    const glow = g.createRadialGradient(x, y, 1, x, y, zoom * (49 + 3 * Math.sin(t * 8 + x)));
    glow.addColorStop(0, '#ffed9ea8');
    glow.addColorStop(0.4, '#ff9c4836');
    glow.addColorStop(1, '#ff662200');
    g.fillStyle = glow;
    g.fillRect(x - 55, y - 55, 110, 110);
  }
  g.globalAlpha = 0.38;
  flow(B.mist, cx * 0.96 + t * 25, 409);
  g.globalAlpha = 1;
  nearLayer(B.grass, cx, 453);
  g.fillStyle = '#040a17';
  g.fillRect(0, DGY, W, H - DGY);
  nearLayer(B.path, cx, DGY);
  if (!S.practice && S.wave) {
    g.fillStyle = S.wave === 2 ? '#b32b573d' : '#553ac826';
    g.fillRect(0, 0, W, 505);
  }
  const edgeShade = g.createLinearGradient(0, 0, W, 0);
  for (const [d, col] of [
    [0, '#03071b9c'],
    [0.23, '#08163300'],
    [0.78, '#08163300'],
    [1, '#03071ba8'],
  ])
    edgeShade.addColorStop(d, col);
  g.fillStyle = edgeShade;
  g.fillRect(0, 0, W, H);
  for (const [u, v, w, k] of B.motes) {
    const x = ((u + 3000 - cx * 0.73 + Math.sin(t * 0.5 + k) * 20 + t * w * 0.64) % 1500) - 100,
      y = 500 - ((v + t * w) % 336);
    const a = 0.5 + 0.46 * Math.sin(k + t * 2);
    g.globalAlpha = a;
    const gold = k < 1.55 || S.wave === 2;
    if (w > 10) blob(g, x, y, 4, gold ? '#ff985637' : '#92eaff24');
    g.fillStyle = gold ? '#ffdf95' : '#c2fffa';
    g.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  g.restore();
}

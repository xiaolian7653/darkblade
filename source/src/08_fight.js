// 所有物理位置和攻击点均以原始像素为单位。只在绘制时放大。
// 关卡边界恒定，镜头只负责把世界坐标映射到屏幕。
const baseScale = 3.55,
  edge = DLEN / baseScale - 25;
const zoomLevels = [70, 80, 90, 100];
let zoomPercent = 80;
try {
  const saved = Number(localStorage.getItem('darkblade.camera.v1'));
  if (zoomLevels.includes(saved)) zoomPercent = saved;
} catch {}
let zoom = zoomPercent / 100,
  scale = baseScale * zoom;
function setZoom(delta) {
  const old = scale;
  zoomPercent = zoomLevels[clamp(zoomLevels.indexOf(zoomPercent) + delta, 0, zoomLevels.length - 1)];
  zoom = zoomPercent / 100;
  scale = baseScale * zoom;
  for (const scene of [dbS, savedGame]) {
    if (!scene) continue;
    // 保持角色在屏幕上的位置，切换试招场后也沿用新视野。
    scene.camX = clamp(scene.camX + scene.pl.x * (scale - old), 0, DLEN * zoom - W);
  }
  try {
    localStorage.setItem('darkblade.camera.v1', String(zoomPercent));
  } catch {}
}
const entry = [],
  damage = {},
  lengths = { 5: 5, 6: 6, 7: 9, 8: 6, 10: 5, 11: 4 };
for (const [a, v] of Object.entries(db.skills)) entry[v.id] = +a;
for (const row of db.damage) damage[row[0]] = row;
const follow = {
  35: 36,
  36: 37,
  37: 38,
  38: 39,
  40: 41,
  42: 43,
  44: 45,
  50: 51,
  59: 60,
  62: 63,
  64: 65,
  66: 67,
  68: 69,
  69: 70,
  76: 77,
  90: 91,
  93: 94,
  95: 96,
  98: 99,
  123: 78,
  89: 66,
};
for (let a = 78; a < 89; a++) follow[a] = a + 1;
const actionNames = [
  '前后夹斩',
  '空中刺突',
  '后方刺突',
  '突进斩',
  '突进刺突',
  '前方刺突',
  '空中连续斩',
  '空中蹴落',
  '全垒打斩',
  '下段回旋斩',
  '前进斩',
  '瞬移连斩',
  '受身',
  '踏倒',
  '降下蹴',
  '岚蹴',
  '扬砂',
  '后空翻斩',
  '半月斩',
  '踏刺',
  '追突斩',
  '急速落下',
  '回旋斩',
  '后方斩',
  '瞬间斩',
  '空中回旋',
  '蹴击连斩',
  '三连刺突',
  '蹴击强斩',
  '蚀月',
  '腹部贯通',
  '土龙斩',
  '连续斩',
  '伤攻击',
  '翻转攻击',
  '空中后击',
  '空中旋风',
  '回气',
  '起身蹴',
  '连续空中斩',
  '怒气爆发',
];
function moveName(a) {
  return (
    actionNames[db.skills[a]?.id] ||
    {
      0: '待机',
      1: '奔跑',
      2: '起跳',
      3: '落下',
      4: '落地',
      13: '冲刺',
      14: '空中冲刺',
      19: '受击',
      24: '倒地',
      25: '倒地',
      26: '起身',
      28: '眩晕',
      29: '格挡',
      32: '防御',
      120: '回气',
      121: '收势',
    }[a] ||
    (a <= 9 ? '地面斩 · ' + (a - 4) : a <= 12 ? '空中斩 · ' + (a - 9) : db.names[a] || '')
  );
}

function actor(x, team = 0, boss = false) {
  const hp = !team ? 1000 : boss ? 1850 : team === 2 ? 580 : 320;
  return {
    team,
    x,
    y: 0,
    f: team ? -1 : 1,
    boss,
    sc: boss ? 1.32 : team === 2 ? 1.13 : 1,
    wp: team ? (boss ? 18 : team === 2 ? 9 : 23) : weapon,
    hp,
    maxHp: hp,
    qi: 100,
    a: 0,
    i: 0,
    time: 0,
    mode: 'free',
    vx: 0,
    vy: 0,
    guardTap: 0,
    guardLock: 0,
    dizzy: 0,
    bleed: 0,
    bleedTick: 0,
    slow: 0,
    pin: null,
    woundInput: false,
    recoil: 0,
    reply: 0,
    stun: 0,
    flash: 0,
    inv: 0,
    cool: 0,
    cd: 0,
    dead: false,
    age: 0,
    hits: new Set(),
    swing: false,
    airUsed: false,
    plan: 0,
    wind: 0,
    windFrames: 0,
    rootPaid: 0,
    stride: 0,
    guardWindow: 0,
    rearm: 0,
    perfect: 0,
    facing: team ? -1 : 1,
    pivot: 0,
    settle: 0,
    ult: false,
  };
}
function dbStart(practice = false, demo = 0, pair = false, spar = false) {
  const old = dbS;
  clearButtons();
  dbBG ??= dbMkBg();
  const p = actor(practice ? 442 : bridgeX(15));
  const S = (dbS = {
    pl: p,
    ens: [],
    sub: 'play',
    practice,
    demo,
    pair: pair || [5, 6, 7].includes(demo),
    spar: spar || demo === 8,
    started: practice,
    drill: null,
    parries: 0,
    half: practice && old?.practice && old.half,
    solo: practice && old?.practice && old.solo,
    freeze: false,
    steps: 0,
    t: 0,
    time: 0,
    tap: { l: -4, r: -4 },
    dash: 0,
    down: 0,
    jump: 0,
    press: 0,
    wave: 0,
    reserves: [],
    nextEntry: 0,
    issued: 0,
    gateHistory: [],
    bossSignal: 0,
    kills: 0,
    best: 0,
    combo: 0,
    comboT: 0,
    orb: practice ? 3 : 1,
    shake: 0,
    stop: 0,
    moveT: 0,
    camX: practice ? p.x * scale - 558 : 0,
    wait: 0,
    mobile: old?.mobile ?? matchMedia('(pointer:coarse)').matches,
    fx: [],
    ghosts: [],
    labels: [],
    history: [],
    record: [],
    turn: 1,
    auto: 0,
  });
  if (!practice) {
    wave(0);
    return;
  }
  const e = actor(p.x + ([2].includes(demo) ? 72 : demo === 8 ? 49 : 40), 1);
  S.ens.push(e);
  if (S.pair) {
    const b = actor(p.x - 40, 2);
    b.f = 1;
    S.ens.push(b);
  }
  for (const q of S.ens) {
    q.hp = q.maxHp = 9999;
    q.cd = 0.35;
  }
  if (demo === 3) {
    e.y = -45;
    e.stun = 1.1;
    setClip(e, 20, 'hurt');
  }
  if (demo === 6)
    for (const q of S.ens) {
      q.y = -37;
      q.stun = 1.5;
      setClip(q, 20, 'hurt');
    }
}
// 第一关的 20 像素地图格投影到石桥。两个原有出生点在第 4、33 列。
// 其余墓位用于当前三波战斗的近身增援，坐标与镜头比例无关。
const bridgeX = (column) => 42 + (column + 0.5) * 10;
const burialSites = [
  45,
  bridgeX(4),
  132,
  178,
  224,
  bridgeX(23),
  326,
  bridgeX(33),
  430,
  482,
  535,
  584,
  636,
  686,
  742,
  795,
  850,
  903,
];
const patrols = [
  [1, 1, 1],
  [2, 1, 1, 1],
  [1, 2, 1, 2, 3],
];
const isEntering = (e) => e.mode === 'buried' || e.mode === 'rising' || e.mode === 'stepOut';
function wave(n) {
  const S = dbS;
  S.wave = n;
  S.wait = 0;
  S.nextEntry = 0;
  S.reserves = patrols[n].slice();
  S.pl.hp = Math.min(S.pl.maxHp, S.pl.hp + 240);
  S.pl.qi = 100;
  queueEntry(S, 0);
}
function chooseSite(S, boss) {
  const p = S.pl;
  const clear = (x) =>
    Math.abs(x - p.x) >= 60 && !S.ens.some((q) => Math.abs(q.x - x) < (q.boss || boss ? 53 : 37));
  if (!S.wave) {
    const fixed = [bridgeX(23), bridgeX(4), bridgeX(33)][S.issued];
    if (clear(fixed)) return fixed;
  }
  // 补位优先选在玩家两侧 60～160 单位，按附近守卫数交替包夹。
  const group = burialSites.filter((x) => clear(x) && Math.abs(x - p.x) <= 160);
  if (!group.length) return null;
  const guards = S.ens.filter((q) => !q.dead);
  const left = guards.filter((q) => q.x < p.x).length;
  const side = left * 2 === guards.length ? (S.issued % 2 ? -1 : 1) : left * 2 < guards.length ? -1 : 1;
  const score = (x) => {
    const d = Math.abs(x - p.x);
    return (
      Math.abs(d - (boss ? 139 : 108)) +
      (Math.sign(x - p.x) === side ? 0 : 80) +
      (S.gateHistory.includes(x) ? 55 : 0)
    );
  };
  return group.sort((a, b) => score(a) - score(b))[0];
}
function queueEntry(S, dt) {
  if (S.practice || !S.reserves.length) return;
  const boss = S.reserves[0] === 3;
  // 算上尚未出土的守卫，防止等待队列重复占用位置。
  const count = S.ens.filter((q) => !q.dead).length;
  if (count >= 3 || (boss && (S.kills !== 11 || S.ens.length > 0 || S.pl.ult))) return;
  S.nextEntry = Math.max(0, S.nextEntry - dt);
  if (S.nextEntry > 0) return;
  const x = chooseSite(S, boss);
  if (x === null) return; // 边角没有安全落点时，等守卫移开后重试
  const team = S.reserves.shift();
  const e = actor(x, boss ? 2 : team, boss);
  e.f = e.facing = Math.sign(S.pl.x - x) || -1;
  e.origin = x;
  e.spawnNo = ++S.issued;
  e.arrival = boss ? 16 : e.spawnNo % 2 ? 15 : 16;
  e.mode = 'buried';
  e.delay = boss ? 0.87 : 0.26;
  e.prep = e.delay;
  e.riseSeconds = boss ? 1.38 : e.arrival === 15 ? 0.76 : 0.91;
  S.ens.push(e);
  S.gateHistory = [x, ...S.gateHistory.slice(0, 2)];
  S.nextEntry = S.wave === 0 ? 0.48 : 0.69;
  if (boss) {
    S.bossSignal = 2.3;
    dbSfx('boss', e);
  }
}
function advanceEntry(e, dt) {
  const S = dbS;
  if (e.mode === 'stepOut') {
    e.delay -= dt;
    e.stride = -e.f * 96;
    moveX(e, e.stride * dt);
    nextFrame(e, dt);
    if (Math.abs(S.pl.x - e.x) >= 29 || e.delay <= 0) finishEntry(e);
    return;
  }
  if (e.mode === 'buried') {
    e.delay = Math.max(0, e.delay - dt);
    if (e.delay > 0) return;
    setClip(e, e.arrival, 'rising');
    if (S.started) playSample(13, 0.39, 0.77, e);
    return;
  }
  const length = db.cha[e.a].length;
  e.time += (dt * length) / e.riseSeconds;
  if (e.time < 1) return;
  e.time -= 1;
  if (e.i + 1 < length) {
    e.i++;
    if (S.started) soundFrame(e);
    const bracing = e.a === 15 ? 10 : 9;
    if (e.i === bracing && e.boss) {
      S.shake = 5;
    }
    return;
  }
  // 入场时允许穿过。收势后先重新面向玩家，留出反应时间。
  e.f = e.facing = Math.sign(S.pl.x - e.x) || e.f;
  if (Math.abs(S.pl.x - e.x) < 26) {
    e.delay = 0.32;
    setClip(e, 1, 'stepOut');
    return;
  }
  finishEntry(e);
}
function finishEntry(e) {
  e.f = e.facing = Math.sign(dbS.pl.x - e.x) || e.f;
  e.cd = e.boss ? 0.62 : 0.27;
  e.settle = 0.105;
  setClip(e, 0);
}
const frame = (e) => db.cha[e.a][e.i];
const air = (e) => e.y < -0.01 || e.vy < 0;
const living = () => dbS.ens.filter((e) => !e.dead && !isEntering(e));
function near(p, side = 0) {
  let best = null;
  for (const q of living()) {
    if (side && (q.x - p.x) * p.f * side < 0) continue;
    if (!best || Math.abs(q.x - p.x) < Math.abs(best.x - p.x)) best = q;
  }
  return best;
}
function target(p, q) {
  if (!q) return [0, 0, 0];
  const d = Math.abs(q.x - p.x),
    state = q.mode === 'down' ? 4 : air(q) ? (q.vy > 5 ? 5 : 2) : q.dizzy > 0 ? 3 : 1;
  return [d <= 60 ? 60 : d <= 150 ? 150 : d <= 250 ? 250 : 251, state, q.y - p.y];
}
function accept(t, r, i) {
  const [band, state, dy] = t,
    lim = r[i + (dy > 0 ? 4 : 3)];
  return (
    (r[i] === 251 || r[i] === band) &&
    (r[i + 1] === 9 || state === r[i + 1]) &&
    [6, 8].includes(r[i + 2]) &&
    (lim === 252 || Math.abs(dy) <= lim)
  );
}
function choose(p, src, key) {
  const front = target(p, near(p, 1)),
    back = target(p, near(p, -1));
  for (const r of db.rules) {
    if (r[1] !== key || r[2] !== src || !entry[r[13]]) continue;
    if (accept(front, r, 3) && accept(back, r, 8)) return entry[r[13]];
  }
}
function releasePin(p) {
  if (!p.pin) return;
  const q = p.pin;
  p.pin = null;
  if (q.mode === 'pinned') {
    q.mode = 'hurt';
    q.stun = 0.24;
  }
}
function setClip(e, a, mode = 'free') {
  // 攻击者被打断时立刻解除目标锁定。
  if (!e.team && e.pin && ![90, 91, 99].includes(a)) releasePin(e);
  if (mode !== 'guard' && a !== 0) e.perfect = 0;
  if (e.a === 1 && a === 0) e.settle = 0.095;
  if (a !== 1) e.stride = 0;
  if (!e.team && a !== e.a) e.woundInput = false;
  if (!e.team && mode !== 'guard') {
    e.guardLock = 0;
    if (a !== 0) e.reply = 0;
  }

  if (mode !== 'warn') {
    e.plan = 0;
    e.wind = 0;
  }
  e.rootPaid = 0;
  if (e.mode === 'attack' && mode === 'free') e.settle = 0.105;
  if (e.mode === 'hurt' && mode === 'free') e.settle = 0.105;
  if (mode !== 'free') e.settle = 0;
  e.a = a;
  e.i = 0;
  e.time = 0;
  e.mode = mode;
  soundFrame(e);
  e.hits.clear();
  e.swing = false;
  if (!e.team) {
    const aLog = dbS.history;
    aLog.push(a);
    if (aLog.length > 60) aLog.shift();
  }
  if (mode === 'attack' || mode === 'dash') enterFrame(e);
}
function pose(e, a) {
  if (e.a !== a || e.mode !== 'free') setClip(e, a);
}
function ghost(p) {
  const S = dbS;
  S.ghosts.push({ x: p.x, y: p.y, f: p.f, sc: p.sc, team: p.team, wp: p.wp, a: p.a, i: p.i, life: 0.135 });
}
function blink(p, x, y) {
  ghost(p);
  p.x = clamp(x, 24, edge);
  p.y = y;
  burst(p.x, p.y - 15, '#8aeaff', 7);
}
function moveX(e, dx, stopAt = 0) {
  if (stopAt) {
    for (const q of e.team ? [dbS.pl] : living()) {
      const d = (q.x - e.x) * Math.sign(dx);
      if (d <= 0 || Math.abs(q.y - e.y) > 65) continue;
      dx = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0, d - stopAt));
    }
  }
  e.x = clamp(e.x + dx, 24, edge);
}
function stepRoot(e, dx) {
  const gap = [74, 46, 59, 37].includes(e.a) ? 0 : e.a === 47 ? 33 : e.team ? 30 : 27;
  moveX(e, e.f * dx, dx > 0 ? gap : 0);
}
function enterFrame(e) {
  const S = dbS,
    { a, i } = e,
    fr = frame(e),
    [dx, dy] = fr.delta;
  // 大步位移已在前一帧逐步完成，帧切换时只结算剩余距离。
  if (e.ult) ghost(e);
  else {
    const rest = dx - e.rootPaid;
    if (Math.abs(rest) > 12) ghost(e);
    if (rest) stepRoot(e, rest);
    if (dy) e.y = clamp(e.y + dy, -100, 0);
  }
  e.rootPaid = 0;
  if (e.mode !== 'attack') return;
  // 刺入只锁定第一名有效目标，踢击和追击不会误伤路过的敌人。
  if (a === 90) {
    if (e.pin && !e.pin.dead && i % 2 === 0) hit(e, e.pin);
    return;
  }
  if (a === 99 || a === 91) {
    if (i === (a === 91 ? 1 : 0) && e.pin && !e.pin.dead && e.pin.mode === 'pinned') {
      const victim = e.pin;
      releasePin(e);
      hit(e, victim);
    }
    return;
  }
  if (a === 98 && (e.pin || i > 7)) return;
  const marks = fr.layers.filter(isHit);
  if (a === 40 && i === 0) moveX(e, 14 * e.f, 29);
  if (a === 52 && i === 4) {
    marks.push([0, 28, -16], [0, 48, -15]);
    burst(e.x + e.f * 30, -10, '#ffe4a2', 22);
  }
  if (!marks.length) {
    e.swing = false;
    return;
  }
  if (!e.swing || a === 47 || ([90, 95, 97].includes(a) && i % 4 === 0)) {
    e.hits.clear();
    e.swing = true;
    if (!fr.layers.some((t) => t[0] >= 280 && t[0] <= 316)) dbSfx('swing', e);
  }
  const candidates = e.team ? [S.pl] : a === 98 ? [near(e, 1)].filter(Boolean) : living();
  for (const q of candidates) {
    if (
      a === 98 &&
      (air(q) || q.mode === 'down' || q.mode === 'recover' || q.armor || Math.abs(q.x - e.x) > 60)
    )
      continue;
    if (e.hits.has(q) || q.dead) continue;
    const [rx, ry, w, h] = frame(q).rect;
    const x = (q.x - e.x) * e.f,
      y = q.y - e.y;
    const qx = x + (w ? (rx + w / 2) * q.f * e.f * q.sc : 0),
      qy = y + (h ? (ry + h / 2) * q.sc : -17);
    const mx = Math.max(15, w * 0.5 * q.sc) + 5,
      my = Math.max(16, h * 0.5 * q.sc) + 6;
    if (!marks.some(([, tx, ty]) => Math.abs(tx * e.sc - qx) <= mx && Math.abs(ty * e.sc - qy) <= my))
      continue;
    if (a === 34 && x * (i < 4 ? 1 : -1) < 0) continue;
    e.hits.add(q);
    if (q.inv > 0 || q.ult) continue;
    hit(e, q);
  }
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU),
      v = rand(28, 180);
    dbS.fx.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: rand(0.11, 0.31),
      color: i % 4 ? color : '#fff3d2',
    });
  }
}
function label(q, msg, c) {
  const x = q.x,
    y = q.y - 47 * q.sc;
  // 同一目标的连续伤害分行向上滚动。
  let top = y;
  for (let i = dbS.labels.length - 1; i >= 0; i--) {
    const v = dbS.labels[i];
    if (Math.abs(x - v.x) < 17 && v.y > top - 8) {
      v.y = top - 8;
      top = v.y;
    }
  }
  dbS.labels.push({ x, y, msg, c, life: 0.48 });
}
function defeat(q, dir) {
  if (q.dead) return;
  q.hp = 0;
  q.dead = true;
  q.age = 0;
  q.bleed = q.dizzy = q.stun = 0;
  dbS.kills++;
  q.vx = dir * 105;
  q.vy = -125;
  setClip(q, 24, 'dead');
  dbSfx('die', q);
}
function updateBleeding(q, dt) {
  if (!q.team || q.dead || q.bleed <= 0 || q.mode === 'pinned' || (dbS.pl.ult && dbS.pl.focus === q))
    return;
  q.bleed = q.bleed <= dt + 1e-7 ? 0 : q.bleed - dt;
  q.bleedTick -= dt;
  if (q.bleedTick > 1e-7 && q.bleed > 0) return;
  q.bleedTick += 0.45;
  const loss = Math.min(12, q.hp - (dbS.practice ? 1 : 0));
  if (loss <= 0) return;
  q.hp -= loss;
  label(q, '−' + loss, '#ff8991');
  burst(q.x, q.y - 17, '#ed3857', 4);
  if (!q.hp) defeat(q, Math.sign(q.x - dbS.pl.x) || 1);
}
function hit(e, q) {
  const S = dbS,
    p = S.pl,
    a = e.a,
    heavy = [91, 9, 12, 51, 57, 67, 71, 89, 94, 99, 117].includes(a);
  S.stop = e.ult ? 0.022 : heavy ? 0.055 : 0.025;
  S.shake = heavy ? 6 : 3;
  if (e.team) {
    if (p.ult) return;
    const guarding = p.mode === 'guard' && !air(p) && (e.x - p.x) * p.f >= 0;
    if (guarding && p.qi >= 6) {
      const perfect = p.guardWindow > 0;
      p.guardWindow = 0;
      p.perfect = 0;
      S.press = 0;
      S.intent = null;
      if (perfect) {
        S.parries++;
        p.perfect = 0.42;
        p.qi = Math.min(100, p.qi + 8);
      } else p.qi -= 6;
      scoreDefense(e, perfect ? 'perfect' : 'block');
      p.reply = 0.58;
      p.guardLock = 0.105;
      p.vx = -p.f * (perfect ? 8 : 29);
      S.stop = perfect ? 0.082 : 0.044;
      S.shake = 3;
      burst(p.x + p.f * 15, -21, '#65d8ff', 17);
      setClip(p, 29, 'guard');
      // 只中断本次接触的攻击者，背后的攻击仍要判断。
      e.plan = 0;
      e.armor = false;
      e.poise = 0;
      e.stun = perfect ? 0.68 : 0.37;
      e.cd = 0.68;
      e.vx = p.f * (perfect ? 52 : 30);
      e.recoil = 0.15;
      setClip(e, 19, 'hurt');
      S.orb = Math.min(3, S.orb + (perfect ? 0.66 : 0.33));
      if (perfect) burst(p.x + p.f * 16, -20, '#ffdf80', 15);
      label(p, perfect ? '精准格挡' : '格挡', perfect ? '#ffe4a1' : '#8eeaff');
      return;
    }
    scoreDefense(e, 'miss');
    if (guarding) {
      p.qi = 0;
      label(p, '破防', '#ff9956');
    }
    if (!S.practice) p.hp = Math.max(0, p.hp - (e.boss ? 138 : e.team === 2 ? 100 : 66));
    p.inv = 0.59;
    p.stun = guarding ? 0.48 : 0.23;
    p.vx = e.f * 85;
    p.guardTap = p.guardWindow = 0;
    p.recoil = 0.15;
    S.press = S.down = 0;
    S.intent = null;
    p.reply = 0;
    p.perfect = 0;
    S.combo = 0;
    p.flash = 0.12;
    setClip(p, 19, 'hurt');
    dbSfx('hurt', p);
    burst(p.x, p.y - 18, '#ff5458', 17);
    if (!p.hp) {
      S.sub = 'over';
      dbSfx('die');
    }
    return;
  }
  if (a === 90) {
    const loss = Math.min(q.hp - 1, Math.round((damage[90]?.[11] || 15) * 0.46));
    q.hp -= loss;
    q.flash = 0.085;
    q.recoil = 0.1;
    if (loss > 0) label(q, loss, '#ffcb98');
    S.best = Math.max(S.best, ++S.combo);
    S.comboT = 2.4;
    S.record.push([a, e.i, loss]);
    if (S.record.length > 80) S.record.shift();
    dbSfx('hit', q);
    burst(q.x - e.f * 5, q.y - 18, '#f68e56', 6);
    return;
  }
  if (a === 98) {
    p.pin = q;
    q.f = -p.f;
    q.vx = q.vy = q.plan = q.dizzy = 0;
    q.stun = 1;
    q.flash = 0.09;
    q.cd = 0.78;
    q.recoil = 0.14;
    setClip(q, 19, 'pinned');
    if (frame(p).layers.some((t) => t[0] === 281)) {
      if (AC && !volume.off && volume.fx && !document.hidden) impactBass(false);
    } else dbSfx('hit', q);
    burst(q.x - p.f * 7, -19, '#ff465d', 12);
    S.comboT = 2.4;
    return;
  }
  if (a === 91) q.slow = 2.4;
  if (a === 99) {
    q.bleed = 1.8;
    q.bleedTick = 0.45;
    q.poise = 0;
    q.armor = false;
  }
  const dmg = Math.round((damage[a]?.[11] ?? 140) * 0.46);
  const final = e.ult && a === 67;
  q.hp = Math.max(S.practice || (e.ult && !final) ? 1 : 0, q.hp - dmg);
  if (S.practice && q.hp === 1) q.hp = q.maxHp;
  // 守墓人每受到一轮连击会蓄力。挑空、格挡反击和必杀可打断。
  if (q.boss && q.hp > 0 && !e.ult && !air(q) && ![71, 52, 117, 94, 99, 91].includes(a) && q.dizzy <= 0) {
    q.poise = (q.poise || 0) + 1;
    if (q.poise >= 5 || q.armor) {
      if (!q.armor) {
        q.f = Math.sign(e.x - q.x) || q.f;
        q.armor = true;
        q.stun = 0;
        q.recoil = 0;
        q.vx = 0;
        prepareStrike(q, 42, 0.53);
      }
      burst(q.x + q.f * 12, -20, '#ffb351', 11);
      if (dmg) label(q, dmg, '#ffdd7d');
      dbSfx('guard');
      S.best = Math.max(S.best, ++S.combo);
      S.comboT = 2.4;
      S.record.push([a, e.i, dmg]);
      return;
    }
  } else if (q.boss) {
    q.armor = false;
    q.poise = 0;
  }
  q.flash = heavy ? 0.12 : 0.085;
  q.recoil = heavy ? 0.195 : 0.145;
  q.plan = 0;
  q.f = Math.sign(e.x - q.x) || -e.f;
  q.cd = 0.57;
  const stagger = a === 52 ? 1.3 : a === 6 || a === 7 || a === 8 ? 0.54 : heavy ? 0.48 : 0.42;
  q.stun = Math.max(q.stun, stagger);
  if (a === 52) q.dizzy = 1.3;
  const launch = a === 71 || a === 117 || a === 94;
  const smash = [9, 12, 56, 57, 63, 67, 89, 99, 91].includes(a);
  q.vx =
    (Math.sign(q.x - e.x) || e.f) * (smash ? (a === 99 ? 220 : 157) : e.ult || launch || a === 97 ? 0 : 43);
  if (a === 97 && e.y < -5) {
    q.vy = 0;
    q.y = e.y;
    q.stun = 0.34;
  } else if (launch) q.vy = -265;
  else if (smash) q.vy = q.y < 0 ? 240 : -113;
  else if (air(q) && !e.ult) q.vy = -44;
  if (e.ult) {
    q.vy = 0;
    q.vx = 0;
  }
  if (q.dizzy > 0 && a !== 52) {
    q.dizzy = 0;
    q.stun = stagger;
  }
  setClip(q, smash ? 24 : a === 52 ? 28 : launch || air(q) ? 20 : 19, smash ? 'down' : 'hurt');
  if (smash) {
    q.dizzy = 0;
    q.stun = a === 99 ? 0.81 : 0.65;
  }
  if (launch) q.dizzy = 0;
  dbSfx(heavy ? 'hit2' : 'hit', q);
  burst(q.x - e.f * 8, q.y - 17, heavy ? '#ffba55' : '#ff5446', heavy ? 22 : 13);
  if (dmg) label(q, dmg, heavy ? '#ffce7e' : '#fff6d8');
  S.best = Math.max(S.best, ++S.combo);
  S.comboT = 2.4;
  if (!e.ult && S.orb < 3) {
    S.orb = Math.min(3, S.orb + 0.19);
    if (S.orb === 3) dbSfx('orb');
  }
  S.record.push([a, e.i, dmg]);
  if (S.record.length > 80) S.record.shift();
  if (!q.hp) defeat(q, e.f);
}
function startMove(p, a, link = false) {
  const S = dbS;
  if (!link) {
    const cost = db.skills[a]?.stats[8] || 0;
    if (p.qi < cost) a = air(p) ? 10 : 5;
    else p.qi -= cost;
    S.moveName = moveName(a);
    S.moveT = a === 98 ? 1.38 : 0.87;
    if (a === 98) {
      S.down = 0;
      S.jump = 0;
    }
    if (a === 123) {
      p.ult = true;
      p.focus = near(p);
      p.vy = 0;
      S.orb = 0;
    }
    if ([49, 104].includes(a)) p.f *= -1;
    if ([10, 55, 97, 74, 56, 104].includes(a) && !link) p.vy = clamp(p.vy, -48, 40);
    if (a === 55 && near(p, 1)?.y < 0) {
      p.y = near(p, 1).y;
      p.vy = 0;
      ghost(p);
    }
    if ([62, 64, 66, 76].includes(a)) p.vy = 250;
    if ([34, 46, 72, 94].includes(a)) p.vy = 0;
  }
  const q = p.ult ? p.focus : near(p);
  if (p.ult && q && !q.dead) {
    S.moveT = 0.75;
    if (a >= 78 && a <= 89) {
      q.x = clamp(q.x, 62, edge - 45);
      const h = a === 78 ? 0 : -Math.min(65, 25 + 6 * (a - 79));
      q.y = h;
      q.vy = 0;
      q.vx = 0;
      q.stun = 0.55;
      if (a !== 78) setClip(q, 20, 'hurt');
      if (a > 78 && a % 2 === 0) p.f *= -1;
      blink(p, q.x - 32 * p.f, h);
      p.vy = 0;
    }
    if (a === 66) {
      p.vy = 310;
      q.vy = 310;
    }
    if (a === 67) {
      p.y = q.y = 0;
      q.vy = p.vy = 0;
    }
  } else if (q) {
    if ([68, 69, 70, 73, 94, 100].includes(a)) {
      if (a === 69) p.f *= -1;
      blink(p, q.x - p.f * (a === 94 ? 4 : 32), a === 73 ? q.y : p.y);
    }
  }
  if ([63, 65, 67, 39].includes(a)) {
    p.y = 0;
    p.vy = 0;
  }
  setClip(p, a, 'attack');
}
function attack(p, want = {}) {
  const S = dbS,
    front = near(p, 1),
    back = near(p, -1),
    close = (q) => q && Math.abs(q.x - p.x) <= 60;
  let a;

  if (want.counter && p.perfect > 0 && want.dir === p.f && p.qi >= (db.skills[40]?.stats[8] || 0)) a = 40;
  else if (want.down && S.orb >= 3 && p.qi >= 16 && near(p) && Math.abs(near(p).x - p.x) <= 250 && !air(p))
    a = 123;
  else if (want.counter && p.reply > 0 && p.qi >= (db.skills[52]?.stats[8] || 0)) {
    a = 52;
    p.reply = 0;
  } else if (p.mode === 'dash') a = air(p) ? 74 : choose(p, 13, -5) || 71;
  else if (air(p)) {
    if (want.down) a = choose(p, 3, -2) || 66;
    else if (close(front) && close(back)) a = 97;
    else a = choose(p, 3, -5) || 10;
  } else if (want.down) a = 58;
  else if (front?.dizzy > 0 && close(front)) a = 57;
  else if (front && air(front) && close(front)) a = 55;
  else a = choose(p, 0, -5) || 5;
  if (want.dir === p.f && air(p) && close(front) && !air(front) && !close(back) && !want.down) a = 74;
  if (a === 5 && !front && back && !want.dir) p.f *= -1;
  startMove(p, a);
}
function endMove(e) {
  const S = dbS,
    a = e.a;
  if (e.team) {
    scoreDefense(e, 'miss');
    e.armor = false;
    e.poise = 0;
    setClip(e, 0);
    e.cd = e.boss ? 0.54 : 1.15;
    return;
  }
  if (follow[a] && (a !== 98 || e.pin)) {
    startMove(e, follow[a], true);
    return;
  }
  if (e.ult) {
    e.ult = false;
    e.focus = null;
    S.shake = 9;
  }
  if ([34, 46, 72].includes(a)) {
    e.y = 0;
    e.vy = 0;
  }
  if ([12, 55, 97, 74, 94, 56, 104, 10, 11].includes(a) && e.y < 0) e.vy = Math.max(34, e.vy);
  e.cool = [9, 12, 97, 67].includes(a) ? 0.16 : 0.07;
  if (S.demo) {
    S.demo = 0;
    S.auto = 0;
  }
  setClip(e, air(e) ? 3 : 0);
}
function nextFrame(e, dt) {
  const a = e.a,
    mode = e.mode,
    clip = db.cha[a];
  let fps =
    mode === 'attack'
      ? e.team
        ? 15
        : e.ult
          ? 24
          : 21
      : mode === 'dash'
        ? 30
        : a === 0
          ? 11
          : a === 1
            ? e.team
              ? 12
              : 19
            : 18;
  if (mode === 'warn') return; // 蓄力只由准备时间推进，绝不提前读到命中帧。
  if (a === 1) fps *= clamp(Math.abs(e.stride) / (e.team ? 51 : 124), 0.42, e.team ? 1.6 : 1.2);
  e.time += dt * fps;
  const dx = clip[e.i + 1]?.delta[0] || 0;
  if (dx && !e.ult && (mode === 'attack' || mode === 'dash') && e.time < 1) {
    const phase = e.time * e.time * (3 - 2 * e.time);
    stepRoot(e, dx * phase - e.rootPaid);
    e.rootPaid = dx * phase;
  }
  if (e.time < 1) return;
  e.time -= 1;
  // 倒地片段的末帧可能只留头部挂点，直接衔接后续翻滚。
  if (a === 24 && e.i === clip.length - 2 && !clip[e.i + 1].layers.some((t) => t[0] === 51)) {
    setClip(e, 25, mode);
    return;
  }
  if (e.i + 1 < clip.length) {
    e.i++;
    soundFrame(e);
    if (mode === 'attack' || mode === 'dash') enterFrame(e);
  } else if (mode === 'attack' || mode === 'dash') endMove(e);
  else if (a === 119) setClip(e, 120, 'charge');
  else if (a === 29 && mode === 'guard') setClip(e, 32, 'guard');
  else if (a === 24) setClip(e, 25, mode);
  else if ([0, 1, 120].includes(a) || (a === 28 && e.dizzy > 0)) {
    e.i = 0;
    soundFrame(e);
  } else if (a === 4 || a === 26 || a === 121) setClip(e, 0);
}
function demoControls(S, p) {
  const n = S.demo;
  if (!n) return;
  if (n === 9 && p.a === 7 && p.i >= 3) p.woundInput = true;
  if (n === 8) {
    if (p.reply > 0 && p.guardLock <= 0) {
      S.press = 0.12;
      S.intent = { counter: true };
    }
    return;
  }
  if (!S.auto) {
    S.auto = 1;
    if (n === 2 || n === 7) S.dash = 0.15;
    if (n === 3 || n === 6) S.jump = 0.15;
    if ([1, 4, 5, 9].includes(n)) {
      S.press = 0.12;
      S.intent = { down: n === 4 };
    }
  }
  if ((n === 2 || n === 7) && p.mode === 'dash' && p.i >= 1) S.press = 0.15;
  if ((n === 3 || n === 6) && p.mode === 'free' && p.y < -22) S.press = 0.15;
  if (n === 2 && p.a === 71 && p.i >= 3) S.press = 0.26;
}
function player(dt) {
  const S = dbS,
    p = S.pl;
  demoControls(S, p);
  let dir = direction(),
    intent = S.press > 0 ? S.intent || {} : { down: K.g, up: K.u, guard: K.h, dir };
  const block = K.h || p.guardTap > 0 || (S.demo === 8 && p.a !== 52);
  // 按住攻击时格挡优先，反击需要新的攻击输入。
  const fire =
    !S.drill && (S.press > 0 || (K.a && !block) || ([1, 3, 9].includes(S.demo) && p.mode === 'attack'));
  function consume() {
    S.press = 0;
    S.intent = null;
  }
  if (S.drill) {
    dir = 0;
    S.press = S.jump = S.dash = S.down = 0;
    S.intent = null;
  }
  if (p.mode === 'hurt' || p.mode === 'down') return;
  if (p.mode === 'attack' && p.a === 98 && p.pin && S.dash > 0 && S.dashDir !== p.f) S.dash = 0;
  if (p.mode === 'guard' && p.guardLock > 0) return;
  if (
    p.mode === 'guard' &&
    p.reply > 0 &&
    dir !== -p.f &&
    near(p, 1) &&
    S.press > 0 &&
    S.intent?.counter &&
    p.qi >= (db.skills[52]?.stats[8] || 0)
  ) {
    consume();
    p.guardTap = 0;
    const riposte =
      p.perfect > 0 && (dir === p.f || intent.dir === p.f) && p.qi >= (db.skills[40]?.stats[8] || 0);
    startMove(p, riposte ? 40 : 52);
    return;
  }
  const cancel =
    p.mode === 'attack' &&
    !air(p) &&
    ((lengths[p.a] && p.i >= lengths[p.a]) || (p.a === 9 && p.i >= 4) || (p.a === 52 && p.i >= 5));
  if (S.dash > 0 && p.cd <= 0 && p.qi >= 5 && (cancel || !['dash', 'attack'].includes(p.mode))) {
    S.dash = 0;
    p.qi -= 5;
    p.f = dir || S.dashDir || p.f;
    p.inv = Math.max(p.inv, 0.19);
    p.cd = 0.37;
    p.guardTap = 0;
    p.vx = 0;
    setClip(p, air(p) ? 14 : 13, 'dash');
    return;
  }
  if (p.mode === 'guard' && !block) setClip(p, 0);
  if (p.reply > 0 && (dir === -p.f || !near(p, 1))) p.reply = p.perfect = 0;
  if (block && !air(p) && (cancel || !['attack', 'dash'].includes(p.mode))) {
    if (dir && dir !== p.f) {
      p.f = dir;
      p.reply = p.perfect = 0;
    }
    if (p.mode !== 'guard') setClip(p, 32, 'guard');
    return;
  }
  if (p.mode === 'attack') {
    if (p.a === 98 && p.pin && S.dash > 0 && S.dashDir === p.f) {
      S.dash = 0;
      if (p.qi >= (db.skills[90]?.stats[8] || 0)) {
        consume();
        startMove(p, 90);
        return;
      }
    }
    if (p.a >= 6 && p.a <= 8 && (S.down > 0 || K.g)) p.woundInput = true;
    if (p.a === 71 && p.i >= 3 && fire && near(p, 1)?.y < 0) {
      consume();
      startMove(p, 55);
      return;
    }
    const link = lengths[p.a];
    if (link && p.i >= link) {
      let extra = 0;
      if (p.a >= 6 && p.a <= 8) {
        if (S.jump > 0) extra = choose(p, p.a, -1);
        else if (p.woundInput) {
          const victim = near(p, 1);
          if (
            victim &&
            !air(victim) &&
            !victim.armor &&
            !['down', 'recover'].includes(victim.mode) &&
            Math.abs(victim.x - p.x) <= 60 &&
            p.qi >= (db.skills[98]?.stats[8] || 0)
          )
            extra = choose(p, p.a, -2) || 98;
        } else if (intent.dir === -p.f && fire) extra = choose(p, p.a, -3);
      }
      if (extra || fire) {
        S.jump = 0;
        S.down = 0;
        consume();
        startMove(p, extra || p.a + 1);
        return;
      }
    }
    return;
  }
  if (p.mode === 'dash') {
    if (p.i >= 1 && fire) {
      consume();
      attack(p, intent);
    }
    return;
  }
  if (S.jump > 0 && !air(p) && p.mode !== 'guard') {
    S.jump = 0;
    p.vy = -260;
    p.airUsed = false;
    pose(p, 2);
    dbSfx('jump', p);
  }
  if (p.cool <= 0 && fire && (!air(p) || !p.airUsed)) {
    if (dir && p.mode === 'free' && !air(p)) p.f = dir;
    if (air(p)) p.airUsed = true;
    consume();
    attack(p, intent);
    return;
  }
  if (air(p)) {
    if (S.down > 0 && !fire) {
      S.down = 0;
      p.vy = 380;
      pose(p, 75);
    }
    if (dir) {
      p.f = dir;
      moveX(p, dir * 97 * dt);
    }
    if (p.a !== 75) pose(p, p.vy < 0 ? 2 : 3);
    return;
  }
  if (K.g && !S.drill) {
    if (p.mode !== 'charge') setClip(p, 119, 'charge');
    p.qi = Math.min(100, p.qi + dt * 46);
    return;
  }
  if (dir) {
    p.f = dir;
    const reverse = p.stride * dir < 0;
    p.stride = lerp(reverse ? 0 : p.stride, dir * 124, 1 - Math.exp(-dt * 37));
    moveX(p, p.stride * dt, 21);
    pose(p, 1);
  } else {
    if (p.a === 1 && Math.abs(p.stride) > 6) {
      p.stride *= Math.exp(-dt * 43);
      moveX(p, p.stride * dt, 21);
      return;
    }
    p.stride = 0;
    if (p.mode === 'charge') setClip(p, 121);
    else if (![4, 121].includes(p.a)) pose(p, 0);
  }
}
// 试炼只计一次真实接触，每击允许一次完美判定。演示、普通陪练和实战共用格挡逻辑。
const defensePattern = [
  [5, 0.61],
  [8, 0.46],
  [9, 0.72],
  [6, 0.4],
  [5, 0.53],
];
function startDefense() {
  dbStart(true, 0, false, true);
  const S = dbS;
  S.half = false;
  S.solo = false;
  S.ens[0].cd = 0.72;
  S.drill = { results: [], open: false, points: 0 };
}
function scoreDefense(e, result) {
  const drill = dbS.drill;
  if (!drill?.open || !e.team) return;
  drill.open = false;
  drill.results.push(result);
  drill.points += result === 'perfect' ? 2 : result === 'block' ? 1 : 0;
}
function prepareStrike(e, action, duration) {
  const clip = db.cha[action];
  const first = clip.findIndex((f) => f.layers.some(isHit));
  if (first < 1) throw Error('Missing wind-up for ' + action);
  e.wind = e.plan = duration;
  e.windFrames = first;
  e.stride = 0;
  setClip(e, action, 'warn');
  if (dbS.drill) dbS.drill.open = true;
  dbSfx('warn', e);
}
function windUp(e, p, dt) {
  e.plan = Math.max(0, e.plan - dt * (e.slow > 0 ? 0.7 : 1));
  const progress = 1 - e.plan / e.wind;
  // 前段跟踪，出刀前锁向。玩家可以从攻击范围脱身。
  if (progress < 0.55) {
    e.f = Math.sign(p.x - e.x) || e.f;
    if (Math.abs(p.x - e.x) > 38) moveX(e, e.f * dt * 35, 38);
  }
  // 跳劈的腾空帧只在最后 0.18 秒出现，蓄力时保持脚掌着地。
  const lift = e.a === 9 && e.windFrames === 3;
  const frameNo = lift
    ? e.plan > 0.18
      ? (e.wind - e.plan) / (e.wind - 0.18)
      : 1 + 2 * (1 - e.plan / 0.18)
    : progress * e.windFrames;
  e.i = Math.min(e.windFrames - 1, Math.floor(frameNo));
  e.time = frameNo - e.i;
  if (e.plan <= 0) {
    e.mode = 'attack';
    e.i = e.windFrames;
    e.time = 0;
    soundFrame(e);
    enterFrame(e);
  }
}
// 只加快接敌，保留后撤速度、近身蓄力和试炼节奏。
const chaseMultiplier = 1.2;
function ai(e, dt) {
  const S = dbS,
    p = S.pl;
  if (
    e.dead ||
    e.mode === 'attack' ||
    e.mode === 'pinned' ||
    e.mode === 'recover' ||
    e.stun > 0 ||
    e.dizzy > 0 ||
    e.mode === 'hurt' ||
    e.mode === 'down' ||
    !S.started ||
    (S.practice && !S.spar)
  )
    return;
  if (e.mode === 'warn') {
    windUp(e, p, dt);
    return;
  }
  const d = Math.abs(p.x - e.x);
  e.f = Math.sign(p.x - e.x) || e.f;
  if (S.drill?.results.length === defensePattern.length) {
    pose(e, 0);
    return;
  }
  if (d < 56 && e.cd <= 0 && !living().some((q) => q !== e && q.mode === 'warn')) {
    const step = S.drill && defensePattern[S.drill.results.length];
    const attack = step?.[0] ?? (e.boss ? pick([5, 7, 71, 42]) : e.team === 2 ? 8 : 5);
    prepareStrike(e, attack, step?.[1] ?? (e.boss ? 0.39 : e.team === 2 ? 0.56 : 0.44));
    return;
  }
  const speed = (e.boss ? 66 : e.team === 2 ? 36 : 51) * (e.slow > 0 ? 0.48 : 1);
  const crowded = living().some(
    (q) => q !== e && (q.x - e.x) * e.f > 0 && (q.x - e.x) * e.f < 26 && Math.abs(p.x - q.x) > 28,
  );
  const goal = crowded ? 0 : d > 42 ? e.f * speed * chaseMultiplier : d < 29 ? -e.f * speed * 0.62 : 0;
  e.stride = lerp(e.stride, goal, 1 - Math.exp(-dt * 21));
  if (Math.abs(e.stride) > 5) {
    const x = e.x;
    moveX(e, e.stride * dt, 30);
    if (x !== e.x) {
      pose(e, 1);
      return;
    }
  }
  pose(e, 0);
}
function body(e, dt) {
  for (const k of [
    'inv',
    'stun',
    'cool',
    'cd',
    'flash',
    'reply',
    'dizzy',
    'guardTap',
    'guardLock',
    'recoil',
    'slow',
    'rearm',
    'guardWindow',
    'perfect',
    'pivot',
    'settle',
  ])
    if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.facing !== e.f) {
    e.facing = e.f;
    e.pivot = 0.105;
  }
  updateBleeding(e, dt);
  if (e.mode === 'pinned' && dbS.pl.pin === e) {
    e.stun = Math.max(0.1, (db.cha[dbS.pl.a].length - dbS.pl.i) / 21);
    e.vx = e.vy = 0;
    const wanted = dbS.pl.x + dbS.pl.f * 34;
    e.x = clamp(lerp(e.x, wanted, 1 - Math.exp(-dt * 25)), 24, edge);
    nextFrame(e, dt);
    return;
  }
  if (e.dead) e.age += dt;
  const locked =
    e.mode === 'attack' && ((e.ult && e.a !== 66) || [34, 35, 36, 37, 38, 46, 72, 94, 97].includes(e.a));
  const hang = e.mode === 'attack' && [10, 11, 12, 55, 56, 73, 74, 104].includes(e.a);
  const held =
    (dbS.pl.ult && dbS.pl.focus === e && dbS.pl.a !== 66) || (dbS.pl.a === 97 && e.team && e.stun > 0);
  const dummyFloat =
    dbS.practice && [3, 6].includes(dbS.demo) && e.team && e.mode === 'hurt' && e.stun > 0.45;
  if (!locked && !held && !dummyFloat && air(e)) {
    e.vy += dt * (hang ? 155 : 575);
    e.y += e.vy * dt * (hang ? 0.33 : 1);
    if (e.y >= 0) {
      e.y = e.vy = 0;
      e.airUsed = false;
      if (!e.team && e.mode === 'free') {
        setClip(e, 4);
      }
    }
  }
  if (e.vx) {
    moveX(e, e.vx * dt);
    e.vx *= Math.exp(-5 * dt);
  }
  if ((e.mode === 'hurt' || e.mode === 'down') && e.stun <= 0 && !held && !air(e)) {
    if (e.mode === 'down') setClip(e, 26, 'recover');
    else setClip(e, 0);
    e.vx = 0;
  }
  nextFrame(e, dt);
}
function dbUpdate(step) {
  const S = dbS;
  if (!S.freeze) return simulate(step);
  if (!S.steps) return;
  // 无论显示帧率如何，一次 X 都运行到下一张动作姿势，略过顿帧。
  for (let i = 0; i < 20 && S.steps; i++) simulate(step);
  S.steps = 0;
}
function simulate(step) {
  const S = dbS,
    p = S.pl;
  if (S.sub !== 'play') return;
  if (S.freeze && !S.steps) return;
  const dt = step * (S.half && !S.freeze ? 0.4 : 1);
  if (S.stop > 0 && !S.freeze) {
    S.stop -= dt;
    return;
  }
  const prev = p.i,
    pa = p.a;
  S.t += dt;
  S.shake *= Math.exp(-dt * 19);
  if (S.started) {
    S.time += dt;
  }
  for (const k of ['dash', 'press', 'jump', 'down', 'moveT', 'comboT']) S[k] = Math.max(0, S[k] - dt);
  if (S.comboT <= 0) S.combo = 0;
  p.qi = Math.min(100, p.qi + dt * (p.mode === 'attack' ? 3 : p.mode === 'guard' ? 2 : 13));
  player(dt);
  body(p, dt);
  if (S.started) queueEntry(S, dt);
  S.bossSignal = Math.max(0, S.bossSignal - dt);
  for (const e of S.ens) {
    if (isEntering(e)) {
      if (S.started) advanceEntry(e, dt);
      continue;
    }
    ai(e, dt);
    body(e, dt);
  }
  S.ens = S.ens.filter((e) => e.age < 0.82);
  if (S.freeze && (p.i !== prev || p.a !== pa)) {
    S.steps = 0;
    S.stop = 0;
  }
  for (const ar of [S.fx, S.labels, S.ghosts])
    for (let j = ar.length - 1; j >= 0; j--) {
      const a = ar[j];
      a.life -= dt;
      if (a.vx !== undefined) {
        a.x += dt * a.vx;
        a.y += dt * a.vy;
        a.vy += dt * 310;
      }
      if (a.msg) a.y -= dt * 28;
      if (a.life <= 0) ar.splice(j, 1);
    }
  const focus = near(p),
    lead = focus ? clamp((focus.x - p.x) * scale * 0.37, -168, 168) : p.f * 74;
  S.camX = lerp(S.camX, clamp(p.x * scale - W / 2 + lead, 0, DLEN * zoom - W), 1 - Math.exp(-dt * 7));
  if (!S.practice && !S.reserves.length && !S.ens.some((e) => !e.dead) && S.sub === 'play') {
    S.wait += dt;
    if (S.wait > 1.2) {
      if (S.wave === 2) {
        S.sub = 'win';
      } else {
        wave(S.wave + 1);
        dbSfx('wave');
      }
    }
  }
}

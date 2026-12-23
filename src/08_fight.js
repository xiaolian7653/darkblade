// 所有物理位置和攻击点均以原始像素为单位。只在绘制时放大。
const scale = 3.55,
  edge = DLEN / scale - 25;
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
  '伤击',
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
      28: '防御',
      29: '防御',
      31: '格挡',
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
    guard: 0,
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
    ult: false,
  };
}
function dbStart(practice = false, demo = 0, pair = false, spar = false) {
  const old = dbS;
  clearButtons();
  dbBG ??= dbMkBg();
  const p = actor(practice ? 442 : 113);
  const S = (dbS = {
    pl: p,
    ens: [],
    sub: 'play',
    practice,
    demo,
    pair: pair || [5, 6, 7].includes(demo),
    spar: spar || demo === 8,
    started: practice,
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
function wave(n) {
  const S = dbS,
    p = S.pl;
  S.wave = n;
  S.wait = 0;
  const layout = [
    [
      [93, 1],
      [183, 1],
      [313, 1],
    ],
    [
      [-125, 1],
      [121, 2],
      [207, 1],
      [-238, 1],
    ],
    [
      [144, 2, true],
      [-136, 1],
      [246, 1],
      [-246, 2],
      [335, 1],
    ],
  ][n];
  S.ens = layout.map(([d, tm, boss], i) => {
    let x = p.x + d;
    if (x < 24 || x > edge) x = p.x - d;
    const q = actor(clamp(x, 24, edge), tm, boss);
    q.cd = 0.65 + i * 0.34;
    q.f = Math.sign(p.x - q.x) || 1;
    return q;
  });
  p.hp = Math.min(p.maxHp, p.hp + 240);
  p.qi = 100;
}
const frame = (e) => db.cha[e.a][e.i];
const air = (e) => e.y < -0.01 || e.vy < 0;
const living = () => dbS.ens.filter((e) => !e.dead);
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
function setClip(e, a, mode = 'free') {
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
function enterFrame(e) {
  const S = dbS,
    { a, i } = e,
    fr = frame(e),
    [dx, dy] = fr.delta;
  if (Math.abs(dx) > 12 || e.ult) ghost(e);
  if (!e.ult) {
    const gap = [74, 46, 59, 37].includes(a) ? 0 : a === 47 ? 33 : e.team ? 30 : 27;
    if (dx) moveX(e, e.f * dx, dx > 0 ? gap : 0);
    if (dy) e.y = clamp(e.y + dy, -100, 0);
  }
  if (e.mode !== 'attack') return;
  const marks = fr.layers.filter(isHit);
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
  for (const q of e.team ? [S.pl] : living()) {
    if (e.hits.has(q) || q.inv > 0 || q.dead) continue;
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
function hit(e, q) {
  const S = dbS,
    p = S.pl,
    a = e.a,
    heavy = [9, 12, 51, 57, 67, 71, 89, 94, 117].includes(a);
  S.stop = e.ult ? 0.026 : heavy ? 0.067 : 0.038;
  S.shake = heavy ? 6 : 3;
  if (e.team) {
    if (p.ult) return;
    if ([28, 29, 31].includes(p.a) && (e.x - p.x) * p.f >= 0 && p.qi >= 6) {
      p.qi -= 6;
      p.reply = 0.55;
      p.inv = 0.18;
      burst(p.x + p.f * 15, -20, '#65d8ff', 17);
      setClip(p, 31, 'guard');
      S.orb = Math.min(3, S.orb + 0.33);
      label(p, '格挡', '#8eeaff');
      return;
    }
    if (!S.practice) p.hp = Math.max(0, p.hp - (e.boss ? 138 : e.team === 2 ? 100 : 66));
    p.inv = 0.59;
    p.stun = 0.23;
    p.vx = e.f * 85;
    p.guard = 0;
    p.reply = 0;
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
  const dmg = Math.round((damage[a]?.[11] ?? 140) * 0.46);
  const final = e.ult && a === 67;
  q.hp = Math.max(S.practice || (e.ult && !final) ? 1 : 0, q.hp - dmg);
  if (S.practice && q.hp === 1) q.hp = q.maxHp;
  // 守墓人每受到一轮连击会蓄力。挑空、格挡反击和必杀可打断。
  if (q.boss && q.hp > 0 && !e.ult && !air(q) && ![71, 52, 117, 94].includes(a)) {
    q.poise = (q.poise || 0) + 1;
    if (q.poise >= 5 || q.armor) {
      if (!q.armor) {
        q.f = Math.sign(e.x - q.x) || q.f;
        q.armor = true;
        q.plan = 0.56;
        q.vx = 0;
        setClip(q, 28, 'warn');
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
  q.flash = 0.085;
  q.cd = 0.57;
  q.stun = a === 52 ? 1.3 : 0.38;
  if (a === 52) q.dizzy = 1.3;
  const launch = a === 71 || a === 117 || a === 94;
  const smash = [9, 12, 56, 57, 63, 67, 89].includes(a);
  q.vx = (Math.sign(q.x - e.x) || e.f) * (smash ? 157 : e.ult || launch || a === 97 ? 0 : 31);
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
  setClip(q, smash ? 24 : launch || air(q) ? 20 : 19, smash ? 'down' : 'hurt');
  if (smash) q.stun = 0.57;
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
  if (!q.hp) {
    q.dead = true;
    q.age = 0;
    S.kills++;
    q.vx = e.f * 105;
    q.vy = -125;
    setClip(q, 24, 'dead');
    dbSfx('die');
  }
}

function startMove(p, a, link = false) {
  const S = dbS;
  if (!link) {
    const cost = db.skills[a]?.stats[8] || 0;
    if (p.qi < cost) a = air(p) ? 10 : 5;
    else p.qi -= cost;
    S.moveName = moveName(a);
    S.moveT = 0.87;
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
  const src = p.a;
  if (want.down && S.orb >= 3 && p.qi >= 16 && near(p) && Math.abs(near(p).x - p.x) <= 250 && !air(p))
    a = 123;
  else if (p.reply > 0) {
    a = 52;
    p.reply = 0;
  } else if (p.mode === 'dash') a = air(p) ? 74 : choose(p, 13, -5) || 71;
  else if (p.mode === 'guard') a = choose(p, 29, -5) || 58;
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
    e.armor = false;
    e.poise = 0;
    setClip(e, 0);
    e.cd = e.boss ? 0.54 : 1.15;
    return;
  }
  if (follow[a]) {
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
  e.time += dt * fps;
  if (e.time < 1) return;
  e.time -= 1;
  if (e.i + 1 < clip.length) {
    e.i++;
    soundFrame(e);
    if (mode === 'attack' || mode === 'dash') enterFrame(e);
  } else if (mode === 'attack' || mode === 'dash') endMove(e);
  else if (a === 119) setClip(e, 120, 'charge');
  else if (a === 28 && mode === 'guard') setClip(e, 29, 'guard');
  else if (a === 31) setClip(e, 29, 'guard');
  else if (a === 24) setClip(e, 25, mode);
  else if ([0, 1, 29, 120].includes(a)) e.i = 0;
  else if (a === 4 || a === 26 || a === 121) setClip(e, 0);
}
function demoControls(S, p) {
  const n = S.demo;
  if (!n) return;
  if (n === 8) {
    if (p.reply > 0) S.press = 0.12;
    return;
  }
  if (!S.auto) {
    S.auto = 1;
    if (n === 2 || n === 7) S.dash = 0.15;
    if (n === 3 || n === 6) S.jump = 0.15;
    if ([1, 4, 5].includes(n)) {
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
  const fire = S.press > 0 || K.a || ((S.demo === 1 || S.demo === 3) && p.mode === 'attack');
  const block = K.h || S.demo === 8;
  function consume() {
    S.press = 0;
    S.intent = null;
  }
  if (p.mode === 'hurt' || p.mode === 'down') return;
  if (p.mode === 'guard' && p.reply > 0 && fire) {
    consume();
    startMove(p, 52);
    p.reply = 0;
    return;
  }
  if (p.mode === 'attack' && block && !fire && p.i >= (lengths[p.a] ?? 999) && !air(p)) {
    setClip(p, 28, 'guard');
    return;
  }
  if (p.mode === 'attack') {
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
        else if (S.down > 0) extra = choose(p, p.a, -2);
        else if (intent.dir === -p.f && fire) extra = choose(p, p.a, -3);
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
  if (S.dash > 0 && p.cd <= 0 && p.qi >= 5) {
    S.dash = 0;
    p.qi -= 5;
    p.f = dir || p.f;
    p.inv = 0.19;
    p.cd = 0.37;
    if (!air(p)) dbSfx('dash', p);
    setClip(p, air(p) ? 14 : 13, 'dash');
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
  if (block) {
    if (p.mode !== 'guard') {
      if (dir) p.f = dir;
      setClip(p, 28, 'guard');
    }
    return;
  }
  if (K.g) {
    if (p.mode !== 'charge') setClip(p, 119, 'charge');
    p.qi = Math.min(100, p.qi + dt * 46);
    return;
  }
  if (dir) {
    p.f = dir;
    moveX(p, dir * 124 * dt, 21);
    pose(p, 1);
  } else if (p.mode === 'charge') setClip(p, 121);
  else if (![4, 121].includes(p.a)) pose(p, 0);
}
function ai(e, dt) {
  const S = dbS,
    p = S.pl;
  if (
    e.dead ||
    e.mode === 'attack' ||
    e.mode === 'hurt' ||
    e.mode === 'down' ||
    !S.started ||
    (S.practice && !S.spar)
  )
    return;
  if (e.mode === 'warn') {
    e.plan -= dt;
    if (e.plan <= 0)
      setClip(e, e.armor ? 42 : e.boss ? pick([5, 7, 71, 42]) : e.team === 2 ? 8 : 5, 'attack');
    return;
  }
  const d = Math.abs(p.x - e.x);
  e.f = Math.sign(p.x - e.x) || e.f;
  if (d < 60 && e.cd <= 0 && !living().some((q) => q !== e && q.mode === 'warn')) {
    dbSfx('warn', e);
    e.plan = e.boss ? 0.33 : 0.48;
    setClip(e, 28, 'warn');
    return;
  }
  if (d > 44) {
    const speed = e.boss ? 66 : e.team === 2 ? 36 : 51;
    if (
      !living().some(
        (q) => q !== e && (q.x - e.x) * e.f > 0 && (q.x - e.x) * e.f < 26 && Math.abs(p.x - q.x) > 28,
      )
    ) {
      moveX(e, speed * dt * e.f, 33);
      pose(e, 1);
      return;
    }
  }
  pose(e, 0);
}
function body(e, dt) {
  for (const k of ['inv', 'stun', 'cool', 'cd', 'flash', 'reply', 'dizzy'])
    if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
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
    setClip(e, e.mode === 'down' ? 26 : 0);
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
  for (const e of S.ens) {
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
  S.camX = lerp(S.camX, clamp(p.x * scale - W / 2 + lead, 0, DLEN - W), 1 - Math.exp(-dt * 7));
  if (!living().length && !S.practice) {
    S.wait += dt;
    if (S.wait > 1.2) {
      if (S.wave === 2) {
        S.sub = 'win';
      } else {
        wave(S.wave + 1);
        dbSfx(S.wave === 2 ? 'boss' : 'wave');
      }
    }
  }
}

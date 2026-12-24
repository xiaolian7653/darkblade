function drawBody(e, alpha = 1, solo = false) {
  const S = dbS,
    sc = solo ? 7.4 : scale,
    x = solo ? 640 : e.x * scale - S.camX,
    y = solo ? 491 + e.y * 1.8 : DGY + e.y * scale;
  g.save();
  g.globalAlpha = alpha;
  g.translate(Math.round(x), Math.round(y));
  g.scale(sc * e.f * e.sc, sc * e.sc);
  if (!S.freeze && e.mode) {
    if (e.mode === 'warn' && e.a === 9 && e.i >= 1 && db.images) {
      const phase = clamp(1 - e.plan / 0.18, 0, 1);
      g.translate(0, 10 - 13 * 4 * phase * (1 - phase));
    }
    // 脚下为支点，收招时回落、转身时先屈膝，碰撞范围不受绘制过渡影响。
    const pivot = Math.sin(Math.PI * clamp(e.pivot / 0.105, 0, 1));
    const settle = clamp(e.settle / 0.105, 0, 1);
    const sway = e.mode === 'warn' ? Math.sin(Math.PI * (1 - e.plan / e.wind)) : 0;
    const wait = e.mode === 'guard' && e.a === 32 ? Math.sin(S.t * 4) * 0.012 : 0;
    const crouch = pivot * 0.061 + settle * 0.046 + sway * 0.043 + wait;
    g.scale(1 - crouch * 0.28, 1 - crouch);
    g.rotate(0.046 * settle - 0.052 * sway);
    if (e.dizzy > 0) g.rotate(Math.sin(S.t * 12) * 0.075);
  }
  if (e.recoil > 0 && (e.mode === 'hurt' || e.mode === 'pinned')) {
    const k = clamp(e.recoil / 0.15, 0, 1);
    g.translate(-2.8 * k, 0);
    g.rotate(-0.13 * k);
  }
  if (e.flash > 0 && !solo) {
    g.shadowColor = e.team ? '#ffdf97' : '#ff554e';
    g.shadowBlur = 10 * DPR;
  }
  layers(e, frame(e), 1, solo);
  g.restore();
}
function fighter(e) {
  const S = dbS,
    x = e.x * scale - S.camX,
    y = DGY + e.y * scale;
  if (x < -350 || x > W + 350) return;
  const alpha = clamp((0.82 - e.age) * 2, 0, 1);
  g.save();
  g.fillStyle = '#03172288';
  g.beginPath();
  g.ellipse(x, DGY + 1, (51 + e.y * 0.38) * e.sc * zoom, 6 * zoom, 0, 0, TAU);
  g.fill();
  g.restore();
  drawBody(e, alpha);
  if (e.dead) return;
  // 起手提示放在武器上方，避免重斩时遮住头和刀刃。
  const h = Math.max(94, y - (e.mode === 'warn' ? (e.a === 9 ? 262 : 217) : 169) * e.sc * zoom);
  if (e.mode === 'guard') {
    const strength = clamp(e.reply / 0.58, 0, 1);
    g.save();
    g.translate(x + e.f * 26 * zoom, y - 72 * zoom);
    g.scale(e.f * zoom, zoom);
    g.shadowBlur = 8;
    g.shadowColor = '#61dcff';
    g.lineWidth = 2 + 3 * strength;
    g.strokeStyle = e.perfect > 0 ? '#ffe58b' : strength ? '#bcfcff' : e.qi >= 6 ? '#83deff99' : '#ff855e';
    g.beginPath();
    g.arc(-28, 0, 82, -0.91, 0.91);
    g.stroke();
    if (strength > 0) {
      g.fillStyle = '#53dafa25';
      g.fill();
      g.fillStyle = '#b4ffff';
      g.fillRect(-42, -101, 84 * strength, 3);
    }
    g.restore();
  }
  if (e.team) {
    const w = Math.max(64, (e.boss ? 134 : 82) * zoom);
    g.fillStyle = '#021521';
    g.fillRect(x - w / 2 - 2, h - 2, w + 4, 9);
    g.fillStyle = e.team === 2 ? '#eb8cf9' : '#8ce5ff';
    g.fillRect(x - w / 2, h, (w * e.hp) / e.maxHp, 5);
    const pinned = e.mode === 'pinned',
      stagger = e.mode === 'hurt' || e.mode === 'down';
    if ((pinned || stagger) && e.stun > 0) {
      const duration = pinned ? 1 : e.dizzy > 0 ? 1.3 : e.mode === 'down' ? 0.81 : 0.54;
      g.fillStyle = '#112134';
      g.fillRect(x - w / 2, h + 7, w, 3);
      g.fillStyle = pinned ? '#ff727a' : '#ffcd76';
      g.fillRect(x - w / 2, h + 7, w * clamp(e.stun / duration, 0, 1), 3);
    }
    if (e.bleed > 0) {
      g.fillStyle = '#fe5367';
      g.fillRect(x - w / 2, h - 6, (w * e.bleed) / 1.8, 3);
    }
    if (e.mode === 'warn') {
      const t = clamp(1 - e.plan / e.wind, 0, 1);
      const col = e.plan <= 0.125 ? '#fff6bb' : e.armor ? '#ff855d' : '#ffb262';
      g.fillStyle = '#342536';
      g.fillRect(x - w / 2, h + 8, w, 5);
      g.fillStyle = col;
      g.fillRect(x - w / 2, h + 8, w * t, 5);
      g.fillStyle = '#fff6bb';
      g.fillRect(x + w / 2 - (w * 0.125) / e.wind, h + 6, 2, 9);
      g.save();
      g.shadowColor = '#160920';
      g.shadowBlur = 5;
      uiText(
        e.armor ? '霸体反击' : e.plan <= 0.125 ? '出刀' : e.a === 8 || e.a === 9 ? '重斩' : '起手',
        x,
        h - 11,
        17,
        col,
        'center',
      );
      g.restore();
      return;
    }
    if (
      e.dizzy > 0 ||
      e.boss ||
      pinned ||
      e.bleed > 0 ||
      e.slow > 0 ||
      (S.practice && stagger && !air(e))
    ) {
      g.save();
      g.shadowBlur = 6;
      g.shadowColor = '#040e17';
      uiText(
        pinned
          ? '刺入'
          : e.dizzy > 0
            ? '眩晕'
            : e.bleed > 0
              ? '出血'
              : e.slow > 0
                ? '减速'
                : stagger
                  ? e.mode === 'down'
                    ? '倒地'
                    : '硬直'
                  : '守墓人',
        x,
        h - 13,
        17,
        '#ffe6af',
        'center',
      );
      g.restore();
    }
  } else if (!S.started || (S.practice && !S.demo && e.mode === 'free' && !air(e))) {
    g.fillStyle = '#ff5956';
    g.beginPath();
    g.moveTo(x - 9, h - 5);
    g.lineTo(x + 9, h - 5);
    g.lineTo(x, h + 5);
    g.fill();
  }
}
// 每座墓碑和它的裂缝使用同一个世界坐标。视口移动不会改变已选位置。
function drawGraves(S) {
  for (const site of burialSites) {
    const x = site * scale - S.camX;
    if (x < -125 || x > W + 125) continue;
    const e = S.ens.find((q) => q.origin === site && (q.mode === 'buried' || q.mode === 'rising'));
    const progress = e ? (e.mode === 'buried' ? 0 : (e.i + e.time) / db.cha[e.a].length) : 0;
    const glow = e ? (e.boss ? '#ff9754' : '#83eeff') : '#507686';
    g.save();
    g.translate(Math.round(x), DGY);
    g.scale(scale, scale);
    const style = burialSites.indexOf(site) % 4;
    const h = style === 1 ? 22 : style === 2 ? 11 : 15;
    g.save();
    if (!e) g.globalAlpha = 0.64;
    g.rotate([-0.14, 0, 0.15, -0.07][style]);
    g.fillStyle = '#153349';
    g.strokeStyle = '#6296a5';
    g.lineWidth = 0.5;
    if (style === 1) {
      g.fillRect(-2, -h, 4, h);
      g.fillRect(-7, -h + 5, 14, 3);
      g.fillStyle = '#2f5269';
      g.fillRect(-2, -h, 0.8, h);
      g.fillRect(-7, -h + 5, 14, 0.65);
    } else {
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(-6, -h + 4);
      if (style === 2) {
        g.lineTo(-3, -h);
        g.lineTo(1, -h + 2);
        g.lineTo(6, -h + 1);
      } else g.quadraticCurveTo(0, -h - 4, 6, -h + 4);
      g.lineTo(6, 0);
      g.fill();
      g.stroke();
      g.fillStyle = '#35516a';
      g.fillRect(-4, 4 - h, 0.8, h - 4);
    }
    g.fillStyle = '#142f45';
    g.fillRect(-7, -2.8, 14, 3);
    g.fillStyle = glow;
    if (e) {
      g.shadowColor = glow;
      g.shadowBlur = 12 * DPR;
    }
    if (style === 1) {
      g.beginPath();
      g.moveTo(0, 4 - h);
      g.lineTo(1.9, 6.5 - h);
      g.lineTo(0, 9 - h);
      g.lineTo(-1.9, 6.5 - h);
      g.fill();
    } else if (style === 2) {
      g.fillRect(-2, 4 - h, 4, 0.8);
      g.fillRect(-1, 6 - h, 2, 0.65);
    } else {
      g.fillRect(-0.55, -h + 4.5, 1.1, 7);
      g.fillRect(-2.6, -h + 6.5, 5.2, 1.1);
    }
    g.restore();
    if (e) {
      const charge = e.mode === 'buried' ? 1 - e.delay / e.prep : 1;
      const intensity = 0.65 + 0.25 * Math.sin(S.t * 16);
      const radius = (e.boss ? 32 : 21) * (1 + 0.27 * charge);
      const halo = g.createRadialGradient(0, -5, 0, 0, -5, radius);
      halo.addColorStop(0, glow + 'bc');
      halo.addColorStop(1, glow + '00');
      g.globalAlpha = intensity * (1 - progress * 0.8);
      g.fillStyle = halo;
      g.fillRect(-radius, -radius - 5, 2 * radius, 2 * radius);
      g.globalAlpha = clamp((1 - progress) * 5, 0, 1);
      g.fillStyle = '#071022';
      g.beginPath();
      g.ellipse(0, 0, radius * 0.86, 2.5, 0, 0, TAU);
      g.fill();
      g.shadowBlur = 9 * DPR;
      g.shadowColor = glow;
      for (const d of [-1, 1]) {
        g.strokeStyle = glow;
        g.lineWidth = 0.75;
        g.beginPath();
        g.moveTo(0, 0);
        const k = radius * (0.56 + 0.44 * charge);
        const dir = d > 0 ? 1 : -1;
        g.lineTo(k * 0.21 * d, 1.8 * dir);
        g.lineTo(k * 0.44 * d, 0.25);
        g.lineTo(k * 0.58 * d, 2.2 * dir);
        g.lineTo(k * d, -0.5);
        g.stroke();
        g.beginPath();
        g.moveTo(k * 0.44 * d, 0.25);
        g.lineTo(k * 0.51 * d, 3.1);
        g.lineTo(k * 0.69 * d, 4.7);
        g.stroke();
      }
      g.shadowBlur = 0;
      for (let i = 0; i < 17; i++) {
        const t = (S.t * (0.51 + (i % 4) * 0.1) + i * 0.381) % 1;
        const dist = Math.sin(i * 13.84) * radius * 0.78;
        g.fillStyle = i % 3 === 0 ? glow : '#07192a';
        g.globalAlpha = (1 - t) * (1 - progress);
        g.fillRect(dist, -1 - t * (i % 3 === 0 ? 26 : 14), 0.9 + (i % 2) * 0.6, 1.6);
      }
    }
    g.restore();
  }
}
function drawArrival(e) {
  const x = e.x * scale - dbS.camX;
  if (e.mode === 'buried' || x < -270 || x > W + 270) return;
  if (e.mode === 'stepOut') {
    drawBody(e);
    return;
  }
  const t = (e.i + e.time) / db.cha[e.a].length;
  // 脚和武器仍在地下时遮住它们。站稳后放开裁切。
  g.save();
  g.beginPath();
  g.rect(0, 0, W, DGY + 1 + Math.max(0, t - 0.75) * 45 * scale);
  g.clip();
  drawBody(e);
  g.restore();
  g.save();
  g.translate(x, DGY);
  g.scale(scale * e.sc, scale * e.sc);
  for (let i = 0; i < 24; i++) {
    const u = (t - (i % 5) * 0.042 - (i >= 12 ? 0.32 : 0)) / 0.44;
    if (u < 0 || u > 1) continue;
    const d = (i % 2 ? 1 : -1) * (2 + u * (9 + ((i * 7) % 20)));
    const y = -4 * u * (1 - u) * (4 + ((i * 13) % 12));
    g.fillStyle = i % 3 === 0 ? '#588395' : '#122237';
    g.fillRect(d, y - 1, 1 + (i % 3) * 0.57, 1.3);
  }
  g.restore();
}
function drawCombat(S) {
  g.save();
  g.translate(Math.sin(S.t * 139) * S.shake, Math.cos(S.t * 97) * S.shake * 0.7);
  if (S.pl.ult) {
    g.fillStyle = '#12032396';
    g.fillRect(-10, -10, W + 20, 520);
  }
  if (!S.practice) drawGraves(S);
  for (const e of S.ens) if (isEntering(e)) drawArrival(e);
  for (const e of S.ghosts) drawBody(e, (0.26 * e.life) / 0.135);
  for (const e of S.ens) if (!isEntering(e)) fighter(e);
  fighter(S.pl);
  for (const a of S.fx) {
    g.globalAlpha = clamp(a.life * 8, 0, 1);
    g.strokeStyle = a.color;
    g.lineWidth = 2.6;
    const x = a.x * scale - S.camX,
      y = DGY + a.y * scale;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - a.vx * 0.16 * zoom, y - a.vy * 0.16 * zoom);
    g.stroke();
  }
  g.shadowColor = '#130a22';
  g.shadowBlur = 5;
  for (const a of S.labels) {
    g.globalAlpha = clamp(a.life * 6, 0, 1) * clamp((DGY + a.y * scale - 80) / 35, 0, 1);
    uiText(a.msg, a.x * scale - S.camX, DGY + a.y * scale, 25, a.c, 'center');
  }
  g.restore();
}
function menuButtons() {
  return [
    ['p', 268, 218, '继续  P'],
    ['reset', 507, 218, '重新开始  R'],
    ['practice', 746, 266, dbS.practice ? '返回实战  T' : '进入试招场  T'],
  ];
}
const zoomButtons = [
  [853, -1, '−'],
  [1003, 1, '+'],
];
function overlay(S) {
  g.fillStyle = '#020815bb';
  g.fillRect(0, 0, W, H);
  panel(205, 99, 870, 526, '#081b29f7', '#59828a');
  const mid = (s, y, h = 22, c = '#dfefec') => uiText(s, 640, y, h, c, 'center');
  if (S.sub === 'pause') {
    uiText('暗  刃    /    招式谱', 246, 158, 31, '#ffdda9');
    uiText('镜头比例', 832, 152, 18, '#9edfe8', 'right');
    uiText(zoomPercent + '%', 952, 152, 21, '#ffe3b6', 'center');
    for (const [left, delta, icon] of zoomButtons) {
      const enabled = zoomLevels.includes(zoomPercent + delta * 10);
      panel(left, 122, 48, 45, '#153748', '#416478');
      uiText(icon, left + 24, 154, 27, enabled ? '#d6faff' : '#5c7681', 'center');
    }
    const a = [
      ['A / D', '移动，连按两次冲刺'],
      ['W / 空格', '跳跃，空中按 J 三连'],
      ['J / 左键', '按住连击，前后有敌夹斩'],
      ['K / 右键', '金光时格挡，再按 J 扬砂'],
      ['Shift → J', '冲刺挑空，再按 J 追斩'],
      ['S / ↓', '普攻第 2～4 段接伤攻击'],
      ['S + J', '满三珠时近身释放蚀月'],
      ['反向 + J', '地面第 2 至 4 招接变招'],
      ['Q', '更换武器   ' + (weapon + 1) + ' / 42'],
      ['按住 S', '地面回气，空中急落'],
    ];
    a.forEach(([k, v], i) => {
      const x = 246 + 403 * (i % 2),
        y = 211 + 50 * (i >> 1);
      uiText(k, x, y, 18, '#8ddce5');
      uiText(v, x + 108, y, 18);
    });
    drawMixer();
    for (const [k, x, w, n] of menuButtons()) {
      panel(x, 524, w, 64, '#123445', '#537783');
      uiText(n, x + w / 2, 564, 22, '#ffedc6', 'center');
    }
  } else {
    mid(S.sub === 'win' ? '墓 园 肃 清' : '战 败', 251, 48, '#ffd296');
    mid(
      '斩敌  ' + S.kills + '      最高连击  ' + S.best + '      用时  ' + S.time.toFixed(1) + ' 秒',
      355,
      25,
    );
    mid('回车或点击重新挑战   ·   T 试招场', 499, 22, '#8de3e2');
  }
}
function controls(S) {
  g.save();
  for (const [key, name, x, y, w, h] of drillButtons(S)) {
    const sel =
      (S.demo && key === String(S.demo)) ||
      (S.pair && key === 'pair') ||
      (S.spar && key === 'spar') ||
      (S.freeze && key === 'freeze') ||
      (S.solo && key === 'solo') ||
      (S.half && key === 'f');
    panel(x, y, w, h, sel ? '#e8c382' : '#0c2534e3', sel ? '#ffdfaa' : '#427384');
    uiText(name, x + w / 2, y + h / 2 + 7, 20, sel ? '#0a1c23' : '#d6ece7', 'center');
  }
  if (S.mobile) {
    for (const [k, n, x, y, r] of virtual) {
      if (S.drill && k !== 'h') continue;
      blob(g, x, y, r, K[k] ? '#edb455ca' : '#315967ac');
      g.strokeStyle = '#ace4dfaa';
      g.lineWidth = 2;
      g.stroke();
      uiText(n, x, y + r * 0.2, r * 0.6, '#e6ffff', 'center');
    }
  }
  const p = S.pl;
  if (S.drill) {
    const { results, points } = S.drill,
      done = results.length === 5;
    const key = S.mobile ? '防' : 'K';
    const col = { perfect: '#ffda89', block: '#8cd9ef', miss: '#ff757d' };
    const words = { perfect: '精准', block: '格挡', miss: '受击' };
    for (let i = 0; i < 5; i++) {
      const x = 640 + (i - 2) * 94,
        v = results[i];
      panel(x - 39, 535, 78, 40, '#0b2336', v ? col[v] : i === results.length ? '#fae3ad' : '#345467');
      uiText(v ? words[v] : String(i + 1), x, 562, 18, v ? col[v] : '#c0dbe4', 'center');
    }
    const goal = done
      ? (points === 10 ? '五次精准格挡！' : points >= 7 ? '守势稳固' : '再试一次') +
        '   ·   ' +
        points +
        ' / 10 分'
      : '看橙条，亮金时按「' + key + '」';
    uiText(goal, 640, 618, 24, '#ffe2a6', 'center');
    uiText(
      done
        ? 'B 再战    ·    R 返回练习'
        : S.mobile
          ? '精准 2 分    格挡 1 分    受击 0 分'
          : '精准 2 分    ·    普通格挡 1 分    ·    每击结束后松开 K',
      640,
      660,
      17,
      '#a4dbe3',
      'center',
    );
    g.restore();
    return;
  }
  if (S.practice) {
    if (!S.mobile)
      uiText(
        p.perfect > 0 && p.reply > 0
          ? '精准格挡   ·   前 + J 蹴击连斩   /   J 扬砂'
          : p.reply > 0
            ? '格挡成功   ·   按 J 扬砂'
            : p.a >= 6 && p.a <= 8
              ? '现在按 S 或 ↓   ·   伤攻击'
              : p.pin && p.a === 98
                ? '刺入后双击前方向接腹部贯通，或等待踢开'
                : p.a === 98 || p.a === 99
                  ? '伤攻击   ·   刺入、踢开、出血'
                  : S.spar
                    ? '按住 K 防御，格挡成功后按 J 扬砂'
                    : S.pair
                      ? '原地 J 夹斩   ·   起跳 J 旋风   ·   冲刺 J 岚蹴'
                      : '1～9 演练   ·   B 五击试炼   ·   普攻第 2～4 段按 ↓ 接伤攻击',
        640,
        699,
        18,
        '#8abdc6',
        'center',
      );
    uiText(
      '动作 ' +
        String(p.a).padStart(3, '0') +
        '     帧 ' +
        String(p.i).padStart(2, '0') +
        ' / ' +
        (db.cha[p.a].length - 1) +
        '     武器 ' +
        (weapon + 1),
      36,
      153,
      16,
      '#d2f3f0',
    );
  } else {
    const tip =
      S.bossSignal > 0
        ? '守墓人苏醒   ·   留意金色墓位'
        : S.wave === 2 && S.reserves.includes(3) && S.kills === 11
          ? '守卫已清   ·   墓园深处传来震动'
          : !S.started
            ? '按住 J 进攻     ·     T 试招场     ·     P 招式谱'
            : S.ens.some(isEntering) && !living().length
              ? '墓碑发光   ·   守卫即将破土'
              : p.perfect > 0 && p.reply > 0
                ? '精准格挡   ·   前 + 攻击接蹴击连斩'
                : p.reply > 0
                  ? '格挡成功   ·   按 J 扬砂'
                  : p.pin && p.a === 98
                    ? '刺入中   ·   双击前方向追加腹部贯通'
                    : p.a >= 6 && p.a <= 8
                      ? '普攻连段中   ·   按 ↓ 使出伤攻击'
                      : S.wait > 0
                        ? S.wave === 2
                          ? '墓园肃清'
                          : '下一波将至   ·   恢复体力'
                        : S.ens.some((e) => e.armor && e.mode === 'warn')
                          ? '守墓人蓄力   ·   松开攻击按住防御，或冲刺挑空'
                          : S.orb >= 3
                            ? '三珠已满   ·   靠近敌人按 ↓ + 攻击 施放蚀月'
                            : near(p, 1) && near(p, -1)
                              ? '前后夹击   ·   站定攻击或冲刺后攻击'
                              : '冲刺后攻击挑空   ·   再按攻击追斩';
    uiText(
      S.mobile && !S.started ? '轻触「斩」进攻' : tip,
      640,
      S.mobile ? 610 : 582,
      S.mobile ? 19 : 24,
      '#f6d299',
      'center',
    );
    if (!S.mobile) {
      const actions = [
        ['A D', '移动'],
        ['W', '跳跃'],
        ['J', '攻击'],
        ['K', '防御'],
        ['Shift', '冲刺'],
        ['S', '回气'],
      ];
      actions.forEach(([key, n], i) => {
        const x = 152 + 166 * i;
        panel(x, 629, 69, 39, '#112938', '#325064');
        uiText(key, x + 34, 656, 19, '#ccf5ec', 'center');
        uiText(n, x + 82, 656, 19, '#bbd0d4');
      });
    }
  }
  g.restore();
}
function dbRender() {
  const S = dbS;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  dbDrawBg();
  if (S.solo) {
    g.fillStyle = '#9ccdcbbb';
    g.fillRect(0, 0, W, 508);
    drawBody(S.pl, 1, true);
  } else drawCombat(S);
  dbDrawHUD();
  controls(S);
  if (S.sub !== 'play') overlay(S);
}
window.__DB = {
  get st() {
    return dbS;
  },
  run: runFrames,
  draw: dbRender,
  audio: soundInfo,
};

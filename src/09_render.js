function drawBody(e, alpha = 1, solo = false) {
  const S = dbS,
    sc = solo ? 7.4 : scale,
    x = solo ? 640 : e.x * scale - S.camX,
    y = solo ? 491 + e.y * 1.8 : DGY + e.y * scale;
  g.save();
  g.globalAlpha = alpha;
  g.translate(Math.round(x), Math.round(y));
  g.scale(sc * e.f * e.sc, sc * e.sc);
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
  g.ellipse(x, DGY + 1, (51 + e.y * 0.38) * e.sc, 6, 0, 0, TAU);
  g.fill();
  g.restore();
  drawBody(e, alpha);
  if (e.dead) return;
  const h = y - 161 * e.sc;
  if (e.team) {
    const w = e.boss ? 134 : 82;
    g.fillStyle = '#021521';
    g.fillRect(x - w / 2 - 2, h - 2, w + 4, 9);
    g.fillStyle = e.team === 2 ? '#eb8cf9' : '#8ce5ff';
    g.fillRect(x - w / 2, h, (w * e.hp) / e.maxHp, 5);
    if (e.mode === 'warn' || e.dizzy > 0 || e.boss) {
      g.save();
      g.shadowBlur = 6;
      g.shadowColor = '#040e17';
      uiText(
        e.dizzy > 0 ? '眩晕' : e.mode === 'warn' ? (e.armor ? '霸体 · 反击' : '！') : '守墓人',
        x,
        h - 13,
        e.mode === 'warn' && !e.armor ? 36 : 17,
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
function drawCombat(S) {
  g.save();
  g.translate(Math.sin(S.t * 139) * S.shake, Math.cos(S.t * 97) * S.shake * 0.7);
  if (S.pl.ult) {
    g.fillStyle = '#12032396';
    g.fillRect(-10, -10, W + 20, 520);
  }
  for (const e of S.ghosts) drawBody(e, (0.26 * e.life) / 0.135);
  for (const e of S.ens) fighter(e);
  fighter(S.pl);
  for (const a of S.fx) {
    g.globalAlpha = clamp(a.life * 8, 0, 1);
    g.strokeStyle = a.color;
    g.lineWidth = 2.6;
    const x = a.x * scale - S.camX,
      y = DGY + a.y * scale;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - a.vx * 0.16, y - a.vy * 0.16);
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
function overlay(S) {
  g.fillStyle = '#020815bb';
  g.fillRect(0, 0, W, H);
  panel(205, 99, 870, 526, '#081b29f7', '#59828a');
  const mid = (s, y, h = 22, c = '#dfefec') => uiText(s, 640, y, h, c, 'center');
  if (S.sub === 'pause') {
    mid('暗  刃    /    招式谱', 164, 34, '#ffdda9');
    const a = [
      ['A / D', '移动，连按两次冲刺'],
      ['W / 空格', '跳跃，空中按 J 三连'],
      ['J / 左键', '按住连击，前后有敌夹斩'],
      ['K / 右键', '迎敌格挡，蓝光时按 J 扬砂'],
      ['Shift → J', '冲刺挑空，再按 J 追斩'],
      ['S / ↓', '回气，空中急落'],
      ['S + J', '满三珠时近身释放蚀月'],
      ['反向 + J', '地面第 2 至 4 招接变招'],
      ['Q', '更换武器   ' + (weapon + 1) + ' / 42'],
      ['M', volume.off ? '已静音' : '开关声音'],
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
      blob(g, x, y, r, K[k] ? '#edb455ca' : '#315967ac');
      g.strokeStyle = '#ace4dfaa';
      g.lineWidth = 2;
      g.stroke();
      uiText(n, x, y + r * 0.2, r * 0.6, '#e6ffff', 'center');
    }
  }
  const p = S.pl;
  if (S.practice) {
    if (!S.mobile)
      uiText(
        S.spar
          ? '按住 K 防御，格挡成功后按 J 扬砂'
          : S.pair
            ? '原地 J 夹斩   ·   起跳 J 旋风   ·   冲刺 J 岚蹴'
            : '数字键演练   ·   J 自由出招   ·   Q 换武器   ·   P 招式谱',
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
    const tip = !S.started
      ? '按住 J 进攻     ·     T 试招场     ·     P 招式谱'
      : p.reply > 0
        ? '格挡成功   ·   按 J 扬砂'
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

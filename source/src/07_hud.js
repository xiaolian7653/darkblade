function uiText(s, x, y, size, c = '#e6f8f4', align = 'left', face = 'Microsoft YaHei') {
  g.textAlign = align;
  g.font = 'bold ' + size + 'px ' + face + ',sans-serif';
  g.fillStyle = c;
  g.fillText(s, x, y);
}
function panel(x, y, w, h, c, stroke) {
  g.beginPath();
  g.moveTo(x + 7, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + h - 7);
  g.lineTo(x + w - 7, y + h);
  g.lineTo(x, y + h);
  g.lineTo(x, y + 7);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (stroke) {
    g.lineWidth = 1;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function dbDrawHUD() {
  const S = dbS,
    p = S.pl;
  g.save();
  const shade = g.createLinearGradient(0, 0, 0, 145);
  shade.addColorStop(0, '#020917ef');
  shade.addColorStop(1, '#02091700');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, 145);
  uiText('暗 刃', 36, 47, 27, '#fff1cd', 'left', 'KaiTi');
  uiText('HP  ' + p.hp + ' / ' + p.maxHp, 131, 44, 16);
  uiText('气力   ' + Math.floor(p.qi), 470, 44, 16, '#ffcd80', 'right');
  panel(35, 59, 434, 14, '#381c34');
  if (p.hp > 0) panel(35, 59, Math.max(8, (434 * p.hp) / p.maxHp), 14, '#f44857');
  g.fillStyle = '#312438';
  g.fillRect(35, 80, 434, 5);
  g.fillStyle = '#ffc47d';
  g.fillRect(35, 80, (434 * p.qi) / 100, 5);
  for (let i = 0; i < 3; i++) {
    const x = 45 + i * 34,
      fill = clamp(S.orb - i, 0, 1);
    blob(g, x, 108, 11, '#70d3e2');
    blob(g, x, 108, 10, '#082138');
    if (fill) {
      g.save();
      g.shadowBlur = 10;
      g.shadowColor = '#5aeaff';
      blob(g, x, 108, 9 * fill, '#54dcff');
      blob(g, x - 3, 105, 2 * fill, 'white');
      g.restore();
    }
  }
  uiText(S.orb >= 3 ? '蚀月就绪' : '月珠', 138, 114, 16, '#93d6e1');
  uiText(
    S.drill ? '五 击 试 炼' : S.practice ? '试 招 场' : '月 下 墓 园',
    640,
    43,
    23,
    '#fff5ce',
    'center',
  );
  uiText(
    S.drill
      ? '完成 ' + S.drill.results.length + ' / 5 击    ·    ' + S.drill.points + ' / 10 分'
      : S.practice
        ? S.freeze
          ? '定格   /   A' + p.a + '   F' + p.i
          : S.half
            ? '0.4 ×    慢放'
            : '1.0 ×    常速'
        : S.bossSignal > 0
          ? '守 墓 人   ·   现 身'
          : '第 ' + (S.wave + 1) + ' / 3 波   ·   斩敌 ' + S.kills + ' / 12',
    640,
    72,
    16,
    '#a6e5e1',
    'center',
  );
  uiText(
    String(Math.floor(S.time / 60)).padStart(2, '0') +
      ':' +
      String(Math.floor(S.time) % 60).padStart(2, '0'),
    906,
    53,
    25,
    '#e1f8f4',
    'right',
  );
  if (volume.off) uiText('已静音', 807, 50, 16, '#ffcf97', 'right');
  if (S.combo) {
    const x = 37;
    g.save();
    g.shadowBlur = 6;
    g.shadowColor = '#052130';
    uiText(S.combo, x, 203, 55, '#fff6d6');
    uiText('连 击', x + g.measureText(String(S.combo)).width + 10, 201, 20, '#f6de9d');
    g.fillStyle = '#102737';
    g.fillRect(x, 217, 136, 3);
    g.fillStyle = '#ff5367';
    g.fillRect(x, 217, 136 * clamp(S.comboT / 2.4, 0, 1), 3);
    g.restore();
  }
  if (S.moveT > 0) {
    g.globalAlpha = clamp(S.moveT * 4, 0, 1);
    g.shadowColor = '#010613';
    g.shadowBlur = 5;
    uiText(S.moveName, W - 40, S.practice ? 222 : 161, 32, '#ffecbf', 'right', 'KaiTi');
  }
  g.restore();
}
const drills = ['五连', '挑空', '空连', '蚀月', '夹斩', '旋风', '岚蹴', '扬砂'];
function drillButtons(S) {
  const btn = [
    ['practice', S.practice ? 'T  返回' : 'T  试招', 944, 22, 133, 49],
    ['p', 'Ⅱ  暂停', 1091, 22, 153, 49],
  ];
  if (S.practice) {
    btn.push([
      'b',
      S.drill ? (S.drill.results.length === 5 ? 'B  再战' : 'B  退出') : 'B  试炼',
      787,
      82,
      137,
      44,
    ]);
    if (S.drill) {
      btn.push(['reset', 'R  自由练习', 944, 82, 166, 44]);
      return btn;
    }
    btn.push(
      ['freeze', S.freeze ? 'Z  播放' : 'Z  定格', 944, 82, 133, 44],
      ['step', 'X  逐帧', 1091, 82, 153, 44],
    );
    btn.push(['9', '9  伤攻击', 1109, 137, 135, 44]);
    btn.push(['solo', S.solo ? 'V  看实战' : 'V  看身法', 944, 137, 153, 44]);
    const start = S.mobile ? 370 : 132,
      w = S.mobile ? 122 : 128;
    for (let i = 0; i < 8; i++)
      btn.push([
        String(i + 1),
        i + 1 + '  ' + drills[i],
        start + (i % (S.mobile ? 4 : 8)) * w,
        S.mobile ? 536 + Math.floor(i / 4) * 56 : 549,
        w - 8,
        45,
      ]);
    for (let i = 0; i < 4; i++)
      btn.push([
        ['reset', 'f', 'pair', 'spar'][i],
        ['R  复位', S.half ? 'F  常速' : 'F  慢放', S.pair ? 'G  单人' : 'G  夹击', 'H  陪练'][i],
        (S.mobile ? 370 : 324) + i * (S.mobile ? 122 : 157),
        S.mobile ? 652 : 618,
        S.mobile ? 114 : 149,
        45,
      ]);
  }
  return btn;
}
function quickButton(x, y) {
  if (!dbS || dbS.sub !== 'play') return;
  return drillButtons(dbS).find(([k, n, a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h)?.[0];
}

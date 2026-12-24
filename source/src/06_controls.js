const K = {},
  buf = {};
const MAP = {
  Minus: 'zoomOut',
  Equal: 'zoomIn',
  NumpadSubtract: 'zoomOut',
  NumpadAdd: 'zoomIn',
  KeyQ: 'weapon',
  KeyM: 'mute',
  KeyV: 'solo',
  KeyZ: 'freeze',
  KeyX: 'step',
  KeyT: 'practice',
  KeyR: 'reset',
  KeyA: 'l',
  ArrowLeft: 'l',
  KeyD: 'r',
  ArrowRight: 'r',
  KeyW: 'u',
  ArrowUp: 'u',
  Space: 'u',
  KeyJ: 'a',
  KeyK: 'h',
  KeyL: 'd',
  ShiftLeft: 'd',
  ShiftRight: 'd',
  KeyF: 'f',
  KeyB: 'b',
  KeyS: 'g',
  ArrowDown: 'g',
  Escape: 'p',
  KeyP: 'p',
  Enter: 'ok',
  Digit1: '1',
  Digit2: '2',
  Digit3: '3',
  Digit4: '4',
  Digit5: '5',
  Digit6: '6',
  Digit7: '7',
  Digit8: '8',
  Digit9: '9',
  Numpad9: '9',
  KeyG: 'pair',
  KeyH: 'spar',
  Numpad1: '1',
  Numpad2: '2',
  Numpad3: '3',
};

const fingers = new Map(),
  pressed = {},
  virtual = [
    ['l', '◀', 130, 590, 47],
    ['r', '▶', 290, 590, 47],
    ['u', '▲', 210, 519, 45],
    ['g', '▼', 210, 658, 45],
    ['a', '斩', 1120, 600, 85],
    ['h', '防', 1180, 430, 54],
    ['d', '冲', 956, 592, 52],
  ];
function clearButtons() {
  fingers.clear();
  for (const k in K) K[k] = false;
  for (const k in pressed) delete pressed[k];
  for (const k in buf) delete buf[k];
}
function press(k) {
  if (!k) return;
  buf[k] = true;
  if (k === 'a' && dbS)
    dbS.intent = { down: K.g, up: K.u, dir: direction(), guard: K.h, counter: dbS.pl.reply > 0 };
}
function inp(k) {
  let b = buf[k];
  buf[k] = false;
  return !!b;
}
function direction() {
  return +!!K.r - +!!K.l;
}
function refresh(k) {
  const v = Object.values(pressed).includes(k) || Array.from(fingers.values()).includes(k);
  if (v && !K[k]) press(k);
  K[k] = v;
}
addEventListener('keydown', (e) => {
  const k = MAP[e.code];
  if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  if (e.repeat) return;
  audioInit();
  pressed[e.code] = k;
  refresh(k);
});
addEventListener('keyup', (e) => {
  const k = MAP[e.code];
  if (k) {
    delete pressed[e.code];
    refresh(k);
  }
});
addEventListener('blur', () => {
  clearButtons();
  if (dbS?.sub === 'play' && dbS.started) dbS.sub = 'pause';
});
function coords(e) {
  const a = cv.getBoundingClientRect();
  return [((e.clientX - a.left) * W) / a.width, ((e.clientY - a.top) * H) / a.height];
}
function touchKey(x, y) {
  return virtual.find(([k, n, a, b, r]) => Math.hypot(x - a, y - b) < r + 11)?.[0];
}
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audioInit();
  const [x, y] = coords(e),
    S = dbS;
  if (e.pointerType === 'touch') S.mobile = true;
  if (S.sub !== 'play') {
    if (S.sub === 'pause') {
      const z = zoomButtons.find(([left]) => x >= left && x <= left + 48 && y >= 122 && y <= 167);
      if (z) {
        setZoom(z[1]);
        return;
      }
      if (audioClick(x, y, e.pointerId)) return;
      const j = menuButtons().find(([k, a, w]) => x >= a && x <= a + w && y >= 524 && y <= 588);
      if (j) press(j[0]);
    } else press('ok');
    return;
  }
  const q = quickButton(x, y);
  if (q) {
    press(q);
    return;
  }
  const k = (S.mobile && touchKey(x, y)) || (e.button === 2 ? 'h' : 'a');
  cv.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, k);
  refresh(k);
});
cv.addEventListener('pointermove', (e) => {
  if (audioDrag?.id === e.pointerId && dbS.sub === 'pause') {
    setSlider(coords(e)[0]);
    return;
  }
  const a = fingers.get(e.pointerId);
  if (!a || !dbS.mobile || !['r', 'l', 'u', 'g'].includes(a)) return;
  const b = touchKey(...coords(e));
  if (b && a !== b) {
    fingers.set(e.pointerId, b);
    refresh(a);
    refresh(b);
  }
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  cv.addEventListener(ev, (e) => {
    if (audioDrag?.id === e.pointerId) {
      audioDrag = null;
      mix();
      dbSfx('ui');
      return;
    }
    const k = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (k) refresh(k);
  });
let savedGame = null,
  weapon = 15;
function dbHandle() {
  const S = dbS;
  if (inp('zoomOut')) setZoom(-1);
  if (inp('zoomIn')) setZoom(1);
  if (inp('mute')) {
    volume.off = !volume.off;
    mix();
    dbSfx('ui');
  }
  if (inp('weapon')) {
    weapon = (weapon + 1) % 42;
    S.pl.wp = weapon;
    S.moveName = '武器  ' + (weapon + 1) + ' / 42';
    S.moveT = 0.9;
    dbSfx('ui');
  }
  if (inp('practice')) {
    dbSfx('ui');
    if (S.practice) {
      dbS = savedGame;
      dbS.pl.wp = weapon;
      dbS.mobile = S.mobile;
      if (dbS.sub === 'pause') dbS.sub = 'play';
      savedGame = null;
    } else {
      savedGame = S;
      dbStart(true);
    }
    clearButtons();
    return;
  }
  if (inp('p') || inp('ok')) {
    dbSfx('ui');
    if (S.sub === 'win' || S.sub === 'over') dbStart(S.practice);
    else if (S.sub === 'pause' || S.sub === 'play') S.sub = S.sub === 'play' ? 'pause' : 'play';
    clearButtons();
    return;
  }
  if (inp('reset') && (S.practice || S.sub !== 'play')) {
    dbStart(S.practice);
    return;
  }
  if (S.sub !== 'play') {
    clearButtons();
    return;
  }
  if (S.practice) {
    if (inp('b')) {
      if (S.drill && S.drill.results.length < 5) dbStart(true);
      else startDefense();
      return;
    }
    if (inp('f') && !S.drill) S.half = !S.half;
    if (inp('freeze') && !S.drill) S.freeze = !S.freeze;
    if (inp('step') && !S.drill) {
      S.freeze = true;
      S.steps = 1;
    }
    if (inp('solo') && !S.drill) S.solo = !S.solo;
    if (inp('pair')) {
      dbStart(true, 0, !S.pair);
      return;
    }
    if (inp('spar')) {
      dbStart(true, 0, false, !S.spar);
      return;
    }
    for (let n = 1; n <= 9; n++)
      if (inp(String(n))) {
        dbSfx('ui');
        dbStart(true, n);
        return;
      }
  }
  let dash = inp('d'),
    tapDir = 0;
  for (const k of ['l', 'r'])
    if (inp(k)) {
      if (S.t - S.tap[k] < 0.21) {
        dash = true;
        tapDir = k === 'l' ? -1 : 1;
        S.tap[k] = -5;
      } else S.tap[k] = S.t;
      S.turn = k === 'l' ? -1 : 1;
      S.started = true;
    }
  if (dash) {
    S.dash = 0.22;
    S.dashDir = direction() || tapDir || S.pl.f;
  }
  if (inp('h')) {
    if (S.pl.rearm <= 0 && S.pl.mode !== 'guard' && !air(S.pl)) {
      S.pl.guardWindow = 0.125;
      S.pl.rearm = 0.32;
    }
    S.pl.guardTap = 0.135;
    S.started = true;
    S.demo = 0;
    if (S.pl.reply <= 0) {
      S.press = 0;
      S.intent = null;
    }
  }
  if (inp('u')) S.jump = 0.17;
  if (inp('a') && (!K.h || S.pl.reply > 0)) S.press = 0.32;
  if (inp('g')) S.down = 0.18;
  if (S.press || S.jump || S.down || S.dash || K.h || direction()) {
    S.started = true;
    S.demo = 0;
  }
}

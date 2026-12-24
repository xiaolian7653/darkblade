// 固定步长驱动战斗、击中停顿和动作帧；每次显示刷新只绘制一次。
const tick = 1 / 120;
let remaining = 0,
  previous = 0;
function advanceClock(dt) {
  remaining += dt;
  while (remaining >= tick - 1e-9) {
    dbHandle();
    dbUpdate(tick);
    remaining -= tick;
  }
}
function runFrames(n, dt = 1 / 60) {
  for (let i = 0; i < n; i++) advanceClock(dt);
  dbRender();
}
function loop(now) {
  const dt = previous ? Math.max(0, Math.min(0.083, (now - previous) / 1000)) : tick;
  previous = now;
  advanceClock(dt);
  dbRender();
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => {
  previous = 0;
  if (document.hidden && dbS.sub === 'play') {
    dbS.sub = 'pause';
    dbS.menuSel = 0;
    dbS.press = null;
    dbS.intent = null;
    clearButtons();
  }
});
dbStart();
dbRender();
requestAnimationFrame(loop);

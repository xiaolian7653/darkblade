// 动作层音效由首次按键或触屏操作开启。
let AC, master, fxBus;
const clips = {},
  lastSound = {},
  soundStats = { count: 0, events: {}, errors: [] };
const volume = { fx: 80, off: false };
try {
  const saved = JSON.parse(localStorage.getItem('darkblade.mixer.v1'));
  if (Number.isFinite(saved?.fx)) volume.fx = clamp(saved.fx, 0, 100);
  volume.off = saved?.off === true;
} catch {}
const audioTime = () => AC.currentTime;
const bytes = (id) => Uint8Array.from(atob(soundBank[id]), (c) => c.charCodeAt(0));
function audioInit() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    const limiter = AC.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 8;
    limiter.ratio.value = 9;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;
    limiter.connect(AC.destination);
    function channel(to) {
      const v = AC.createGain();
      v.connect(to);
      return v;
    }
    master = channel(limiter);
    fxBus = channel(master);
    master.gain.value = 0;
    mix(false);
  }
  if (AC.state === 'suspended' || AC.state === 'interrupted') AC.resume().catch(() => {});
}
function mix(save = true) {
  if (save)
    try {
      localStorage.setItem('darkblade.mixer.v1', JSON.stringify(volume));
    } catch {}
  if (!AC) return;
  const t = audioTime();
  master.gain.setTargetAtTime(volume.off || document.hidden ? 0 : 0.91, t, 0.012);
  fxBus.gain.setTargetAtTime(volume.fx / 100, t, 0.02);
}
function readEffect(id) {
  if (!clips[id]) {
    const numbers = new Int16Array(bytes(id).buffer);
    const b = AC.createBuffer(1, numbers.length, 22050),
      ch = b.getChannelData(0);
    for (let i = 0; i < numbers.length; i++) ch[i] = numbers[i] / 32768;
    clips[id] = b;
  }
  return clips[id];
}
function playSample(id, amp = 1, rate = 1, e = null) {
  if (!AC || volume.off || !volume.fx || document.hidden || !soundBank[id]) return;
  const t = audioTime();
  if (t - (lastSound[id] ?? -1) < (id === 17 ? 0.092 : 0.042)) return;
  lastSound[id] = t;
  const src = AC.createBufferSource(),
    v = AC.createGain();
  src.buffer = readEffect(id);
  src.playbackRate.value = rate;
  v.gain.value = amp * (e?.team ? 0.68 : 1);
  src.connect(v);
  if (e && AC.createStereoPanner) {
    const pan = AC.createStereoPanner();
    pan.pan.value = clamp((e.x * scale - dbS.camX - 640) / 1150, -0.65, 0.65);
    v.connect(pan);
    pan.connect(fxBus);
  } else v.connect(fxBus);
  src.start(t);
  soundStats.count++;
  soundStats.events[id] = (soundStats.events[id] || 0) + 1;
}
function impactBass(hard) {
  const t = audioTime();
  if (t - (lastSound.bass ?? -1) < 0.05) return;
  lastSound.bass = t;
  const osc = AC.createOscillator(),
    v = AC.createGain();
  osc.frequency.setValueAtTime(hard ? 142 : 183, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(hard ? 0.34 : 0.17, t + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0001, t + (hard ? 0.215 : 0.12));
  osc.connect(v);
  v.connect(fxBus);
  osc.start(t);
  osc.stop(t + 0.23);
}
function dbSfx(n, e) {
  if (!AC || volume.off || !volume.fx || document.hidden) return;
  const p = dbS.pl,
    a = p.a;
  if (n === 'hit' || n === 'hit2' || n === 'hurt') {
    const hard = n !== 'hit';
    // 某些大招的动作自带劈砍声。补足接触冲击，避免重放同一采样。
    const id = n === 'hurt' ? 5 : hard ? 2 : dbS.combo % 2 ? 26 : 1;
    if (!p.ult || a === 67) playSample(id, hard ? 0.92 : 0.76, 0.97 + (dbS.combo % 4) * 0.035, e);
    impactBass(hard);
    return;
  }
  const spec = {
    jump: [12, 0.42, 1.24],

    orb: [21, 0.43, 1.13],
    ui: [40, 0.8, 1],
    guard: [9, 0.85, 1],
    die: [6, 0.47, 0.91],
    warn: [41, 0.58, 0.87],
    boss: [37, 0.63, 0.87],
    fall: [36, 0.65, 0.9],
    wave: [42, 0.72, 1],
    swing: [10, 0.58, 1],
    skill: [35, 0.85, 1],
  };
  if (spec[n]) playSample(...spec[n], e);
}
function soundFrame(e) {
  if (!AC) return;
  // 地面翻滚仅在首次位移时播放一次，空中闪避独立处理。
  if (e.a === 13 || e.a === 14) {
    if (e.a === 13 && e.i === 1) playSample(12, 0.72, 1, e);
    if (e.a === 14 && e.i === 0) playSample(30, 0.61, 1, e);
    return;
  }
  if (e.a === 32) return;
  for (const token of frame(e).layers) {
    const id = token[0] - 279;
    if (id < 1 || id > 37 || !soundBank[id]) continue;
    let gain =
      {
        2: 0.65,
        3: 0.8,
        8: 0.52,
        9: 0.91,
        10: 0.68,
        12: 0.43,
        13: 0.52,
        14: 0.87,
        15: 0.7,
        16: 0.28,
        17: 0.49,
        20: 0.6,
        30: 0.64,
        35: 0.92,
      }[id] ?? 0.64;
    if (id === 17 && e.team) gain *= 0.38;
    const rate = id === 10 ? 1.09 - 0.05 * ((e.a + e.i) % 5) : id === 17 ? (e.i === 1 ? 1.08 : 0.94) : 1;
    playSample(id, gain, rate, e);
  }
}
function soundInfo() {
  return { volume: { ...volume }, state: AC?.state, stats: soundStats };
}
document.addEventListener('visibilitychange', () => mix(false));
let audioDrag = null;
const sliderStart = 365,
  sliderWidth = 525;
function setSlider(x) {
  volume.fx = Math.round(clamp((x - sliderStart) / sliderWidth, 0, 1) * 20) * 5;
  volume.off = false;
  mix(false);
}
function audioClick(x, y, id) {
  if (y < 451 || y > 506) return false;
  if (x >= 943 && x <= 1059) {
    volume.off = !volume.off;
    mix();
    dbSfx('ui');
    return true;
  }
  if (x < sliderStart - 14 || x > sliderStart + sliderWidth + 14) return false;
  audioDrag = { id };
  cv.setPointerCapture(id);
  setSlider(x);
  return true;
}
function drawMixer() {
  const width = (volume.fx * sliderWidth) / 100;
  uiText('音效  ' + volume.fx, 247, 485, 17, '#aee0eb');
  g.fillStyle = '#284859';
  g.fillRect(sliderStart, 475, sliderWidth, 6);
  g.fillStyle = '#ffce91';
  g.fillRect(sliderStart, 475, width, 6);
  blob(g, sliderStart + width, 478, 8, '#ffe3b6');
  panel(943, 456, 116, 43, '#153748', '#416478');
  uiText(volume.off ? 'M  开声' : 'M  静音', 1001, 484, 17, '#ffe2b2', 'center');
}

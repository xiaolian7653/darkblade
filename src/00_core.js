const W = 1280,
  H = 720,
  TAU = Math.PI * 2,
  D = Math.PI / 180;
const FONT = '"KaiTi","STKaiti","Kaiti SC","Songti SC","SimSun",serif';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (a) => a[(Math.random() * a.length) | 0];
function rng(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cv = document.getElementById('game'),
  g = cv.getContext('2d');
let DPR = 1;
function fit() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
}
addEventListener('resize', fit);
fit();

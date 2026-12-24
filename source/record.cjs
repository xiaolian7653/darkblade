// 浏览器原帧 + 同一套音频逻辑，使用 Web Audio 离线时钟保证录制声画同步。
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path');
const { spawn, spawnSync } = require('node:child_process'),
  { once } = require('node:events');
(async () => {
  const exe = process.argv[2] || 'ffmpeg',
    browser = await chromium.launch();
  // 录下开场、守卫补位和首领破土。中间的普通战斗按实际击杀数跳过。
  const shots = [
    ['k', 85],
    ['j', 133],
    ['boss', 133],
  ];
  const frames = shots.reduce((n, s) => n + s[1], 0) + 13;
  const tmp = fs.mkdtempSync(path.join(__dirname, '_drafts-'));
  const video = path.join(tmp, 'v.mp4'),
    audio = path.join(tmp, 'a.raw');
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const src = fs.readFileSync(path.resolve(__dirname, process.argv[3] || 'index.html'), 'utf8').replace(
      '<script>',
      `<script>
     window.requestAnimationFrame=()=>0;let seed=1234;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     window.recT=0;
     window.offline=new OfflineAudioContext(2,${frames}*1600,48000);
     window.AudioContext=function(){
      return new Proxy(window.offline,{get(target,key){
        if(key==='currentTime')return window.recT;
        if(key==='state')return 'running';
        const v=target[key];
        return typeof v==='function'?v.bind(target):v;
      }});
     };
    `,
    );
    await p.setContent(src);

    const enc = spawn(
      exe,
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        '30',
        '-i',
        'pipe:0',
        '-vf',
        'format=yuv420p',
        '-c:v',
        'libx264',
        '-crf',
        '16',
        '-preset',
        'veryfast',
        video,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const end = once(enc, 'close');
    let index = 0;
    async function grab(n) {
      for (let i = 0; i < n; i++) {
        const data = await p.evaluate((k) => {
          window.recT = k / 30;
          const s = __DB.st,
            e = s.ens[0];
          if (s.drill && e.mode === 'warn' && e.plan < 0.105 && s.pl.mode !== 'guard') {
            for (const type of ['keydown', 'keyup'])
              window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyK' }));
          }
          __DB.run(2);
          return document.getElementById('game').toDataURL('image/jpeg', 0.962).split(',')[1];
        }, index++);
        if (!enc.stdin.write(Buffer.from(data, 'base64'))) await once(enc.stdin, 'drain');
      }
    }
    await grab(13);
    for (const [key, n] of shots) {
      if (key === 'boss') {
        await p.keyboard.down('j');
        await p.keyboard.press('m');
        await p.evaluate(() => {
          for (let n = 0; n < 3700; n += 3) {
            if (__DB.st.kills >= 11) break;
            __DB.run(3);
          }
          if (__DB.st.kills !== 11) throw Error('未抵达守墓人出场条件');
        });
        await p.keyboard.up('j');
        await p.keyboard.press('m');
        await p.keyboard.down('k');
      } else await p.keyboard.down(key);
      await grab(n);
      console.log(key, await p.evaluate(() => [__DB.st.history.join(' '), __DB.st.drill?.points]));
      await p.keyboard.up(key === 'boss' ? 'k' : key);
    }
    enc.stdin.end();
    if ((await end)[0]) throw Error('Video encoder failed');
    const data = await p.evaluate(async () => {
      const b = await window.offline.startRendering(),
        l = b.getChannelData(0),
        r = b.getChannelData(1);
      const pcm = new Int16Array(2 * l.length);
      for (let i = 0; i < l.length; i++) {
        const gain = 32700 * Math.min(1, (l.length - i) / 19000);
        pcm[i * 2] = gain * Math.max(-1, Math.min(1, l[i]));
        pcm[i * 2 + 1] = gain * Math.max(-1, Math.min(1, r[i]));
      }
      const arr = new Uint8Array(pcm.buffer);
      let s = '';
      for (let i = 0; i < arr.length; i += 16384) s += String.fromCharCode(...arr.subarray(i, i + 16384));
      return btoa(s);
    });
    const info = await p.evaluate(() => __DB.audio());
    console.log(index, info, errors);
    if (errors.length || !info.stats.count || info.stats.errors.length) throw Error('Render error');
    fs.writeFileSync(audio, Buffer.from(data, 'base64'));
    const r = spawnSync(
      exe,
      [
        '-v',
        'error',
        '-y',
        '-i',
        video,
        '-f',
        's16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        audio,
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        process.argv[4] || 'preview.mp4',
      ],
      { stdio: 'inherit' },
    );
    if (r.status) throw Error('Mux failed');
    fs.unlinkSync(video);
    fs.unlinkSync(audio);
    fs.rmdirSync(tmp);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

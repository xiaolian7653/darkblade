const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const url = require('node:url').pathToFileURL(
  require('node:path').resolve(__dirname, process.argv[2] || 'index.html'),
).href;
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      let seed = 1234;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const base = window.AudioContext;
      window.looping = 0;
      window.AudioContext = class extends base {
        createBufferSource() {
          const source = super.createBufferSource(),
            start = source.start.bind(source);
          source.start = (...args) => {
            if (source.loop) window.looping++;
            return start(...args);
          };
          return source;
        }
        createDynamicsCompressor() {
          const v = super.createDynamicsCompressor();
          window.meter = this.createAnalyser();
          v.connect(window.meter);
          return v;
        }
      };
    });
    await p.goto(url);
    const run = (n) => p.evaluate((n) => __DB.run(n), n);
    const info = () => p.evaluate(() => __DB.audio());
    const press = async (k) => {
      await p.keyboard.press(k);
      await run(1);
    };
    const rms = () =>
      p.evaluate(() => {
        const d = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(d);
        return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
      });
    async function quiet() {
      await p.waitForTimeout(1450);
      const v = await rms();
      console.log('Idle RMS', v);
      assert(v < 0.0002);
    }
    await press('d');
    await quiet();
    await press('p');

    await p.mouse.move(445, 478);
    await p.mouse.down();
    await p.mouse.move(628, 478, { steps: 4 });
    await p.mouse.up();
    await run(1);
    assert.equal((await info()).volume.fx, 50);
    await p.mouse.click(1000, 475);
    await run(1);
    assert((await info()).volume.off);
    await press('r');
    await press('t');
    await press('1');
    await run(120);
    await p.waitForTimeout(400);
    assert((await rms()) < 0.0002);
    await press('m');
    await quiet();
    await press('1');
    await run(60);
    await p.waitForTimeout(85);
    const fx = await rms();
    console.log('Combat RMS', fx);
    assert(fx > 0.001);
    assert((await info()).stats.events['10']);
    await run(75);
    await quiet();
    await press('8');
    await run(120);
    assert((await info()).stats.events['8']);
    await press('t');
    await p.keyboard.down('j');
    await run(3600);
    await p.keyboard.up('j');
    assert.equal(await p.evaluate(() => __DB.st.sub), 'win');
    await quiet();
    await press('Enter');
    await press('d');
    await run(5400);
    assert.equal(await p.evaluate(() => __DB.st.sub), 'over');
    await quiet();
    assert.equal(await p.evaluate(() => window.looping), 0);
    console.log(await info());
    assert.deepEqual((await info()).stats.errors, []);
    assert.deepEqual(errors, []);
    await p.reload();
    assert.equal((await info()).volume.fx, 50);
    console.log('Audio OK');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

// 使用真实页面和输入事件。只接管刷新时钟，不直接设置人物状态。
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const url = require('url').pathToFileURL(
  require('path').resolve(__dirname, process.argv[2] || 'index.html'),
).href;
(async () => {
  const browser = await chromium.launch(),
    errors = [];
  try {
    async function open(hasTouch = false) {
      const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch });
      p.on('pageerror', (e) => errors.push(e.message));
      await p.addInitScript(() => {
        window.requestAnimationFrame = () => 0;
        let seed = 1234;
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      });
      await p.goto(url);
      return p;
    }
    let page = await open();
    const run = (n = 1, hz = 60) => page.evaluate(([n, hz]) => __DB.run(n, 1 / hz), [n, hz]);
    const key = async (k) => {
      await page.keyboard.press(k);
      await run();
    };
    const status = () =>
      page.evaluate(() => {
        const s = __DB.st,
          p = s.pl;
        return {
          a: p.a,
          i: p.i,
          x: p.x,
          y: p.y,
          hp: p.hp,
          wp: p.wp,
          solo: s.solo,
          practice: s.practice,
          sub: s.sub,
          t: s.time,
          k: s.kills,
          actions: s.history,
          hits: s.record.map((r) => r.slice(0, 2)),
        };
      });
    const hold = async (k, n) => {
      await page.keyboard.down(k);
      await run(n);
      await page.keyboard.up(k);
    };
    await key('t');
    assert((await status()).practice);
    const expected = [
      [5, 6, 7, 8, 9],
      [13, 71, 55],
      [10, 11, 12],
      [123, 78, 89, 66, 67],
      [34],
      [97],
      [47],
      [32, 29, 52],
      [5, 6, 7, 98, 99],
    ];
    let baseline = [];
    for (const hz of [30, 60, 120]) {
      const result = [];
      for (let n = 1; n <= 9; n++) {
        await key(String(n));
        await run(hz * 4, hz);
        const s = await status();
        for (const a of expected[n - 1])
          assert(s.actions.includes(a), 'demo ' + n + ': ' + JSON.stringify(s));
        assert(s.hits.length > 0 && s.y === 0);
        if (n === 1)
          assert.deepEqual(s.hits, [
            [5, 3],
            [6, 3],
            [7, 2],
            [7, 7],
            [8, 2],
            [9, 3],
          ]);
        result.push(s.hits);
      }
      if (hz === 30) baseline = result;
      else assert.deepEqual(result, baseline);
      console.log(
        hz + ' Hz',
        result.map((v) => v.length),
      );
    }
    await key('r');
    await hold('j', 100);
    assert.deepEqual((await status()).hits.slice(0, 6), baseline[0]);
    await key('r');
    await key('Shift');
    await hold('j', 41);
    assert((await status()).actions.includes(55));
    await key('r');
    await key('w');
    await run(6);
    await hold('j', 52);
    assert((await status()).actions.includes(12));
    await key('r');
    await page.keyboard.down('s');
    await key('j');
    await page.keyboard.up('s');
    await run(180);
    assert((await status()).actions.includes(89));
    await key('r');
    await key('g');
    await page.mouse.click(640, 380);
    await run(44);
    assert((await status()).actions.includes(34));
    await key('r');
    await key('h');
    await page.keyboard.down('k');
    for (let i = 0; i < 100 && (await status()).a !== 29; i++) await run();
    assert.equal((await status()).a, 29);
    await key('j');
    await page.keyboard.up('k');
    await run(29);
    assert((await status()).actions.includes(52));
    await key('1');
    await key('z');
    await key('v');
    const s = await status();
    assert(s.solo);
    await run(10);
    assert.deepEqual(await status(), s);
    await key('x');
    assert.equal((await status()).i, s.i + 1);
    await key('v');
    await key('z');
    await key('r');
    for (let i = 0; i < 42; i++) await key('q');
    assert.equal((await status()).wp, 15);
    await key('t');
    await hold('j', 20);
    const prior = await status();
    await key('t');
    await key('2');
    await run(95);
    await key('t');
    const post = await status();
    assert(!post.practice && post.t - prior.t < 0.05 && post.hp === prior.hp);
    await key('p');
    assert.equal((await status()).sub, 'pause');
    await key('r');
    await hold('j', 3600);
    let end = await status();
    console.log('campaign', end.k, end.hp, end.sub);
    assert.equal(end.sub, 'win');
    assert.equal(end.k, 12);
    await key('Enter');
    assert.equal((await status()).k, 0);
    await page.close();
    page = await open(true);
    await page.touchscreen.tap(1000, 45);
    await run();
    assert((await status()).practice);
    await page.touchscreen.tap(1120, 600);
    await run(25);
    assert((await status()).hits.length >= 1);
    await page.touchscreen.tap(551, 557);
    await run(110);
    assert((await status()).actions.includes(55));
    await page.touchscreen.tap(1000, 45);
    await run();
    assert(!(await status()).practice);
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

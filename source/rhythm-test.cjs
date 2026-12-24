const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const path = require('node:path'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'index.html')).href);
    const run = (n = 1) => p.evaluate((n) => __DB.run(n), n);
    const key = async (k) => {
      await p.keyboard.press(k);
      await run();
    };
    const status = () =>
      p.evaluate(() => {
        const s = __DB.st,
          e = s.ens[0],
          p = s.pl;
        return {
          player: p.mode,
          reply: p.reply,
          mode: e.mode,
          plan: e.plan,
          a: e.a,
          dizzy: e.dizzy,
          stun: e.stun,
          parries: s.parries,
          drill: s.drill,
          hist: s.history,
          dist: Math.abs(p.x - e.x),
        };
      });
    const until = async (ok, max = 160) => {
      for (let i = 0; i < max; i++) {
        const s = await status();
        if (ok(s)) return;
        await run();
      }
      assert.fail(JSON.stringify(await status()));
    };
    const shot = async (name) => {
      if (process.env.BATTLE_SHOTS)
        await p.screenshot({ path: path.join(process.env.BATTLE_SHOTS, name + '.png') });
    };
    // 只走近敌人，不攻击。记录路上每一个模拟步。
    await p.keyboard.down('d');
    await run(11);
    await p.keyboard.up('d');
    const approach = await p.evaluate(() => {
      const seen = new Set();
      for (let i = 0; i < 202; i++) {
        __DB.run(1, 1 / 120);
        for (const enemy of __DB.st.ens) {
          if (enemy.dizzy || enemy.stun || enemy.a === 28) throw new Error('False stun ' + enemy.mode);
          seen.add(enemy.mode);
        }
      }
      return [...seen];
    });
    assert(approach.includes('warn') && approach.includes('attack'));
    await key('t');
    await key('h');
    await p.keyboard.down('k');
    await run();
    await until((s) => s.mode === 'warn' && s.plan < 0.18);
    await key('j');
    await run(24);
    let s = await status();
    assert(s.reply > 0);
    assert(!s.hist.includes(52));
    assert.equal(s.dizzy, 0);
    await key('j');
    await until((s) => s.dizzy > 0);
    assert((await status()).hist.includes(52));
    await p.keyboard.up('k');
    await run(105);
    assert.equal((await status()).dizzy, 0);
    await key('r');
    await key('h');
    await until((s) => s.mode === 'warn' && s.plan < 0.09);
    await key('k');
    await until((s) => s.parries === 1);
    await p.keyboard.down('d');
    await key('j');
    await until((s) => s.hist.includes(41));
    await p.keyboard.up('d');
    assert(!(await status()).hist.includes(52));
    await run(20);
    assert((await p.evaluate(() => __DB.st.record.map((x) => x[0]))).includes(41));
    await key('b');
    await until((s) => s.mode === 'warn' && s.plan < 0.34);
    await shot('ready');
    for (let i = 0; i < 5; i++) {
      await until((s) => s.mode === 'warn' && s.plan < 0.09);
      if (i === 0) await shot('gold');
      await key('k');
      await until((s) => s.drill.results.length === i + 1);
      if (i === 1) await shot('perfect');
    }
    s = await status();
    console.log(s.drill);
    assert.equal(s.drill.points, 10);
    assert.equal(s.parries, 5);
    await run(50);
    await shot('result');
    await key('b');
    await p.keyboard.down('k');
    await run(850);
    await p.keyboard.up('k');
    s = await status();
    console.log(s.drill);
    assert.equal(s.drill.points, 5);
    await key('b');
    await run(860);
    s = await status();
    console.log(s.drill);
    assert.equal(s.drill.points, 0);
    assert.equal(s.drill.results.length, 5);
    await key('r');
    await p.touchscreen.tap(826, 101);
    await run();
    await until((s) => s.mode === 'warn' && s.plan < 0.09);
    await p.touchscreen.tap(1180, 430);
    await run(12);
    assert.equal((await status()).drill.points, 2);
    await p.touchscreen.tap(826, 101);
    await run();
    assert.equal((await status()).drill, null);
    await key('r');
    await key('Shift');
    const xs = await p.evaluate(() =>
      Array.from({ length: 22 }, () => {
        __DB.run(1, 1 / 120);
        return __DB.st.pl.x;
      }),
    );
    assert(xs.slice(1).every((x, i) => Math.abs(x - xs[i]) < 20));
    assert.deepEqual(errors, []);
    console.log('OK: approach, counter input, defense trials, touch, root motion.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

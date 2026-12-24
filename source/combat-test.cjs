// Run against either build. Use browser input, then inspect the frame log and state.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url'),
  path = require('node:path');
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'index.html')).href);
    const run = (n = 1) => p.evaluate((n) => __DB.run(n), n);
    const press = async (k) => {
      await p.keyboard.press(k);
      await run();
    };
    const read = () =>
      p.evaluate(() => {
        const S = __DB.st,
          P = S.pl,
          q = S.ens[0];
        return {
          a: P.a,
          i: P.i,
          mode: P.mode,
          reply: P.reply,
          f: P.f,
          enemy: q.mode,
          stun: q.stun,
          bleed: q.bleed,
          slow: q.slow,
          hp: q.hp,
          qi: P.qi,
          actions: S.history,
          record: S.record,
          sounds: __DB.audio().stats.events,
        };
      });
    const until = async (fn, limit = 135) => {
      const ok = await p.evaluate(
        ([code, limit]) => {
          const condition = new Function('s', 'return ' + code);
          for (let i = 0; i < limit; i++) {
            if (condition(__DB.st)) return true;
            __DB.run(1);
          }
          return false;
        },
        [fn, limit],
      );
      assert(ok, fn + ' ' + JSON.stringify(await read()));
    };
    const shot = async (name) => {
      if (process.env.BATTLE_SHOTS)
        await p.screenshot({ path: path.join(process.env.BATTLE_SHOTS, name + '.png') });
    };
    await press('t');
    for (const stage of [6, 7, 8]) {
      await press('r');
      await p.keyboard.down('j');
      await until('s.pl.a===' + stage + ' && s.pl.i===1');
      await press('s');
      await p.keyboard.up('j');
      await until('s.pl.a===98 && !!s.pl.pin');
      let st = await read();
      assert.equal(st.enemy, 'pinned');
      assert(!st.actions.includes(123));
      await run(26);
      assert.equal((await read()).enemy, 'pinned');
      if (stage === 7) await shot('pin');
      await until('s.pl.a===99');
      st = await read();
      assert.equal(st.enemy, 'down');
      assert(st.bleed > 0);
      assert.equal(st.record.filter((x) => x[0] === 99).length, 1);
      await run(126);
      const done = await read();
      assert.equal(done.bleed, 0);
      assert.equal(st.hp - done.hp, 48);
      assert.equal(done.enemy, 'free');
    }
    await press('r');
    await p.keyboard.down('j');
    await until('s.pl.a===6');
    await press('ArrowDown');
    await p.keyboard.up('j');
    await until('!!s.pl.pin');
    await press('d');
    await run(4);
    await press('d');
    await until('s.pl.a===91&&s.pl.i===2');
    const extension = await read();
    assert(extension.slow > 0 && extension.enemy === 'down');
    assert(!extension.actions.includes(99));
    assert.equal(extension.record.filter((x) => x[0] === 90).length, 5);
    await press('r');
    await press('h');
    await p.keyboard.down('k');
    await run();
    assert.equal((await read()).a, 32);
    await shot('guard');
    await until('s.pl.reply>0');
    await shot('block');
    const guarded = await read();
    assert(guarded.qi < 100 && guarded.enemy === 'hurt' && guarded.stun > 0.3);
    await press('j');
    await until('s.ens[0].dizzy>0');
    await p.keyboard.up('k');
    await run(32);
    assert.equal((await read()).enemy, 'hurt');
    await press('r');
    await press('h');
    await p.keyboard.down('a');
    await p.keyboard.down('k');
    await run(3);
    await p.keyboard.up('a');
    await until("s.pl.mode==='hurt'");
    assert.equal((await read()).reply, 0);
    await p.keyboard.up('k');
    await press('r');
    await press('h');
    await until("s.ens[0].mode==='warn'");
    await press('j');
    await until("s.ens[0].mode==='hurt'");
    await run(16);
    const stunned = await read();
    assert(stunned.enemy === 'hurt' && stunned.stun > 0);
    await shot('stagger');
    await p.keyboard.down('k');
    await run(15);
    assert.equal((await read()).mode, 'guard');
    await p.keyboard.up('k');
    await press('r');
    await p.keyboard.down('j');
    await until('s.pl.a===6');
    await p.keyboard.down('k');
    await run(31);
    assert.equal((await read()).mode, 'guard');
    await p.keyboard.up('j');
    await p.keyboard.up('k');
    await press('r');
    await p.waitForTimeout(100);
    const counts = (await read()).sounds;
    await press('a');
    await press('a');
    await run(5);
    const dash = await read();
    assert.equal(dash.a, 13);
    assert.equal(dash.f, -1);
    assert.equal(dash.sounds[12], (counts[12] || 0) + 1);
    assert.equal(dash.sounds[11], counts[11]);
    await press('r');
    await press('w');
    await run(5);
    await press('Shift');
    await run(3);
    const flying = await read();
    assert.equal(flying.a, 14);
    assert.equal(flying.sounds[30], (counts[30] || 0) + 1);
    await press('r');
    await press('8');
    await run(240);
    assert.equal((await read()).record.filter((x) => x[0] === 52).length, 1);
    await press('r');
    await p.mouse.click(1172, 155);
    await run(186);
    assert((await read()).actions.includes(99));
    assert.deepEqual(errors, []);
    console.log(
      'OK: wound x3, follow-up, block/counter, rear hit, stun, guard cancel, ground and air dodge, drills.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

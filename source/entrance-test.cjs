// 实际键盘输入驱动整场战斗，检查出生、依次补位、首领及通关条件。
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
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      let seed = 1234;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await p.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'index.html')).href);
    const run = (n) => p.evaluate((n) => __DB.run(n), n);
    const press = async (key) => {
      await p.keyboard.press(key);
      await run(1);
    };
    const state = () =>
      p.evaluate(() => {
        const s = __DB.st;
        return [s.pl.x, s.issued, s.ens.map((e) => [e.mode, e.i, e.x, e.hp]), s.kills];
      });
    await run(120);
    const opening = await state();
    assert.equal(opening[1], 1);
    assert.equal(opening[2][0][0], 'buried');
    await p.keyboard.down('d');
    await run(39);
    await p.keyboard.up('d');
    await run(4);
    const before = await state();
    assert.equal(before[2][0][0], 'rising');
    assert(Math.abs(before[0] - before[2][0][2]) < 12);
    await press('p');
    await run(90);
    assert.deepEqual(await state(), before);
    await press('p');
    await press('t');
    assert.equal((await state())[2][0][0], 'free');
    await run(120);
    await press('t');
    await run(19);
    const backed = await state();
    assert.equal(backed[2][0][0], 'stepOut');
    await run(23);
    const clear = await state();
    assert(Math.abs(clear[0] - clear[2][0][2]) >= 24);
    await press('p');
    await press('r');
    await p.keyboard.down('a');
    await run(100);
    await p.keyboard.up('a');
    const wall = await state();
    assert.equal(wall[0], 24);
    assert(wall[2].every((e) => e[2] >= 24 && e[2] <= 933));
    await press('p');
    await press('r');
    await p.keyboard.down('j');
    const result = await p.evaluate(() => {
      const s = __DB.st,
        log = new Map();
      let max = 0;
      for (let i = 0; i < 3600 && s.sub === 'play'; i += 4) {
        for (const e of s.ens) {
          if (!log.has(e.spawnNo)) {
            if (e.mode !== 'buried') throw Error('missing warning');
            if (e.boss && (s.kills !== 11 || s.ens.length !== 1)) throw Error('early boss');
            log.set(e.spawnNo, {
              modes: [],
              wave: s.wave,
              action: e.arrival,
              boss: e.boss,
              origin: e.origin,
            });
          }
          const row = log.get(e.spawnNo);
          if (row.modes.at(-1) !== e.mode) row.modes.push(e.mode);
          if (['rising', 'buried', 'stepOut'].includes(e.mode)) {
            if (e.hp !== e.maxHp || e.stun || e.dizzy || s.pl.pin === e || s.pl.focus === e)
              throw Error('entry hit');
            if (e.mode !== 'stepOut' && e.x !== row.origin) throw Error('moving spawn');
            if (e.mode === 'rising' && e.a !== row.action) throw Error('wrong entrance');
          }
        }
        const alive = s.ens.filter((e) => !e.dead);
        max = Math.max(max, alive.length);
        if (alive.length + s.kills !== s.issued) throw Error('bad count');
        __DB.run(4);
      }
      return { max, rows: [...log.values()], kills: s.kills, sub: s.sub };
    });
    await p.keyboard.up('j');
    assert.equal(result.sub, 'win');
    assert.equal(result.max, 3);
    assert.equal(result.rows.length, 12);
    assert.equal(result.kills, 12);
    assert(result.rows.at(-1).boss);
    assert.deepEqual(
      result.rows.slice(0, 2).map((r) => r.action),
      [15, 16],
    );
    for (const r of result.rows) assert.deepEqual(r.modes.slice(0, 2), ['buried', 'rising']);
    assert.deepEqual(errors, []);
    console.log('Entry OK: pause, practice, occupied grave, boundary, 12 arrivals, cap 3, boss last.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

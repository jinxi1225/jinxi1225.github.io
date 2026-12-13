// node --test tests/save.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const levels = require('../levels.js');
const Save = require('../save.js');

let raw;
test.beforeEach(() => {
  raw = null;
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (key, value) => { raw = value; }
  };
});
test.afterEach(() => { delete globalThis.localStorage; });

test('missing or malformed saves restore fresh defaults', () => {
  const data = Save.load();
  assert.equal(data.last, null);
  assert.equal(data.unlocked, 1);
  assert.deepEqual(data.best, []);
  const old = Save.load();
  old.look.body = 2;
  old.best.push(null);
  for (raw of ['{', 'null', '[]', '42', '"abc"']) assert.deepEqual(Save.load(), data);
});

test('storage access denied or quota exhausted never blocks gameplay', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('Storage denied'); }
  });
  const data = Save.load();
  assert.equal(data.lang, 'en');
  assert.equal(Save.write(data), false);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { setItem() { throw new Error('Quota exceeded'); } }
  });
  assert.equal(Save.write(data), false);
});

test('invalid fields are isolated and cannot set an invalid Continue level', () => {
  raw = JSON.stringify({
    lang: 'zh', name: ' 小明\n', volume: -1, unlocked: -1, last: 999, sfx: 'true',
    look: { hair: 9, shirt: 'url(evil)', body: 1, bag: '#234abc' },
    best: [{ stars: 4, turn: 15 }], extra: 1
  });
  const d = Save.load();
  assert.deepEqual(d.look, { body: 1, hair: 0, shirt: '#fff2ce', bag: '#234abc' });
  assert.deepEqual([d.lang, d.name, d.volume, d.unlocked, d.last, d.sfx], ['zh', '小明', 0, 1, null, true]);
  assert.equal(d.best[0], null);
  assert.ok(!('extra' in d));
});

test('gold, budget and par thresholds are inclusive on all levels', () => {
  levels.forEach(({ gold, par, budget }, k) => {
    const score = (turn, used) => Save.stars(k, { turn, used, over: 'win' });
    assert.equal(score(gold, budget), 3);
    assert.equal(score(gold, budget + 1), 2);
    assert.equal(score(par, budget + 1), 2);
    assert.equal(score(par + 1, 0), 1);
    assert.equal(Save.stars(k, { turn: 1, used: 0, over: 'lose' }), 0);
  });
});

test('progression, ranking, appearance, settings and reset survive a reload', () => {
  const d = Save.load();
  const settings = { lang: 'zh', music: false, sfx: false, volume: 0, reduced: true };
  Object.assign(d, settings, { name: '阿夏', tutorial: true, look: { body: 2, hair: 3, shirt: '#011223', bag: '#0ff00b' } });
  Save.record(d, 0, { over: 'lose' });
  assert.equal(d.last, null);
  assert.equal(d.unlocked, 1);
  levels.forEach(({ gold }, k) => {
    Save.record(d, k, { over: 'win', turn: gold, used: 0, broken: 0, moves: gold });
    assert.equal(d.unlocked, Math.min(k + 2, levels.length));
    assert.equal(d.last, d.unlocked - 1);
  });
  const { gold, budget } = levels[0];
  Save.record(d, 0, { over: 'win', turn: gold - 1, used: budget + 1, broken: 0, moves: 1 });
  assert.equal(d.best[0].turn, gold);
  Save.record(d, 0, { over: 'win', turn: gold - 1, used: 0, broken: 0, moves: gold - 1 });
  assert.equal(d.best[0].turn, gold - 1);
  assert.equal(d.unlocked, levels.length);
  assert.equal(d.last, 1);
  assert.equal(Save.write(d), true);
  assert.deepEqual(Save.load(), d);
  Save.reset(d);
  assert.equal(Save.write(d), true);
  const cleared = Save.load();
  raw = null;
  assert.deepEqual(cleared, { ...Save.load(), ...settings });
});

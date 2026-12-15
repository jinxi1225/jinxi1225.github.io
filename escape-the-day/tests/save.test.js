// node --test tests/save.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const levels = require('../levels.js');
const Student = require('../assets/student.js');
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
  assert.deepEqual(d.look, { ...Student.preset(1), bag: '#234abc' });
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
  Object.assign(d, settings, { name: '阿夏', tutorial: true, look: { body: 2, hair: 3, dye: '#4269a3', expression: 4, bottom: 1, shirt: '#011223', bag: '#0ff00b' } });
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

test('student presets match the two supplied uniforms and remain independent', () => {
  const boy = Student.preset(1), girl = Student.preset(2);
  assert.deepEqual(Save.load().look, boy);
  assert.deepEqual([boy.hair, boy.shirt, girl.hair, girl.shirt], [0, '#171d40', 1, '#093a24']);
  assert.notEqual(Student.player(boy), Student.player(girl));
  assert.notEqual(Student.player(girl), Student.player({...girl, bottom: 1}));
  assert.deepEqual(Student.clean({...boy, bottom: 1}), boy);
  assert.deepEqual(Student.clean({...girl, dye: 'url(test)', hair: 90, expression: -1, bottom: 2}), girl);
});

test('a v1.1 save keeps the nickname, unlocked levels, best scores and selected colors', () => {
  const score = {stars: 3, turn: 13, moves: 12, used: 1, broken: 1};
  raw = JSON.stringify({name: 'Alice', lang:'zh', unlocked: 4, last: 3, best: [score], tutorial: true,
    look: {body: 2, shirt: '#589bf5', hair: 0, bag: '#8361c9'}});
  const prefs = Save.load();
  assert.deepEqual(prefs.look, {...Student.preset(2), shirt: '#589bf5', bag: '#8361c9'});
  assert.deepEqual([prefs.name, prefs.lang, prefs.unlocked, prefs.last, prefs.best, prefs.tutorial],
    ['Alice', 'zh', 4, 3, [score], true]);
  prefs.look.hair = 0; // Choosing the side part explicitly survives reload.
  Save.write(prefs);
  assert.deepEqual(Save.load(), prefs);
});

test('all haircuts, hair colors and expressions combine without losing the outfit', () => {
  const fingerprints = new Set();
  for (const [hair] of Student.styles.entries()) {
    for (const dye of Student.dyes) {
      for (const [expression] of Student.faces.entries()) {
        const look = {...Student.preset(2), hair, dye, expression, bottom: 1};
        const image = Student.player(look);
        assert.deepEqual(Student.clean(look), look);
        assert.ok(image.includes(dye) && image.includes(look.shirt) && image.includes(look.bag));
        assert.doesNotMatch(image, /undefined|NaN/);
        fingerprints.add(image);
      }
    }
  }
  assert.equal(fingerprints.size, 216);
});

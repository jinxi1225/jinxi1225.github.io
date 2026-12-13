// node --test tests/routes.test.js
// Regression replays call the exact transition, action list and scoring code used in play.
const test = require('node:test');
const assert = require('node:assert/strict');
const levels = require('../levels.js');
const E = require('../engine.js');
const Save = require('../save.js');
const primary = require('./solutions.json');

// A second path per map. U R D L = move, W = wait. Slot and cell indices start at 0.
const moves = keys => [...keys].map(key => key === 'W'
  ? { t: 'wait' } : { t: 'move', d: 'URDL'.indexOf(key) });
const use = (slot, mode, z) => ({ t: 'item', slot, mode, z });
const alternate = [
  // Throw the breakfast down the trail, then take the west path.
  [...moves('UUU'), use(0, 'lure', 57), ...moves('LUURURURRRR')],
  // Avoid the busy central aisle entirely.
  moves('LUUUUUUUURRRRDRRURR'),
  // Open the eastern partition instead of bracing for Extra Work.
  [...moves('RRRRRDD'), use(0, 'clear', 43), ...moves('RRRDDDRDDRDDL')],
  // Absorb the roar and detour around the west booth.
  [...moves('RUU'), use(0, 'shield', 143), ...moves('ULLUURRUURRRRRRUUURUURR')],
  // Clear a suitcase by hand, then use the upper concourse.
  [...moves('R'), use(0, 'hide', 18), ...moves('RURRDDRW'), { t: 'interact', z: 39 },
    ...moves('RDDRRURRDDRRDDDDDRDDD')]
];

// The primary runs deliberately exercise signature encounters, even if a shorter
// bypass exists. Keep this list in sync when redesigning a route.
const encounters = [
  ['chargeWarning', 'charge', 'crash'],
  ['predict', 'clear'],
  ['extra', 'barrier', 'slow', 'clear'],
  ['roarWarning', 'interrupt', 'roar'],
  ['ambush', 'hide', 'barrier', 'slipped']
];

function replay(k, actions) {
  const l = levels[k];
  let state = E.init(l, k);
  const visited = new Set([state.p]);
  const events = new Set();
  for (const [i, action] of actions.entries()) {
    const msg = `${l.name} turn ${i + 1} ${JSON.stringify(action)}`;
    assert.equal(state.over, '', msg);
    assert.ok(E.legal(state, action), msg);
    assert.ok(E.actions(state).some(a => Object.keys(action).every(key => a[key] === action[key])), msg);
    const next = E.step(state, action);
    assert.equal(next.turn, i + 1, msg);
    assert.notEqual(next.over, 'lose', msg);
    assert.equal(next.used - state.used, Number(action.t === 'item'), msg);
    assert.ok(next.inv.length <= 4, msg);
    assert.equal(next.used + next.inv.length + Object.keys(next.items).length,
      Object.keys(l.items).length, msg);
    // Every special move is continuous. Reaching the exit suppresses the whole enemy phase.
    let cell = state.e;
    for (const z of next.trace) {
      assert.equal(E.dist(next, cell, z), 1, msg);
      assert.notEqual(z, next.p, msg);
      cell = z;
    }
    assert.equal(cell, next.e, msg);
    next.events.forEach(name => events.add(name));
    visited.add(next.p);
    state = next;
  }
  assert.equal(state.p, l.exit);
  assert.equal(state.over, 'win');
  assert.deepEqual(state.trace, []);
  assert.deepEqual(E.actions(state), []);
  return { state, events, visited, stars: Save.stars(k, state) };
}

test('all maps have replays, distinct spawns, reachable items and valid special routes', () => {
  assert.equal(primary.length, levels.length);
  assert.equal(alternate.length, levels.length);
  levels.forEach((l, k) => {
    const s = E.init(l, k);
    assert.equal(new Set([l.p, l.e, l.exit]).size, 3);
    assert.ok(E.path(s, l.p, l.e)?.length);
    assert.deepEqual(new Set(Object.values(l.items)), new Set([0, 1, 2]));
    for (const z of Object.keys(l.items)) assert.ok(E.path(s, l.p, Number(z)), `${l.name} item ${z}`);
    assert.ok(l.gold <= l.par);
    for (const z of l.ambush) {
      assert.ok(E.path(s, l.e, z));
      assert.ok([0, 1, 2, 3].filter(d => E.pass(s, E.adj(s, z, d))).length >= 3, 'ambush junction');
    }
    l.crowd.forEach((z, i) => {
      assert.equal(E.dist(s, z, l.crowd[(i + 1) % l.crowd.length]), 1);
      assert.ok(E.pass(s, z) && l.items[z] === undefined && ![l.p, l.e, l.exit].includes(z));
    });
  });
});

levels.forEach((l, k) => {
  test(`${l.time} ${l.name} · three-star run and alternate path`, t => {
    const a = replay(k, primary[k]);
    const b = replay(k, alternate[k]);
    assert.equal(a.stars, 3);
    assert.ok(b.stars >= 1);
    for (const event of encounters[k]) assert.ok(a.events.has(event), `expected ${event}`);
    // Each run visits at least three different cells, excluding cosmetic waits.
    for (const [one, other] of [[a, b], [b, a]]) {
      assert.ok([...one.visited].filter(z => !other.visited.has(z)).length >= 3);
    }
    const s = E.init(l, k);
    t.diagnostic(`Initial chase distance ${E.path(s, l.p, l.e).length} · ` +
      `${a.state.turn} turns, ${a.state.moves} moves, ${a.state.used} items, ${a.state.broken} cleared, ` +
      `${a.stars} stars · alternate ${b.state.turn} turns, ${b.stars} stars`);
  });
});

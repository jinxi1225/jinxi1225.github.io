// node --test tests/routes.test.js
// Regression replays call the exact transition, action list and scoring code used in play.
const test = require('node:test');
const assert = require('node:assert/strict');
const levels = require('../levels.js');
const E = require('../engine.js');
const Save = require('../save.js');
const primary = require('./solutions.json');

const alternate = require('./alternates.json');
const Items = require('../items.js');

// The primary runs deliberately exercise signature encounters, even if a shorter
// bypass exists. Keep this list in sync when redesigning a route.
const encounters = [
  ['chargeWarning', 'charge', 'clear'],
  ['predict', 'trap', 'slipped', 'clear'],
  ['extra', 'barrier', 'slow', 'clear'],
  ['roarWarning', 'roar', 'slow', 'clear'],
  ['ambush', 'hide', 'clear', 'slipped']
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
    // Some supplies and junctions are on the far side of an item obstacle.
    const open = { ...s, g: s.g.map((v, z) => E.hp(s, z) ? '.' : v) };
    for (const z of Object.keys(l.items)) assert.ok(E.path(open, l.p, Number(z)), `${l.name} item ${z}`);
    assert.ok(l.gold <= l.par);
    for (const z of l.ambush) {
      assert.ok(E.path(open, l.e, z));
      assert.ok([0, 1, 2, 3].filter(d => E.pass(open, E.adj(open, z, d))).length >= 3, 'ambush junction');
    }
    l.crowd.forEach((z, i) => {
      assert.equal(E.dist(s, z, l.crowd[(i + 1) % l.crowd.length]), 1);
      assert.ok(E.pass(s, z) && l.items[z] === undefined && ![l.p, l.e, l.exit].includes(z));
    });
  });
});

// Conservative lower bound. Even a player who can ignore pursuit and open
// all hand-cleared obstacles and boar-breakable rocks for free must use items.
// Flood by cost, giving each remaining breakable only one point (even at 2 HP).
function minimumTools(s) {
  const cost = s.g.map((v,z) => {
    if (v === '#') return Infinity;
    const type = E.tile(s,z);
    if (!E.hp(s,z) || Items.byHand(type,E.hp(s,z))) return 0;
    if (s.l.theme === 'forest' && type !== 'trunk') return 0;
    assert.ok(Items.toolsFor(s.l,type).length, 'missing tool for '+type);
    return 1;
  });
  const best = s.g.map(() => Infinity);
  best[s.p] = 0;
  const queue = [s.p];
  for (let i=0; i<queue.length; i++) {
    const z = queue[i];
    for (let d=0; d<4; d++) {
      const next = E.adj(s,z,d);
      if (next < 0 || best[next] <= best[z]+cost[next]) continue;
      best[next] = best[z]+cost[next];
      queue.push(next);
    }
  }
  return best[s.l.exit];
}

levels.forEach((l, k) => {
  test(l.name+' · even unrestricted hand clearing cannot bypass item use', t => {
    const count = minimumTools(E.init(l,k));
    assert.ok(Number.isFinite(count) && count >= ([1, 1, 2, 1, 2][k] ?? 1));
    t.diagnostic('Item lower bound '+count);
  });
  test(`${l.time} ${l.name} · three-star run and alternate path`, t => {
    const a = replay(k, primary[k]);
    const b = replay(k, alternate[k]);
    assert.ok(a.state.used >= 1 && b.state.used >= 1);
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

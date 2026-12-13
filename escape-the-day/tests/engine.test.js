// Run with "node --test tests/engine.test.js". Fixtures isolate one mechanic at
// a time while using the same characters, item tables and turn engine as play.
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../engine.js");
const levels = require("../levels.js");

const WAIT = {t: "wait"};
const move = d => ({t: "move", d});
const interact = z => ({t: "interact", z});
const use = (mode, z, slot = 0) => ({t: "item", slot, mode, z});
const step = (s, action = WAIT) => E.step(s, action);
function arena(k = 0, p = 40, e = 0) {
  const n = 9;
  return E.init({
    ...levels[k], p, e, n, exit: 80, items: {}, crowd: [], ambush: [],
    types: [], grid: Array(n).fill(".".repeat(n))
  }, k);
}
function place(s, z, kind, code) {
  s.g[z] = code;
  s.l.types[z] = kind;
}
function reject(s, ...commands) {
  const before = JSON.stringify(s);
  for (const a of commands) {
    assert.equal(E.legal(s, a), false, JSON.stringify(a));
    assert.equal(step(s, a), s);
    assert.equal(JSON.stringify(s), before);
  }
}

test("bounds, row wraps, walls, half-cleared barriers and malformed inputs cost no turn", () => {
  const s = arena(0, 0, 80);
  place(s, 1, "tree", "#");
  place(s, 9, "rock", "1");
  s.inv.push(1);
  reject(s, move(0), move(1), move(2), move(3), move(-1), move(1.5), move(4),
    {t: "drink"}, null, interact(1), use("clear", 1), use("clear", 9, 4),
    use("clear", -1), use("clear", 81), use("clear", "9"), use("lure", 9));
  assert.equal(E.adj(s, 8, 1), -1);
  assert.equal(E.pass(s, 81), false);
  assert.deepEqual(E.actions(s), [WAIT, use("clear", 9)]);
});

test("immutable valid turns run exactly one phase, fresh attempts reset every transient", () => {
  const before = E.init(levels[0], 0);
  const json = JSON.stringify(before);
  const s = step(before);
  assert.equal(s.turn, 1);
  assert.deepEqual(s.trace, [s.e]);
  assert.equal(E.dist(s, s.e, before.e), 1);
  assert.equal(JSON.stringify(before), json);
  const again = E.init(levels[0], 0);
  assert.deepEqual(again, before);
  assert.notEqual(again.g, before.g);
  assert.notEqual(again.inv, before.inv);
});

test("BFS breaks ties up, right, down, left and can wait with no path", () => {
  const s = arena(0, 0, 40);
  assert.deepEqual(E.path(s, 40, 32), [31, 32]);
  assert.deepEqual(E.path(s, 40, 50), [41, 50]);
  assert.deepEqual(E.path(s, 40, 48), [49, 48]);
  assert.deepEqual(E.path(s, 40, 40), []);
  for (const z of [31, 39, 41, 49]) place(s, z, "tree", "#");
  assert.equal(E.path(s, 40, 0), null);
  assert.deepEqual(step(s).trace, []);
  assert.equal(step(s).e, 40);
});

test("exit is immediate, occupied exits are losses and ended rounds cannot fire twice", () => {
  for (const [e, result] of [[42, "win"], [41, "lose"]]) {
    const s = arena(0, 40, e);
    s.l.exit = 41;
    s.charge = {type: "charge", d: 3};
    const end = step(s, move(1));
    assert.equal(end.over, result);
    assert.deepEqual(end.trace, []);
    assert.equal(end.e, e);
    assert.equal(end.turn, 1);
    assert.equal(end.moves, 1);
    assert.deepEqual(end.events, [result]);
    assert.deepEqual(E.actions(end), []);
    reject(end, WAIT, move(3));
  }
  assert.equal(step(arena(0, 40, 41)).over, "lose");
});

test("walk-through pickups are free, a full bag leaves the fifth item, enemies ignore loot", () => {
  const s = arena();
  s.inv = [1, 1, 2];
  s.items = {41: 0, 42: 1, 1: 2};
  const a = step(s, move(1));
  assert.equal(a.turn, 1);
  assert.equal(a.e, 1);
  assert.equal(a.items[1], 2);
  assert.deepEqual(a.inv, [1, 1, 2, 0]);
  assert.equal(a.items[41], undefined);
  const b = step(a, move(1));
  assert.equal(b.p, 42);
  assert.equal(b.inv.length, 4);
  assert.equal(b.items[42], 1);
  assert.ok(b.events.includes("full"));
});

test("stone damage does not open a path until the second hit, BFS reroutes immediately", () => {
  const s = arena(0, 40, 38);
  s.inv = [1, 1];
  place(s, 39, "rock", "2");
  for (const z of [29, 47, 37]) place(s, z, "tree", "#");
  assert.equal(E.path(s, 38, 40), null);
  const a = step(s, use("clear", 39));
  assert.equal(E.hp(a, 39), 1);
  assert.equal(a.e, 38);
  assert.equal(a.broken, 0);
  reject(a, move(3));
  const b = step(a, use("clear", 39));
  assert.deepEqual(E.path(b, 38, 40), [39, 40]);
  assert.equal(E.tile(b, 39), "floor");
  assert.equal(b.e, 38);
  assert.equal(b.charge.type, "charge");
  assert.equal(b.used, 2);
  assert.equal(b.broken, 1);
  reject(b, use("clear", 39));
});

test("manual interaction is adjacent only, branch clears bushes only, heavy book does 2 damage", () => {
  const s = arena();
  place(s, 39, "bush", "b");
  place(s, 42, "bush", "b");
  place(s, 41, "trunk", "2");
  s.inv = [2];
  reject(s, interact(42), interact(41), use("clear", 41));
  assert.equal(step(s, use("clear", 39)).g[39], ".");
  assert.equal(step(s, interact(39)).used, 0);
  assert.equal(step(s, interact(39)).broken, 1);
  const b = arena(1);
  b.inv = [0];
  place(b, 31, "books", "2");
  assert.equal(step(b, use("clear", 31)).g[31], ".");
  reject(b, interact(31));
});

test("item modes match their targets and cannot consume one item more than once", () => {
  const s = arena(2);
  s.inv = [0, 2];
  place(s, 39, "papers", "1");
  place(s, 41, "whiteboard", "2");
  reject(s, use("clear", 41), use("shield", 40), use("clear", 40), use("hide", 31));
  const a = step(s, use("clear", 39));
  assert.equal(a.inv.length, 1);
  reject(a, use("clear", 39));
  const b = step(a, use("clear", 41));
  assert.equal(E.hp(b, 41), 1);
  reject(b, use("clear", 41), use("barrier", 39));
});

test("placement cannot trap actors, exit, pickups, other effects or crowd", () => {
  const s = arena(4);
  s.inv = [0, 1];
  s.l.exit = 39;
  s.items[41] = 0;
  s.l.crowd = [31];
  s.e = 49;
  for (const cell of [31, 40, 49, 39, 41, 38, -1]) {
    reject(s, use("barrier", cell), use("trap", cell, 1));
  }
  s.e = 50;
  s.traps[49] = 2;
  reject(s, use("barrier", 49));
});

test("barrier lifetimes include the placement phase and reopen paths", () => {
  for (const [id, phases] of [[0, 2], [2, 3]]) {
    let s = arena(1);
    s.inv = [id];
    s = step(s, use("barrier", 39));
    assert.equal(s.barriers[39], phases - 1);
    assert.equal(E.pass(s, 39), false);
    reject(s, move(3));
    for (let i = 1; i < phases; i++) s = step(s);
    assert.deepEqual(s.barriers, {});
    assert.equal(E.pass(s, 39), true);
  }
});

test("a trap triggers once then costs exactly one movement opportunity", () => {
  const s = arena(1, 40, 38);
  s.inv = [1];
  const a = step(s, use("trap", 39));
  assert.equal(a.e, 39);
  assert.equal(a.enemySlow, 1);
  assert.deepEqual(a.traps, {});
  const b = step(a);
  assert.equal(b.e, 39);
  assert.equal(b.enemySlow, 0);
  assert.equal(step(b).over, "lose");
  const distant = arena(2);
  distant.inv = [1];
  const trap = step(distant, use("trap", 49));
  assert.equal(trap.traps[49], 2);
  assert.deepEqual(step(step(trap)).traps, {});
});

test("throw range is cardinal, no wrapping, crossing obstacles or passing through the enemy", () => {
  const s = arena(0, 40, 42);
  s.inv = [0, 1];
  place(s, 39, "rock", "1");
  reject(s, use("lure", 38), use("lure", 44), use("lure", 43),
    use("lure", 42), use("lure", 40), use("lure", 32), use("stun", 41, 1));
  assert.ok(E.legal(s, use("stun", 42, 1)));
  assert.ok(E.legal(s, use("lure", 13)));
  place(s, 41, "rock", "2");
  reject(s, use("stun", 42, 1));
  s.e = 13;
  assert.ok(E.legal(s, use("stun", 13, 1)));
  s.e = 4;
  reject(s, use("stun", 4, 1));
});

test("food overrides pursuit for exactly two phases and the boar stays at the lure", () => {
  const s = arena(0, 40, 42);
  s.inv = [0];
  const a = step(s, use("lure", 41));
  assert.equal(a.e, 41);
  assert.equal(a.lure.left, 1);
  const b = step(a);
  assert.equal(b.e, 41);
  assert.equal(b.lure, null);
  assert.equal(a.lure.left, 1);
  assert.equal(step(b).over, "lose");
});

test("boar commits to one direction, collision is tested at every step, then three cooldowns", () => {
  const warned = step(arena(0, 40, 38));
  assert.equal(warned.e, 38);
  assert.deepEqual(E.warning(warned), [39, 40, 41]);
  const caught = step(warned);
  assert.equal(caught.over, "lose");
  assert.deepEqual(caught.trace, [39, 40]);
  let safe = step(warned, move(0));
  assert.deepEqual(safe.trace, [39, 40, 41]);
  assert.equal(safe.cool, 3);
  for (const value of [2, 1, 0]) {
    safe = step(safe, move(0));
    assert.equal(safe.cool, value);
    assert.equal(safe.charge, null);
  }
});

test("boar crashes into trunks but only chips rocks, slopes and traps stop a charge", () => {
  for (const [kind, code, remaining, stunned] of [
    ["trunk", "2", 2, 1], ["tree", "#", 0, 1], ["rock", "2", 1, 0]
  ]) {
    const s = arena(0, 40, 38);
    place(s, 41, kind, code);
    const a = step(step(s), move(0));
    assert.equal(a.e, 40);
    assert.equal(E.hp(a, 41), remaining);
    assert.equal(a.stun, stunned);
    if (stunned) assert.equal(step(a).e, 40);
  }
  for (const terrain of ["slope", "trap"]) {
    const s = arena(0, 40, 38);
    if (terrain === "slope") place(s, 39, terrain, "s");
    else s.traps[39] = 3;
    const a = step(s);
    assert.deepEqual(E.warning(a), [39]);
    const b = step(a);
    assert.equal(b.e, 39);
    assert.equal(b.enemySlow, 1);
    assert.equal(step(b).e, 39);
  }
});

test("stone interrupts the warning, stun pauses before slow, neither stacks additively", () => {
  const s = step(arena(0, 40, 38));
  s.inv = [1];
  s.enemySlow = 1;
  const a = step(s, use("stun", 38));
  assert.equal(a.charge, null);
  assert.equal(a.cool, 3);
  assert.equal(a.stun, 0);
  assert.equal(a.enemySlow, 1);
  assert.equal(a.e, 38);
  assert.equal(step(a).e, 38);
  assert.equal(step(step(a)).e, 39);
});

test("entering cover changes BFS target to the previous cell for two phases", () => {
  const s = arena(0, 40, 20);
  place(s, 31, "bush", "b");
  const a = step(s, move(0));
  assert.equal(a.hide, 1);
  assert.equal(a.last, 40);
  assert.ok(a.events.includes("lost"));
  const b = step(a, move(0));
  assert.equal(b.hide, 0);
  assert.equal(b.last, 40);
  assert.equal(b.e, 22);
  assert.equal(b.over, "lose"); // Cover changes the target, never collision.
  const alternate = step(a, move(1));
  assert.equal(alternate.e, 22);
  assert.equal(alternate.over, "");
  assert.equal(step(alternate).last, 32);
});

test("TA first marks after three ordinary phases and pursues that cell for at most two", () => {
  let s = arena(1, 58, 0);
  for (let i = 0; i < 3; i++) {
    s = step(s, move(1));
    if (i < 2) assert.equal(s.goal, null);
  }
  assert.deepEqual(E.warning(s), [62]);
  assert.equal(s.goalTurns, 2);
  const blocked = {...s, barriers: {62: 3}};
  assert.equal(step(blocked).goal, null);
  const hide = {...s, hide: 2};
  assert.equal(step(hide).goal, null);
  const a = step(s, move(2));
  assert.equal(a.e, E.path(s, s.e, 62)[0]);
  assert.equal(a.goalTurns, 1);
  const b = step(a);
  assert.equal(b.goal, null);
  assert.equal(b.cool, 3);
});

test("the teammate trades movement for a slow, movement consumes it but item use and wait do not", () => {
  const s = arena(2, 40, 38);
  s.inv = [2];
  const a = step(s);
  assert.equal(a.e, 38);
  assert.equal(a.slow, 1);
  assert.equal(a.cool, 4);
  const b = step(a, use("barrier", 39));
  assert.equal(b.slow, 1);
  reject(b, move(3));
  const c = step(b);
  assert.equal(c.slow, 1);
  const d = step(c, move(1));
  assert.equal(d.slow, 0);
  assert.equal(d.p, 40);
  assert.equal(d.moves, 0);
  assert.equal(d.cool, 1);
  const next = step(d, move(1));
  assert.equal(next.p, 41);
  assert.equal(next.cool, 0);
  const blocked = arena(2, 40, 38);
  place(blocked, 39, "whiteboard", "2");
  assert.equal(step(blocked).slow, 0);
});

test("orange roar preview and actual hit use identical range and occlusion", () => {
  const s = arena(3, 40, 37);
  place(s, 28, "pillar", "#");
  place(s, 38, "stand", "1"); // Thin exhibition stands do not absorb sound.
  const a = step(s);
  assert.equal(a.charge.type, "roar");
  assert.equal(a.e, 37);
  const cells = E.warning(a);
  assert.ok(cells.includes(40));
  assert.ok(!cells.includes(19));
  assert.ok(!cells.includes(42));
  for (let z = 0; z < a.g.length; z++) {
    if (!E.pass(a, z) || z === a.e || z === a.l.exit) continue;
    const b = step({...a, p: z});
    assert.equal(Boolean(b.slow), cells.includes(z));
    assert.equal(b.over, "");
    assert.equal(b.cool, 3);
  }
  const enclosed = arena(3, 40, 30);
  place(enclosed, 31, "panel", "#");
  place(enclosed, 39, "pillar", "#");
  assert.equal(E.line(enclosed, 30, 40), false);
  assert.equal(step(step(enclosed)).slow, 0);
});

test("foam, poster and charged-only folder all counter roar with distinct timing", () => {
  const s = arena(3, 40, 37);
  s.inv = [0, 1, 2];
  reject(s, use("interrupt", 37, 1));
  const a = step(s);
  const shield = step(a, use("shield", 40));
  assert.equal(shield.slow, 0);
  assert.ok(shield.events.includes("block"));
  assert.equal(shield.shield, 0);
  const poster = step(a, use("barrier", 39, 2));
  assert.equal(poster.slow, 0);
  assert.equal(poster.barriers[39], 2);
  const folder = step(a, use("interrupt", 37, 1));
  assert.equal(folder.slow, 0);
  assert.equal(folder.charge, null);
  assert.equal(folder.cool, 3);
  assert.equal(folder.e, 37);
  const adjacent = arena(3, 40, 39);
  adjacent.inv = [1];
  assert.equal(step(step(adjacent), use("interrupt", 39)).over, "");
  const distant = arena(3);
  distant.inv = [0, 0];
  const b = step(distant, use("shield", 40));
  assert.equal(b.shield, 2);
  const refreshed = step(b, use("shield", 40));
  assert.equal(refreshed.shield, 2);
  assert.equal(step(step(refreshed)).shield, 0);
});

test("MTR junctions are reachable, warned before moving and held for only one phase", () => {
  const s = arena(4, 40, 7);
  s.l.ambush = [43, 44];
  place(s, 44, "rail", "#");
  const a = step(s);
  assert.equal(a.goal, 43);
  assert.equal(a.goalTurns, 3);
  assert.deepEqual(E.warning(a), [43]);
  assert.deepEqual(a.trace, [16]);
  const b = step(step(step(a)));
  assert.equal(b.e, 43);
  assert.equal(b.goalWait, true);
  const c = step(b);
  assert.equal(c.goal, null);
  assert.equal(c.e, 43);
  assert.equal(c.cool, 3);
  assert.equal(step(c).e, 42);
  a.inv = [2];
  const hidden = step(a, use("hide", 40));
  assert.equal(hidden.goal, null);
  assert.equal(hidden.hide, 1);
  assert.equal(hidden.cool, 3);
});

test("a distant ambush expires after three moves even if the target was not reached", () => {
  const s = arena(4, 40, 0);
  s.l.ambush = [44];
  const a = step(s);
  assert.equal(a.goal, 44);
  const b = step(step(step(a)));
  assert.notEqual(b.e, 44);
  assert.equal(b.goal, null);
  assert.equal(b.cool, 3);
});

test("crowd follows one deterministic loop, respects occupants, and grants cover with a slow", () => {
  const s = arena(4);
  s.l.crowd = [41, 42, 51, 50];
  for (const blocker of [
    {p: 42}, {e: 42, stun: 1}, {barriers: {42: 2}}, {items: {42: 0}},
    {traps: {42: 2}}, {l: {...s.l, exit: 42}}
  ]) assert.equal(step({...s, ...blocker}).crowdIndex, 0);
  const a = step(s, move(1));
  assert.equal(a.slow, 1);
  assert.equal(a.hide, 1);
  assert.equal(a.crowdIndex, 1);
  const b = step(a, move(1));
  assert.equal(b.slow, 0);
  assert.equal(b.p, 41);
  assert.equal(b.crowdIndex, 2);
  assert.equal(step(step(b)).crowdIndex, 3); // Player still occupies cell 41.
  assert.equal(step(step(step(b)), move(2)).crowdIndex, 0);
});

test("a fresh visual obstruction changes the AI destination without infinite hiding", () => {
  const s = arena(1, 41, 37);
  place(s, 39, "divider", "1");
  s.p = 23; // Clear sight over the divider, next step down is behind it.
  s.last = s.p;
  const a = step(s, move(2));
  assert.equal(a.hide, 1);
  assert.equal(a.last, 23);
  assert.equal(a.e, E.path(a, s.e, 23)[0]);
  const b = step(a);
  assert.equal(b.hide, 0);
  assert.equal(step(b).last, b.p);
});

test("all fifteen item definitions expose exactly the targets accepted by the turn validator", () => {
  const examples = ["bush", "books", "papers", "stand", "luggage"];
  for (const [k, obstacle] of examples.entries()) {
    const s = arena(k, 40, 37);
    s.inv = [0, 1, 2];
    if (k === 3) s.charge = {type: "roar"};
    place(s, 31, obstacle, k === 0 ? "b" : "1");
    if (k === 3) place(s, 49, "speaker", "1");
    const highlights = E.actions(s);
    for (const [slot, modes] of s.l.modes.entries()) {
      for (const mode of modes) {
        const legalCells = s.g.map((_, z) => z).filter(z => E.legal(s, use(mode, z, slot)));
        assert.ok(legalCells.length > 0, [s.l.theme, slot, mode].join(" "));
        const shown = highlights.filter(a => a.slot === slot && a.mode === mode).map(a => a.z);
        assert.deepEqual(shown.sort((a, b) => a - b), legalCells);
        for (const z of legalCells) {
          const next = step(s, use(mode, z, slot));
          assert.equal(next.used, 1);
          assert.equal(next.turn, 1);
          assert.equal(next.inv.length, 2);
          assert.equal(s.inv.length, 3);
        }
      }
    }
  }
});

test("seeded action sweeps preserve legal positions, one-turn increments and adjacent enemy steps", () => {
  // The seeded sampler runs only in tests. Game behaviour remains deterministic.
  let seed = 17;
  for (const [k, l] of levels.entries()) {
    for (let r = 0; r < 30; r++) {
      let s = E.init(l, k);
      while (s.turn < 90 && !s.over) {
        const choices = E.actions(s);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const next = step(s, choices[seed % choices.length]);
        assert.equal(next.turn, s.turn + 1);
        assert.ok(E.pass(next, next.p) && E.pass(next, next.e));
        assert.equal(next.p === next.e, next.over === "lose");
        assert.ok(next.inv.length <= 4);
        for (const key of ["cool", "stun", "slow", "enemySlow", "shield", "hide"]) {
          assert.ok(Number.isInteger(next[key]) && next[key] >= 0);
        }
        let last = s.e;
        for (const cell of next.trace) {
          assert.equal(E.dist(s, last, cell), 1);
          last = cell;
        }
        assert.equal(last, next.e);
        s = next;
      }
    }
  }
});

test("expo speakers and double stands need different tools and cannot be moved by hand", () => {
  const s = arena(3);
  place(s, 31, "speaker", "1");
  place(s, 41, "stand", "2");
  s.inv = [0, 1, 2];
  reject(s, interact(31), interact(41), use("clear", 41), use("clear", 31, 1), use("clear", 31, 2));
  const quiet = step(s, use("clear", 31));
  assert.equal(quiet.shield, 0);
  assert.ok(E.pass(quiet, 31));
  assert.ok(!E.pass(quiet, 41));
  for (const slot of [1, 2]) assert.ok(E.pass(step(s, use("clear", 41, slot)), 41));
});

test("jammed gates take luggage or an umbrella, bags and manual interaction cannot open them", () => {
  const s = arena(4);
  place(s, 31, "gate", "1");
  s.inv = [0, 1, 2];
  reject(s, interact(31), use("clear", 31, 1));
  for (const slot of [0, 2]) {
    const opened = step(s, use("clear", 31, slot));
    assert.ok(E.pass(opened, 31));
    assert.equal(opened.used, 1);
    assert.equal(opened.hide, 0);
  }
  assert.equal(E.pass(step(s, use("hide", 40, 2)), 31), false);
});

test("the trio can now hand off work at three clear tiles but not through a partition", () => {
  const s = arena(2, 40, 37);
  assert.equal(step(s).slow, 1);
  place(s, 39, "partition", "1");
  assert.equal(step(s).slow, 0);
  assert.equal(step(arena(2, 40, 36)).slow, 0);
});

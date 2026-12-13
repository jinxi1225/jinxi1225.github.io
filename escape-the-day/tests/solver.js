// Optional map editor helper. Run "node tests/solver.js 3" to search level 3.
// Nothing is written to disk. This bounded search can miss a longer or less
// direct solution. Always verify a proposed route with the regression tests.
const levels = require('../levels.js');
const E = require('../engine.js');
const Save = require('../save.js');

function findRoute(k, width, aimForGold) {
  const l = levels[k];
  const start = E.init(l, k);
  const maxTurns = aimForGold ? l.gold : Math.max(l.par * 2, l.n * 3);
  const maxItems = aimForGold ? l.budget : Infinity;
  const seen = new Set();
  let frontier = [{ state: start, actions: [] }];

  // The distances only rank candidates. Every actual step, including the enemy
  // response and moving crowd, runs through the same engine as a manual game.
  const open = { ...start, g: start.g.map(c => c === '1' || c === '2' ? '.' : c) };
  const distance = board => board.g.map((_, z) =>
    E.path(board, z, l.exit)?.length ?? Infinity);
  const shortcuts = distance(open);
  const walk = distance(start);
  function priority(s) {
    const remaining = shortcuts[s.p] + s.slow;
    const detour = Math.min(6, walk[s.p] - shortcuts[s.p]);
    return 3 * remaining + 0.23 * detour + 0.4 * s.used -
      0.05 * E.dist(s, s.p, s.e) - (s.inv.length ? 0.16 : 0);
  }

  for (let depth = 0; depth < maxTurns; depth++) {
    const candidates = [];
    for (const { state, actions } of frontier) {
      for (const action of E.actions(state)) {
        if (action.t === 'item' && state.used >= maxItems) continue;
        const next = E.step(state, action);
        if (next.over === 'lose') continue;
        if (next.over === 'win') {
          return { stars: Save.stars(k, next), turns: next.turn, actions: [...actions, action] };
        }
        if (next.turn + shortcuts[next.p] > maxTurns) continue;
        // Ignore the previous animation and score. Keep all rule inputs, including
        // inventory order, traps, crowd position, cooldowns and tracking memory.
        const { l, log, events, trace, moves, turn, broken, ...rules } = next;
        const key = JSON.stringify(rules);
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push({ state: next, actions: [...actions, action], score: priority(next) });
      }
    }
    if (!candidates.length) break;
    frontier = candidates.sort((a, b) => a.score - b.score).slice(0, width);
  }
}

const level = Number(process.argv[2]);
const width = Number(process.argv[3] || 120);
if (!Number.isInteger(level) || !levels[level - 1] || !Number.isInteger(width) || width < 1) {
  console.error(`Usage: node tests/solver.js <level 1–${levels.length}> [search width, default 120]`);
  process.exitCode = 1;
} else {
  const result = findRoute(level - 1, width, true) || findRoute(level - 1, width, false);
  if (result) {
    console.error(`Level ${level} · ${result.turns} turns · ${result.stars} stars`);
    console.log(JSON.stringify(result.actions, null, 2));
  } else {
    console.error('No route found in this search. Try a larger width or inspect the map.');
    process.exitCode = 1;
  }
}

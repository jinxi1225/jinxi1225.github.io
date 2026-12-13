// 地图从左上角的第 0 格开始编号，格号 = 行号 × 地图宽度 + 列号。
// 技能的冷却、距离和步数由 levels.js 中的 skill 控制。路径搜索不会改动地图。
const AI = (() => {
  "use strict";

  // Keep this order even when paths are equally short: up, right, down, left.
  const directions = [[-1, 0], [0, 1], [1, 0], [0, -1]];

  function adj(s, cell, dir) {
    if (!Number.isInteger(dir) || dir < 0 || dir > 3 || cell < 0) return -1;
    const n = s.l.n;
    const y = Math.floor(cell / n) + directions[dir][0];
    const x = cell % n + directions[dir][1];
    return x >= 0 && y >= 0 && x < n && y < n ? y * n + x : -1;
  }

  function dist(s, a, b) {
    const n = s.l.n;
    return Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n);
  }

  function inside(s, z) {
    return Number.isInteger(z) && z >= 0 && z < s.g.length;
  }

  // Return steps *after* start; null means unreachable, [] means already there.
  function path(s, start, end) {
    if (!pass(s, start) || !pass(s, end)) return null;
    if (start === end) return [];
    const queue = [start];
    const prev = new Int32Array(s.g.length).fill(-1);
    prev[start] = start;
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head];
      for (let d = 0; d < 4; d++) {
        const z = adj(s, current, d);
        if (z === -1 || prev[z] !== -1 || !pass(s, z)) continue;
        prev[z] = current;
        if (z === end) {
          const route = [];
          for (let i = end; i !== start; i = prev[i]) route.push(i);
          return route.reverse();
        }
        queue.push(z);
      }
    }
    return null;
  }

  // Trace between cell centres. A diagonal can slip past one corner, never
  // through two touching walls. The same trace powers the preview and the hit.
  function line(s, a, b, blocked = z => !pass(s, z)) {
    if (!inside(s, a) || !inside(s, b)) return false;
    const n = s.l.n;
    const dx = b % n - a % n;
    const dy = Math.floor(b / n) - Math.floor(a / n);
    const nx = Math.abs(dx), ny = Math.abs(dy);
    const right = Math.sign(dx), down = Math.sign(dy) * n;
    let x = 0, y = 0, cell = a;
    while (cell !== b) {
      // Which edge is nearer? Cross both on an exact grid corner.
      const order = (1 + 2 * x) * ny - (1 + 2 * y) * nx;
      if (!order && blocked(cell + right) && blocked(cell + down)) return false;
      if (order <= 0) { cell += right; x++; }
      if (order >= 0) { cell += down; y++; }
      if (cell !== b && blocked(cell)) return false;
    }
    return true;
  }

  function hp(s, z) {
    return s.g[z] === "1" ? 1 : s.g[z] === "2" ? 2 : 0;
  }

  function pass(s, z) {
    return inside(s, z) && s.g[z] !== "#" && !hp(s, z) && !s.barriers[z];
  }

  function tile(s, z) {
    // l.types is the artist's original key; clearing a tile only changes s.g.
    if (s.g[z] === ".") return "floor";
    return s.l.types?.[z] || ({"#": "tree", "1": "books", "2": "rock", s: "slope", b: "bush"})[s.g[z]];
  }

  function crowd(s) {
    return s.l.crowd?.[s.crowdIndex];
  }

  const blocksSight = new Set(["shelf", "divider", "whiteboard", "partition", "sign"]);

  function obscured(s) {
    return !line(s, s.e, s.p, z => blocksSight.has(tile(s, z)) || Boolean(s.barriers[z]));
  }

  function inRoar(s, z) {
    return dist(s, s.e, z) <= s.l.skill.range &&
      line(s, s.e, z, cell => s.g[cell] === "#" || Boolean(s.barriers[cell]));
  }

  // Only announce a committed action. Normal BFS decisions are not predictions.
  function warning(s) {
    if (s.goal !== null) return [s.goal];
    if (!s.charge) return [];
    const cells = [];
    if (s.charge.type === "roar") {
      for (let z = 0; z < s.g.length; z++) {
        if (z !== s.e && pass(s, z) && inRoar(s, z)) cells.push(z);
      }
    } else {
      let cell = s.e;
      for (let i = 0; i < s.l.skill.length; i++) {
        cell = adj(s, cell, s.charge.d);
        if (!pass(s, cell)) break;
        cells.push(cell);
        if (s.traps[cell] || s.g[cell] === "s") break;
      }
    }
    return cells;
  }

  // Every single step, including each step in a charge, comes through here.
  function enter(s, cell) {
    s.e = cell;
    s.trace.push(cell);
    if (cell === s.p) {
      s.over = "lose";
      return false;
    }
    if (s.traps[cell] || s.g[cell] === "s" || crowd(s) === cell) {
      delete s.traps[cell];
      s.enemySlow = 1;
      return false;
    }
    return true;
  }

  function pursue(s, target) {
    const steps = path(s, s.e, target);
    if (steps?.length) enter(s, steps[0]);
    return steps !== null;
  }

  function resolveSkill(s) {
    const attack = s.charge;
    s.charge = null;
    s.cool = s.l.skill.cooldown;
    if (attack.type === "roar") {
      s.events.push("roar");
      if (!inRoar(s, s.p)) return;
      if (s.shield) {
        s.shield = 0;
        s.events.push("block");
      } else {
        s.slow = 1;
      }
      return;
    }

    s.events.push("charge");
    for (let i = 0; i < s.l.skill.length; i++) {
      const z = adj(s, s.e, attack.d);
      if (!pass(s, z)) {
        // Rocks take one hit. Trees, trunks and map edges daze the boar.
        if (hp(s, z) && tile(s, z) !== "trunk") {
          s.g[z] = hp(s, z) > 1 ? "1" : ".";
          s.events.push(s.g[z] === "." ? "clear" : "damage");
        } else if (s.barriers[z]) {
          delete s.barriers[z];
        } else {
          s.stun = 1;
          s.events.push("crash");
        }
        break;
      }
      if (!enter(s, z)) break;
    }
  }

  function trySkill(s) {
    const gap = dist(s, s.e, s.p);
    if (gap > s.l.skill.range) return false;
    if (s.l.theme === "forest" && gap >= 2) {
      const dx = s.p % s.l.n - s.e % s.l.n;
      const dy = Math.floor(s.p / s.l.n) - Math.floor(s.e / s.l.n);
      if ((dx && dy) || !line(s, s.e, s.p)) return false;
      s.charge = {type: "charge", d: dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3};
      s.events.push("chargeWarning");
      return true;
    }
    if (s.l.theme === "classroom" && line(s, s.e, s.p)) {
      s.slow = 1;
      s.cool = s.l.skill.cooldown;
      s.events.push("extra");
      return true;
    }
    if (s.l.theme === "expo") {
      s.charge = {type: "roar"};
      s.events.push("roarWarning");
      return true;
    }
    return false;
  }

  function ambush(s) {
    // Infer the passenger's route through closed gates. Granny still has to
    // reach the marked junction on the real board, with no shortcuts through walls.
    const route = path(s, s.p, s.l.exit) ?? path({
      ...s, g: s.g.map((v, z) => hp(s, z) ? "." : v)
    }, s.p, s.l.exit);
    if (!route?.length) return null;
    const next = adj(s, s.p, s.lastDir);
    let best = null, bestCost = Infinity;
    for (const z of s.l.ambush) {
      if (z === s.p || z === s.e || !pass(s, z)) continue;
      const steps = path(s, s.e, z);
      if (!steps) continue;
      // Prefer junctions ahead on the exit route. Last movement can identify
      // a plausible alternate fork, but does not lure her behind the player.
      const onRoute = route.includes(z);
      const ahead = pass(s, next) && dist(s, next, z) < dist(s, s.p, z);
      if (!onRoute && (!ahead || dist(s, z, s.l.exit) >= dist(s, s.p, s.l.exit))) continue;
      const cost = steps.length * 2 + dist(s, s.p, z) - (onRoute ? 4 : 0) - (ahead ? 2 : 0);
      if (cost < bestCost) { best = z; bestCost = cost; }
    }
    return best;
  }

  // Mark the target *after* this turn's normal move, never move to it until
  // the player has had an opportunity to see and counter the marker.
  function announceGoal(s) {
    let target = null;
    if (s.l.theme === "library") {
      const ahead = adj(s, s.p, s.lastDir);
      if (ahead !== s.e && path(s, s.e, ahead)) target = ahead;
    } else if (s.l.theme === "mtr") {
      target = ambush(s);
    }
    if (target === null) return;
    s.goal = target;
    s.goalTurns = s.l.skill.length;
    s.events.push(s.l.theme === "library" ? "predict" : "ambush");
  }

  function forgetGoal(s) {
    s.goal = null;
    s.goalTurns = 0;
    s.goalWait = false;
    s.cool = s.l.skill.period ?? s.l.skill.cooldown;
  }

  function followGoal(s) {
    if (s.goalWait) {
      forgetGoal(s);
      return;
    }
    pursue(s, s.goal);
    s.goalTurns--;
    if (s.e === s.goal && s.l.theme === "mtr") {
      s.goalTurns = 0;
      s.goalWait = true;
    } else if (!s.goalTurns || s.e === s.goal) {
      forgetGoal(s);
    }
  }

  function act(s, interrupted) {
    const ta = s.l.theme === "library";
    const ready = !s.cool;
    // Most cooldowns count all enemy opportunities. The TA counts ordinary
    // pursuit moves only. Interruptions start a fresh cooldown this phase.
    if (!ta && s.cool && !interrupted) s.cool--;
    if (s.goal !== null && (s.hide || s.lure || !path(s, s.e, s.goal))) forgetGoal(s);
    if (!s.hide && !s.lure) s.last = s.p;
    // A folder cancels the pending roar itself. Do not let the dragon claim a
    // replacement move on that same phase, especially at point-blank range.
    if (s.l.theme === "expo" && interrupted) return;
    // 结算顺序固定。硬直优先，随后才消耗减速。再处理已预警的技能、
    // 诱饵或失踪、拦截目标，最后尝试新技能或普通追击。
    if (s.stun) {
      s.stun--;
      s.events.push("stunned");
    } else if (s.enemySlow) {
      s.enemySlow--;
      s.events.push("slipped");
    } else if (s.charge) {
      resolveSkill(s);
    } else if (s.lure || s.hide) {
      s.events.push(s.lure ? "distracted" : "lost");
      pursue(s, s.lure ? s.lure.z : s.last);
    } else if (s.goal !== null) {
      followGoal(s);
    } else if (!ready || !trySkill(s)) {
      if (!pursue(s, s.p)) return;
      if (s.over) return;
      s.events.push("chase");
      if (ta && s.cool) s.cool--;
      if ((ta && !s.cool) || (s.l.theme === "mtr" && ready && !s.cool)) announceGoal(s);
    }
  }

  return {adj, dist, inside, pass, path, line, hp, tile, crowd, obscured, warning, act};
})();

if (typeof module !== "undefined") module.exports = AI;

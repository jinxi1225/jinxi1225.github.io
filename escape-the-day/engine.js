// 浏览器与测试共用这一份规则。init 创建新局，actions 给出所有合法动作，
// step(旧状态, 动作) 返回下一回合。非法操作原样返回，动画和输入锁交给 game.js。
const ENGINE = ((ai, items) => {
  "use strict";

  function init(l, k) {
    // l is shared read-only. g, items, inventory and status counters are
    // per-attempt, so a restart also clears every warning and temporary tile.
    const s = {
      l, k, g: l.grid.join("").split(""), p: l.p, e: l.e, items: {...l.items}, inv: [],
      turn: 0, moves: 0, used: 0, broken: 0, over: "", log: "", events: [], trace: [],
      cool: l.skill.period ?? 0, charge: null, slow: 0, enemySlow: 0, stun: 0,
      hide: 0, last: l.p, lure: null, shield: 0, barriers: {}, traps: {}, crowdIndex: 0,
      goal: null, goalTurns: 0, goalWait: false, lastDir: null
    };
    s.occluded = ai.obscured(s);
    return s;
  }

  function legal(s, a) {
    if (s.over || !a) return false;
    switch (a.t) {
      case "wait": return true;
      case "move": return ai.pass(s, ai.adj(s, s.p, a.d));
      case "interact": return items.canInteract(s, a.z);
      case "item": return items.legal(s, a);
      default: return false;
    }
  }

  function actions(s) {
    if (s.over) return [];
    const list = [{t: "wait"}];
    for (let d = 0; d < 4; d++) {
      list.push({t: "move", d}, {t: "interact", z: ai.adj(s, s.p, d)});
    }
    s.inv.forEach((id, slot) => {
      for (const mode of s.l.modes[id]) {
        for (const z of items.candidates(s, slot, mode)) list.push({t: "item", slot, mode, z});
      }
    });
    return list.filter(a => legal(s, a));
  }

  function move(s, d) {
    // Item use and voluntary waits never consume a pending movement penalty.
    if (s.slow) {
      s.slow--;
      s.events.push("slow");
      return;
    }
    s.p = ai.adj(s, s.p, d);
    s.lastDir = d;
    s.moves++;
    if (s.items[s.p] !== undefined) {
      if (s.inv.length < 4) {
        s.inv.push(s.items[s.p]);
        delete s.items[s.p];
        s.events.push("pickup");
      } else {
        s.events.push("full");
      }
    }
    if (s.p === ai.crowd(s)) s.slow = 1;
  }

  function updateCover(s, old) {
    // Crossing into cover grants a short break. Remaining behind the same
    // partition forever must not grant infinite invisibility.
    const entered = old.p !== s.p && (s.g[s.p] === "b" || ai.crowd(s) === s.p);
    if (entered || (!old.occluded && ai.obscured(s))) {
      s.hide = Math.max(s.hide, 2);
      s.events.push("cover");
    }
  }

  function endPhase(s) {
    for (const effects of [s.barriers, s.traps]) {
      for (const z in effects) if (--effects[z] === 0) delete effects[z];
    }
    if (s.hide) s.hide--;
    if (s.shield) s.shield--;
    if (s.lure && --s.lure.left === 0) s.lure = null;
    if (s.l.crowd?.length) {
      const next = (s.crowdIndex + 1) % s.l.crowd.length;
      const z = s.l.crowd[next];
      if (ai.pass(s, z) && z !== s.p && z !== s.e && z !== s.l.exit &&
          s.items[z] === undefined && !s.traps[z] && s.lure?.z !== z) {
        s.crowdIndex = next;
      }
    }
    s.occluded = ai.obscured(s);
  }

  function step(old, action) {
    // Identity is part of the API. An illegal action consumes absolutely
    // nothing, including cooldowns, delayed movement penalties, or items.
    if (!legal(old, action)) return old;
    const s = {
      ...old, inv: old.inv.slice(), g: old.g.slice(), items: {...old.items},
      barriers: {...old.barriers}, traps: {...old.traps},
      lure: old.lure && {...old.lure}, events: [], trace: []
    };
    if (action.t === "move") move(s, action.d);
    else if (action.t === "wait") s.events.push("wait");
    else items.apply(s, action);

    // 撞上追逐者先判负，进入空出口立即判胜。只有未分胜负才让追逐者行动。
    if (s.p === s.e) s.over = "lose";
    else if (s.p === s.l.exit) s.over = "win";
    else {
      updateCover(s, old);
      const interrupted = Boolean(old.charge && !s.charge);
      ai.act(s, interrupted);
      endPhase(s);
    }
    s.turn++;
    if (s.over) s.events.push(s.over);
    s.log = s.events.at(-1) || "";
    return s;
  }

  const {path, adj, dist, pass, line, tile, hp, warning} = ai;
  return {init, step, legal, actions, path, adj, dist, pass, line, tile, hp, warning};
})(typeof module !== "undefined" ? require("./ai.js") : AI,
   typeof module !== "undefined" ? require("./items.js") : ITEMS);

if (typeof module !== "undefined") module.exports = ENGINE;

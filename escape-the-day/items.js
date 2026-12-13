// 每个场景的三行依次对应 levels.js 里的 a、b、c。targets 是可清理的障碍种类。
// range 为投掷格数，damage 为清除耐久。lure、trap、barrier、hide、shield 和 stun
// 分别为诱饵、陷阱、路障、干扰追踪、声波防护和硬直的持续行动数，包括使用当次。
const ITEMS = ((board) => {
  "use strict";
  const rules = {
    forest: [
      {range: 3, lure: 2},
      {range: 3, stun: 1, damage: 1, targets: ["rock", "trunk", "bush"]},
      {trap: 3, damage: 1, targets: ["bush"]}
    ],
    library: [
      {barrier: 2, damage: 2, targets: ["books", "divider"]},
      {trap: 3},
      {barrier: 3, damage: 1, targets: ["books", "divider"]}
    ],
    classroom: [
      {hide: 2, damage: 1, targets: ["papers"]},
      {trap: 3},
      {barrier: 3, damage: 1, targets: ["chairs", "papers", "partition", "whiteboard"]}
    ],
    expo: [
      {shield: 3, damage: 1, targets: ["speaker"]},
      {range: 3, interrupt: true, damage: 2, targets: ["stand"]},
      {barrier: 3, damage: 2, targets: ["stand"]}
    ],
    mtr: [
      {barrier: 3, damage: 1, targets: ["luggage", "gate"]},
      {trap: 3},
      {hide: 2, damage: 1, targets: ["luggage", "gate"]}
    ]
  };
  const hands = new Set(["bush", "books", "chairs", "stand", "luggage"]);

  // Shared by the controls, field guide and tests. No range or inventory
  // check here, so tapping a distant obstacle can explain how to open it.
  function byHand(type, hp) {
    return hands.has(type) && hp <= 1;
  }
  function toolsFor(level, type) {
    return rules[level.theme].flatMap((item, id) =>
      level.modes[id].includes("clear") && item.targets?.includes(type) ? [id] : []);
  }

  function canInteract(s, z) {
    return board.inside(s, z) && board.dist(s, s.p, z) === 1 &&
      z !== s.e && byHand(board.tile(s, z), board.hp(s, z));
  }

  function freeFloor(s, z) {
    return s.g[z] === "." && board.pass(s, z) && z !== s.p && z !== s.e &&
      z !== s.l.exit && s.items[z] === undefined && !s.traps[z] &&
      s.lure?.z !== z && board.crowd(s) !== z;
  }

  function canThrow(s, target, range) {
    const distance = board.dist(s, s.p, target);
    if (distance < 1 || distance > range) return false;
    const n = s.l.n;
    const aligned = s.p % n === target % n || Math.floor(s.p / n) === Math.floor(target / n);
    return aligned && board.line(s, s.p, target, z => !board.pass(s, z) || z === s.e);
  }

  function legal(s, {slot, mode, z}) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= s.inv.length || !board.inside(s, z)) return false;
    const id = s.inv[slot];
    const item = rules[s.l.theme]?.[id];
    if (!item || !s.l.modes[id]?.includes(mode)) return false;
    switch (mode) {
      case "shield": case "hide":
        return z === s.p && Boolean(item[mode]);
      case "lure":
        return Boolean(item.lure) && freeFloor(s, z) && canThrow(s, z, item.range);
      case "stun":
        return Boolean(item.stun) && z === s.e && canThrow(s, z, item.range);
      case "interrupt":
        return Boolean(item.interrupt) && s.charge?.type === "roar" && z === s.e && canThrow(s, z, item.range);
      case "barrier": case "trap":
        return Boolean(item[mode]) && board.dist(s, s.p, z) === 1 && freeFloor(s, z);
      case "clear":
        return board.dist(s, s.p, z) === 1 && z !== s.e &&
          Boolean(item.targets?.includes(board.tile(s, z))) &&
          (board.hp(s, z) > 0 || s.g[z] === "b");
      default:
        return false;
    }
  }

  function clear(s, z, damage) {
    const hp = board.hp(s, z) - damage;
    if (hp > 0) {
      s.g[z] = String(hp);
      s.events.push("damage");
    } else {
      s.g[z] = ".";
      s.broken++;
      s.events.push("clear");
    }
  }

  function apply(s, {t, slot, mode, z}) {
    if (t === "interact") return clear(s, z, 1);
    const id = s.inv.splice(slot, 1)[0];
    const item = rules[s.l.theme][id];
    s.used++;
    if (mode === "clear") return clear(s, z, item.damage);
    if (mode === "barrier") s.barriers[z] = item.barrier;
    if (mode === "trap") s.traps[z] = item.trap;
    if (mode === "lure") s.lure = {z, left: Math.max(s.lure?.left || 0, item.lure)};
    if (mode === "hide" || mode === "shield" || mode === "stun") {
      s[mode] = Math.max(s[mode], item[mode]);
    }
    if (mode !== "interrupt") s.events.push(mode);
    // The folder only works while a roar is being prepared. Either a stone or
    // breakfast can also defuse a boar charge, but only the stone stuns.
    if (s.charge && ["interrupt", "lure", "stun"].includes(mode)) {
      s.charge = null;
      s.cool = s.l.skill.cooldown;
      s.events.push("interrupt");
    }
  }

  // Generate a short candidate list; the same validator filters both these
  // highlights and actual commands, including out-of-range throws.
  function candidates(s, slot, mode) {
    if (mode === "shield" || mode === "hide") return [s.p];
    if (mode === "stun" || mode === "interrupt") return [s.e];
    const steps = mode === "lure" ? rules[s.l.theme][s.inv[slot]].range : 1;
    const cells = [];
    for (let d = 0; d < 4; d++) {
      let z = s.p;
      for (let i = 0; i < steps; i++) {
        z = board.adj(s, z, d);
        if (!board.pass(s, z) && mode === "lure") break;
        if (z < 0) break;
        cells.push(z);
      }
    }
    return cells;
  }

  return {rules, byHand, toolsFor, canInteract, legal, apply, candidates};
})(typeof module !== "undefined" ? require("./ai.js") : AI);

if (typeof module !== "undefined") module.exports = ITEMS;

// Keep saves independent of the current board. Continue starts a fresh attempt.
const Save = ((levels) => {
  'use strict';
  const key = 'escape-the-day.v1';

  function defaults() {
    return {
      lang: 'en', name: '',
      look: { body: 0, hair: 0, shirt: '#fff2ce', bag: '#ef5141' },
      music: true, sfx: true, volume: 45, reduced: false,
      unlocked: 1, last: null, best: [], tutorial: false
    };
  }

  function integer(value, min, max) {
    return Number.isSafeInteger(value) && value >= min && value <= max;
  }

  function result(entry) {
    if (!entry || !integer(entry.stars, 1, 3) || !integer(entry.turn, 1, Number.MAX_SAFE_INTEGER)) return null;
    const { stars, turn, moves, used, broken } = entry;
    if (![moves, used, broken].every(n => integer(n, 0, turn))) return null;
    return { stars, turn, moves, used, broken };
  }

  // Read only known fields. A bad setting or result should not erase other progress.
  function clean(raw) {
    const data = defaults();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return data;
    if (raw.lang === 'zh') data.lang = 'zh';
    if (typeof raw.name === 'string') {
      data.name = Array.from(raw.name.replace(/[\u0000-\u001f\u007f]/g, '').trim()).slice(0, 24).join('');
    }
    for (const field of ['music', 'sfx', 'reduced', 'tutorial']) {
      if (typeof raw[field] === 'boolean') data[field] = raw[field];
    }
    if (Number.isFinite(raw.volume)) data.volume = Math.max(0, Math.min(100, raw.volume));
    if (integer(raw.look?.body, 0, 2)) data.look.body = raw.look.body;
    if (integer(raw.look?.hair, 0, 3)) data.look.hair = raw.look.hair;
    for (const part of ['shirt', 'bag']) {
      const color = raw.look?.[part];
      if (typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color)) data.look[part] = color;
    }
    if (integer(raw.unlocked, 1, levels.length)) data.unlocked = raw.unlocked;
    if (Array.isArray(raw.best)) {
      data.best = raw.best.slice(0, levels.length).map(result);
      // Recover a missing unlock count from a consecutive run of completed levels.
      const gap = data.best.findIndex(score => !score);
      const passed = gap < 0 ? data.best.length : gap;
      data.unlocked = Math.max(data.unlocked, Math.min(levels.length, passed + 1));
    }
    if (integer(raw.last, 0, data.unlocked - 1)) data.last = raw.last;
    return data;
  }

  // Access itself can throw, e.g. when storage is blocked in private browsing.
  function load() {
    try { return clean(JSON.parse(localStorage.getItem(key))); }
    catch { return defaults(); }
  }

  function write(data) {
    try {
      localStorage.setItem(key, JSON.stringify(clean(data)));
      return true;
    } catch { return false; }
  }

  function stars(k, state) {
    if (state.over === 'lose') return 0;
    const { gold, budget, par } = levels[k];
    if (state.turn <= gold && state.used <= budget) return 3;
    return state.turn <= par ? 2 : 1;
  }

  // Keep one real run, ranked by stars first and then by fewer turns.
  function record(data, k, state) {
    if (state.over !== 'win' || !integer(k, 0, levels.length - 1)) return;
    const { turn, moves, used, broken } = state;
    const score = { stars: stars(k, state), turn, moves, used, broken };
    const prev = data.best[k];
    if (!prev || score.stars > prev.stars || (score.stars === prev.stars && turn < prev.turn)) {
      data.best[k] = score;
    }
    data.last = Math.min(k + 1, levels.length - 1);
    data.unlocked = Math.max(data.unlocked, data.last + 1);
  }

  function reset(data) {
    const { lang, music, sfx, volume, reduced } = data;
    Object.assign(data, defaults(), { lang, music, sfx, volume, reduced });
  }

  return { load, write, stars, record, reset };
})(typeof module !== 'undefined' ? require('./levels.js') : LEVELS);

if (typeof module !== 'undefined') module.exports = Save;

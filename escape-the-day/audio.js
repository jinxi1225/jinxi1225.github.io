// Original chiptune. All timing uses the audio clock, never the game's turn clock.
const Sound = (() => {
  'use strict';

  // The same tune follows the student through the day, changing key and pace.
  // [beats per minute, transposition in semitones], starting with the menu.
  const scenes = [[108, 0], [116, 2], [94, -3], [102, -1], [122, 4], [112, -5]];
  // Each bar has eight swung eighth notes. MIDI 60 is middle C, 0 is a rest.
  // [bass, chord, melody]
  const bars = [
    [36, [64, 67], [76, 0, 79, 81, 0, 79, 76, 0]],
    [40, [62, 67], [74, 0,  0, 67, 0, 71, 74, 0]],
    [41, [60, 69], [72, 0, 76, 79, 0, 81,  0, 0]],
    [43, [62, 71], [79, 0,  0,  0, 0,  0, 74, 0]],
    [45, [60, 64], [76, 0, 79, 81, 0, 84, 83, 0]],
    [40, [62, 67], [79, 0,  0, 76, 0, 74, 71, 0]],
    [41, [60, 69], [72, 0,  0, 69, 0, 72, 76, 0]],
    [43, [62, 71], [74, 0,  0,  0, 0,  0,  0, 0]],
    [41, [60, 69], [69, 0, 72,  0, 0, 76, 79, 0]],
    [43, [62, 71], [ 0, 0, 74,  0, 0, 71, 74, 0]],
    [40, [62, 67], [67, 0, 71,  0, 0, 74, 76, 0]],
    [45, [60, 64], [ 0, 0, 72,  0, 0,  0,  0, 0]],
    [38, [60, 65], [69, 0, 72,  0, 0, 76, 77, 0]],
    [43, [62, 71], [79, 0,  0, 83, 0, 81, 79, 0]],
    [36, [64, 67], [76, 0, 74,  0, 0, 72,  0, 0]],
    [43, [62, 67], [ 0, 0,  0,  0, 0,  0, 67, 71]]
  ];

  // Each effect is a short sequence of [start ms, pitch Hz, duration ms,
  // optional final pitch Hz, optional waveform]. Keep warnings distinct.
  const effects = {
    click:   [[0, 720, 55, 940]],
    move:    [[0, 228, 67, 100, 'triangle']],
    pickup:  [[0, 660, 90], [62, 990, 160], [122, 1320, 140]],
    clear:   [[0, 188, 130, 52, 'triangle'], [55, 370, 90, 95], [95, 550, 60, 185]],
    warning: [[0, 390, 135, 550, 'triangle'], [145, 390, 190, 630, 'triangle']],
    win:     [[0, 523, 155], [90, 659, 155], [180, 784, 170], [270, 1047, 480], [280, 784, 400]],
    lose:    [[0, 494, 170], [135, 415, 170], [270, 330, 170], [410, 247, 420, 147, 'triangle']],
    use:     [[0, 335, 130, 765, 'triangle'], [80, 880, 130]],
    wait:    [[0, 435, 65], [85, 325, 80]]
  };

  let ctx, master, band, fx, timer;
  let music = true, sfx = true, volume = 65, scene = 0;
  let tick = 0, next = 0;
  const hidden = () => typeof document !== 'undefined' && document.hidden;

  function tone(bus, when, hz, length, amplitude, type = 'sine', endHz) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, when);
    if (endHz) osc.frequency.exponentialRampToValueAtTime(endHz, when + length);
    // Brief attack and smooth release avoid clicks, including on short moves.
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(amplitude, when + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(env);
    env.connect(bus);
    osc.start(when);
    osc.stop(when + length + 0.01);
  }

  function schedule() {
    const now = ctx.currentTime;
    // Skip elapsed time after a stalled browser tab instead of queuing a burst.
    if (next < now) next = now + 0.01;
    const [bpm, shift] = scenes[scene];
    const eighth = 30 / bpm;
    const hz = note => 440 * 2 ** ((note + shift - 69) / 12);
    while (next < now + 0.12) {
      const beat = tick % 8;
      const [root, chord, lead] = bars[Math.floor(tick / 8)];
      if (beat === 0 || beat === 4) {
        tone(band, next, hz(root + (beat ? 7 : 0)), eighth * 3, 0.12, 'triangle');
      }
      if (beat === 2 || beat === 6) {
        for (const note of chord) tone(band, next, hz(note), eighth * 1.7, 0.038);
      }
      if (lead[beat]) {
        const pitch = hz(lead[beat]);
        tone(band, next, pitch, eighth * 2.3, 0.079, 'triangle');
        tone(band, next, pitch * 2, eighth * 0.65, 0.017);
      }
      next += eighth * (beat % 2 ? 0.9 : 1.1);
      tick = (tick + 1) % (bars.length * 8);
    }
  }

  function stopTimer() {
    clearInterval(timer);
    timer = undefined;
  }

  function sync() {
    if (!ctx) return;
    try {
      master.gain.setTargetAtTime(volume / 100, ctx.currentTime, 0.012);
      fx.gain.setTargetAtTime(sfx ? 1 : 0, ctx.currentTime, 0.008);
      band.gain.setTargetAtTime(music ? 1 : 0, ctx.currentTime, 0.008);
      if (!music || !volume || hidden() || ctx.state !== 'running') {
        stopTimer();
      } else if (timer === undefined) {
        schedule();
        timer = setInterval(schedule, 50);
      }
    } catch { stopTimer(); } // Audio is optional.
  }

  function configure(options = {}, levelIndex = scene - 1) {
    music = options.music ?? music;
    sfx = options.sfx ?? sfx;
    if (Number.isFinite(options.volume)) volume = Math.max(0, Math.min(100, options.volume));
    const index = Number.isInteger(levelIndex) && scenes[levelIndex + 1] ? levelIndex + 1 : 0;
    if (index !== scene) {
      scene = index;
      tick = 0;
      // Allow the last pluck from the previous scene to fade away.
      next = ctx ? ctx.currentTime + 0.25 : 0;
    }
    sync();
  }

  // Only call from user input. Repeated gestures reuse one context and timer.
  function unlock() {
    if (hidden()) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        master = ctx.createGain();
        band = ctx.createGain();
        fx = ctx.createGain();
        master.gain.value = volume / 100;
        band.gain.value = music ? 1 : 0;
        fx.gain.value = sfx ? 1 : 0;
        band.connect(master);
        fx.connect(master);
        master.connect(ctx.destination);
        ctx.onstatechange = sync;
      }
      if (ctx.state === 'running') {
        if (timer === undefined) sync();
      } else {
        ctx.resume().then(sync).catch(() => {});
      }
    } catch { /* Browsers without Web Audio can still play the game. */ }
  }

  function play(id) {
    if (!ctx || !sfx || !volume || hidden() || !Array.isArray(effects[id])) return;
    try {
      const now = ctx.currentTime;
      for (const [delay, pitch, ms, end, type] of effects[id]) {
        tone(fx, now + delay / 1000, pitch, ms / 1000, id === 'click' ? 0.10 : 0.20, type, end);
      }
    } catch { /* Audio failure must not interrupt a turn. */ }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (hidden()) {
        stopTimer();
        ctx.suspend().catch(() => {});
      } else {
        ctx.resume().then(sync).catch(() => {});
      }
    });
  }

  return { unlock, configure, play };
})();

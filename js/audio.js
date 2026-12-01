/* Original, offline-first procedural audio for Sharades Party Challenge. */
(() => {
  "use strict";
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, musicBus = null, musicTimer = null;
  let step = 0, effectsEnabled = true, musicEnabled = false;
  const packs = {
    party: { tempo: 250, wave: "sine", fx: "triangle", melody: [523,0,659,0,784,659,587,0,698,0,880,0,784,659,587,0], bass: [131,0,131,0,165,0,165,0,175,0,175,0,147,0,147,0], kick: 115 },
    disco: { tempo: 220, wave: "sawtooth", fx: "sawtooth", melody: [659,784,880,784,659,587,659,784,698,880,988,880,784,698,659,0], bass: [82,0,82,82,110,0,110,110,98,0,98,98,73,0,73,73], kick: 105 },
    arcade: { tempo: 185, wave: "square", fx: "square", melody: [659,0,988,0,784,0,1175,0,880,0,1319,0,988,784,659,0], bass: [110,0,110,0,147,0,147,0,131,0,131,0,98,0,98,0], kick: 125 },
    pop: { tempo: 270, wave: "triangle", fx: "sine", melody: [392,0,494,587,0,659,587,494,440,0,523,659,0,698,659,523], bass: [98,0,0,98,123,0,0,123,110,0,0,110,82,0,0,82], kick: 100 },
    chill: { tempo: 340, wave: "sine", fx: "sine", melody: [523,0,659,0,587,0,494,0,440,0,523,0,587,0,659,0], bass: [131,0,0,0,110,0,0,0,147,0,0,0,98,0,0,0], kick: 75 }
  };
  let currentPack = "party";
  function ensure() {
    if (!Audio) return false;
    if (!ctx || ctx.state === "closed") {
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.19;
      musicBus.connect(master);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return true;
  }
  function tone(freq, duration, type = "sine", volume = 0.12, destination = master, when = null) {
    if (!ensure()) return;
    const t = when ?? ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain); gain.connect(destination);
    osc.start(t); osc.stop(t + duration + 0.025);
  }
  function noise(duration = 0.08, volume = 0.035, highpass = 5000) {
    if (!ensure()) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = buffer; filter.type = "highpass"; filter.frequency.value = highpass;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter); filter.connect(gain); gain.connect(master); source.start();
  }
  function effect(name) {
    if (!effectsEnabled || !ensure()) return;
    const now = ctx.currentTime, fx = packs[currentPack].fx;
    switch (name) {
      case "tap": tone(740, .055, "sine", .045); break;
      case "reveal":
        tone(523.25, .12, fx, .075, master, now);
        tone(783.99, .16, fx, .065, master, now + .075); break;
      case "start":
        [392, 523.25, 659.25, 783.99].forEach((n, i) => tone(n, .24, fx, .095, master, now + i * .085)); break;
      case "correct":
        [659.25, 830.61, 987.77, 1318.51].forEach((n, i) => tone(n, .22, fx, .12, master, now + i * .065)); break;
      case "skip":
        tone(440, .09, fx, .07, master, now);
        tone(329.63, .12, fx, .055, master, now + .075); break;
      case "tick": tone(1046.5, .045, fx, .035); break;
      case "timeup":
        [523.25, 392, 293.66].forEach((n, i) => tone(n, .28, fx, .075, master, now + i * .17)); break;
      case "roundEnd":
        [523.25, 659.25, 783.99].forEach((n, i) => tone(n, .2, fx, .085, master, now + i * .11)); break;
      case "victory":
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => tone(n, .38, fx, .105, master, now + i * .13));
        noise(.22, .025, 7000); break;
    }
  }
  function musicStep() {
    if (!musicEnabled || !ensure()) return;
    const pack = packs[currentPack], now = ctx.currentTime, i = step % 16;
    if (i % 4 === 0) {
      const kick = ctx.createOscillator(), gain = ctx.createGain();
      kick.type = "sine"; kick.frequency.setValueAtTime(pack.kick, now); kick.frequency.exponentialRampToValueAtTime(48, now + .13);
      gain.gain.setValueAtTime(.16, now); gain.gain.exponentialRampToValueAtTime(.0001, now + .16);
      kick.connect(gain); gain.connect(musicBus); kick.start(now); kick.stop(now + .17);
    }
    if (i % 4 === 2 && currentPack !== "chill") noise(.045, .009, 6500);
    if (pack.bass[i]) tone(pack.bass[i], .19, "triangle", .065, musicBus, now);
    if (pack.melody[i]) tone(pack.melody[i], .16, pack.wave, .042, musicBus, now + .015);
    step++;
  }
  function setMusic(enabled) {
    musicEnabled = !!enabled;
    if (!musicEnabled) {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
      if (musicBus && ctx) musicBus.gain.setTargetAtTime(0, ctx.currentTime, .08);
      return;
    }
    if (!ensure()) return;
    musicBus.gain.setTargetAtTime(.19, ctx.currentTime, .12);
    if (musicTimer) return;
    musicStep();
    musicTimer = setInterval(musicStep, packs[currentPack].tempo);
  }
  function setPack(id) {
    if (!packs[id]) return false;
    if (currentPack === id) return true;
    currentPack = id; step = 0;
    if (musicEnabled) {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
      if (ctx && musicBus) musicBus.gain.setTargetAtTime(0, ctx.currentTime, .04);
      setMusic(true);
    }
    return true;
  }
  function preview() {
    if (!ensure()) return;
    const now = ctx.currentTime, p = packs[currentPack];
    [p.melody[0] || 523, p.melody[2] || 659, p.melody[4] || 784, p.melody[6] || 587].forEach((n, i) => tone(n, .22, p.wave, .075, master, now + i * .19));
  }
  window.SharadesAudio = {
    unlock: ensure,
    play: effect,
    setMusic,
    setPack,
    preview,
    setEffectsEnabled(value) { effectsEnabled = !!value; },
    stop() { setMusic(false); if (ctx && ctx.state !== "closed") ctx.close().catch(() => {}); ctx = null; master = null; musicBus = null; }
  };
})();

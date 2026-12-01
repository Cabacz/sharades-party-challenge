/* Original, offline-first procedural audio for Sharades Party Challenge. */
(() => {
  "use strict";
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, musicBus = null, musicTimer = null;
  let step = 0, effectsEnabled = true, musicEnabled = false;
  const melody = [523.25, 0, 659.25, 0, 783.99, 659.25, 587.33, 0, 698.46, 0, 880, 0, 783.99, 659.25, 587.33, 0];
  const bass = [130.81, 0, 130.81, 0, 164.81, 0, 164.81, 0, 174.61, 0, 174.61, 0, 146.83, 0, 146.83, 0];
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
    const now = ctx.currentTime;
    switch (name) {
      case "tap": tone(740, .055, "sine", .045); break;
      case "reveal":
        tone(523.25, .12, "triangle", .075, master, now);
        tone(783.99, .16, "triangle", .065, master, now + .075); break;
      case "start":
        [392, 523.25, 659.25, 783.99].forEach((n, i) => tone(n, .24, "triangle", .095, master, now + i * .085)); break;
      case "correct":
        [659.25, 830.61, 987.77, 1318.51].forEach((n, i) => tone(n, .22, "sine", .12, master, now + i * .065)); break;
      case "skip":
        tone(440, .09, "triangle", .07, master, now);
        tone(329.63, .12, "triangle", .055, master, now + .075); break;
      case "tick": tone(1046.5, .045, "square", .035); break;
      case "timeup":
        [523.25, 392, 293.66].forEach((n, i) => tone(n, .28, "sawtooth", .075, master, now + i * .17)); break;
      case "roundEnd":
        [523.25, 659.25, 783.99].forEach((n, i) => tone(n, .2, "triangle", .085, master, now + i * .11)); break;
      case "victory":
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => tone(n, .38, "triangle", .105, master, now + i * .13));
        noise(.22, .025, 7000); break;
    }
  }
  function musicStep() {
    if (!musicEnabled || !ensure()) return;
    const now = ctx.currentTime, i = step % 16;
    if (i % 4 === 0) {
      const kick = ctx.createOscillator(), gain = ctx.createGain();
      kick.type = "sine"; kick.frequency.setValueAtTime(115, now); kick.frequency.exponentialRampToValueAtTime(48, now + .13);
      gain.gain.setValueAtTime(.16, now); gain.gain.exponentialRampToValueAtTime(.0001, now + .16);
      kick.connect(gain); gain.connect(musicBus); kick.start(now); kick.stop(now + .17);
    }
    if (i % 4 === 2) noise(.045, .012, 6500);
    if (i % 2 === 0) tone(bass[i], .19, "triangle", .07, musicBus, now);
    if (melody[i]) tone(melody[i], .16, "sine", .045, musicBus, now + .015);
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
    musicTimer = setInterval(musicStep, 250);
  }
  window.SharadesAudio = {
    unlock: ensure,
    play: effect,
    setMusic,
    setEffectsEnabled(value) { effectsEnabled = !!value; },
    stop() { setMusic(false); if (ctx && ctx.state !== "closed") ctx.close().catch(() => {}); ctx = null; master = null; musicBus = null; }
  };
})();

// Procedural Web Audio arcade synthesizer: dynamic wire hum, harmonic multi-snap chords, graze chirps, boss sirens.

export function createArcadeAudio() {
  let ctx = null;
  let master = null;
  let tensionOsc = null;
  let tensionGain = null;
  let muted = false;

  function ready() {
    if (muted) return false;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }

  function tone(type, freq, endFreq, dur, gain, delay = 0) {
    if (!ready()) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    env.gain.setValueAtTime(1e-4, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(1e-4, now + dur);
    osc.connect(env); env.connect(master);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  function noise(dur, gain, hp = 900) {
    if (!ready()) return;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 4);
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.setValueAtTime(hp, now);
    const env = ctx.createGain(); env.gain.setValueAtTime(gain, now); env.gain.exponentialRampToValueAtTime(1e-4, now + dur);
    src.connect(flt); flt.connect(env); env.connect(master);
    src.start(now);
  }

  function updateWireHum(active, tension, tagged) {
    if (muted || !ctx || ctx.state !== 'running') {
      if (tensionGain && ctx) tensionGain.gain.setTargetAtTime(1e-4, ctx.currentTime, 0.03);
      return;
    }
    if (!tensionOsc) {
      tensionOsc = ctx.createOscillator(); tensionGain = ctx.createGain();
      tensionOsc.type = 'sawtooth';
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 660;
      tensionGain.gain.value = 1e-4;
      tensionOsc.connect(flt); flt.connect(tensionGain); tensionGain.connect(master);
      tensionOsc.start();
    }
    const now = ctx.currentTime;
    if (active) {
      tensionOsc.frequency.setTargetAtTime(98 + tension * 120 + Math.min(tagged, 6) * 36, now, 0.03);
      tensionGain.gain.setTargetAtTime(0.045 + Math.min(tagged, 5) * 0.013, now, 0.03);
    } else {
      tensionGain.gain.setTargetAtTime(1e-4, now, 0.025);
    }
  }

  return {
    updateWireHum,
    playAnchorPin: () => { tone('triangle', 245, 84, 0.09, 0.24); tone('sine', 680, 1020, 0.06, 0.12); },
    playTag: (c) => { const p = 440 * Math.pow(1.08, Math.min(c, 10)); tone('square', p, p * 1.18, 0.055, 0.09); },
    playSnap: (kills, od) => {
      noise(od ? 0.26 : 0.14, od ? 0.35 : 0.22, 650);
      tone('sawtooth', od ? 540 : 390, 85, 0.17, 0.22);
      const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
      for (let i = 0; i < Math.min(notes.length, Math.max(1, kills + (od ? 2 : 0))); i += 1) {
        tone('triangle', notes[i], notes[i] * 1.03, 0.22, 0.14, i * 0.024);
      }
    },
    playGraze: () => tone('sine', 1220, 1740, 0.045, 0.11),
    playShard: () => tone('triangle', 800, 1360, 0.075, 0.13),
    playSever: () => { noise(0.17, 0.25, 1400); tone('sawtooth', 280, 75, 0.2, 0.22); },
    playHurt: () => { noise(0.28, 0.36, 240); tone('sawtooth', 195, 42, 0.32, 0.32); },
    playWaveClear: () => [392, 493.88, 587.33, 783.99].forEach((hz, i) => tone('triangle', hz, null, 0.18, 0.15, i * 0.065)),
    playBossWarning: () => { for (let i = 0; i < 3; i += 1) tone('sawtooth', 220, 160, 0.17, 0.19, i * 0.2); },
    playGameOver: () => [349.23, 311.13, 261.63, 196].forEach((hz, i) => tone('sawtooth', hz, hz * 0.94, 0.24, 0.16, i * 0.1)),
    toggleMute: () => { muted = !muted; if (muted && tensionGain && ctx) tensionGain.gain.setTargetAtTime(1e-4, ctx.currentTime, 0.01); return muted; },
    isMuted: () => muted,
  };
}

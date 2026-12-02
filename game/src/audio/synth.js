// Zero-asset procedural Web Audio arcade synthesizer: rising wire hum, harmonic snap chords, graze ticks, boss klaxon.

export function createArcadeAudio() {
  let ctx = null;
  let master = null;
  let tensionOsc = null;
  let tensionGain = null;
  let muted = false;

  function ensureContext() {
    if (muted) return false;
    if (ctx === null) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function playTone({ type = 'triangle', freq = 440, endFreq = null, duration = 0.12, gain = 0.22, delay = 0 }) {
    if (!ensureContext()) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst({ duration = 0.12, gain = 0.18, highpass = 900, delay = 0 }) {
    if (!ensureContext()) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / sampleCount) * 4);
    }
    const now = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpass, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(env);
    env.connect(master);
    source.start(now);
  }

  function updateWireHum(active, tension, taggedCount) {
    if (muted || !ctx || ctx.state !== 'running') {
      if (tensionGain && ctx) tensionGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      return;
    }
    if (!tensionOsc) {
      tensionOsc = ctx.createOscillator();
      tensionGain = ctx.createGain();
      tensionOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      tensionGain.gain.value = 0.0001;
      tensionOsc.connect(filter);
      filter.connect(tensionGain);
      tensionGain.connect(master);
      tensionOsc.start();
    }
    const now = ctx.currentTime;
    if (active) {
      const baseHz = 95 + tension * 115 + Math.min(taggedCount, 6) * 35;
      tensionOsc.frequency.setTargetAtTime(baseHz, now, 0.03);
      tensionGain.gain.setTargetAtTime(0.045 + Math.min(taggedCount, 5) * 0.012, now, 0.03);
    } else {
      tensionGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
  }

  function playAnchorPin() {
    playTone({ type: 'triangle', freq: 240, endFreq: 85, duration: 0.09, gain: 0.24 });
    playTone({ type: 'sine', freq: 660, endFreq: 980, duration: 0.06, gain: 0.12 });
  }

  function playTag(count) {
    const pitch = 440 * Math.pow(1.08, Math.min(count, 10));
    playTone({ type: 'square', freq: pitch, endFreq: pitch * 1.18, duration: 0.055, gain: 0.09 });
  }

  function playSnap(kills, overdrive) {
    playNoiseBurst({ duration: overdrive ? 0.24 : 0.14, gain: overdrive ? 0.34 : 0.22, highpass: 650 });
    playTone({ type: 'sawtooth', freq: overdrive ? 520 : 380, endFreq: 90, duration: 0.16, gain: 0.22 });
    const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
    const chordSize = Math.min(notes.length, Math.max(1, kills + (overdrive ? 2 : 0)));
    for (let i = 0; i < chordSize; i += 1) {
      playTone({
        type: 'triangle',
        freq: notes[i],
        endFreq: notes[i] * 1.03,
        duration: 0.22,
        gain: 0.14,
        delay: i * 0.024,
      });
    }
  }

  function playGraze() {
    playTone({ type: 'sine', freq: 1180, endFreq: 1680, duration: 0.045, gain: 0.11 });
  }

  function playShard() {
    playTone({ type: 'triangle', freq: 780, endFreq: 1320, duration: 0.075, gain: 0.13 });
  }

  function playSever() {
    playNoiseBurst({ duration: 0.16, gain: 0.24, highpass: 1400 });
    playTone({ type: 'sawtooth', freq: 280, endFreq: 75, duration: 0.2, gain: 0.22 });
  }

  function playHurt() {
    playNoiseBurst({ duration: 0.28, gain: 0.35, highpass: 240 });
    playTone({ type: 'sawtooth', freq: 190, endFreq: 42, duration: 0.32, gain: 0.32 });
  }

  function playWaveClear() {
    const fanfare = [392, 493.88, 587.33, 783.99];
    fanfare.forEach((hz, idx) => {
      playTone({ type: 'triangle', freq: hz, duration: 0.18, gain: 0.15, delay: idx * 0.065 });
    });
  }

  function playBossWarning() {
    for (let i = 0; i < 3; i += 1) {
      playTone({ type: 'sawtooth', freq: 220, endFreq: 165, duration: 0.16, gain: 0.18, delay: i * 0.2 });
    }
  }

  function playGameOver() {
    const desc = [349.23, 311.13, 261.63, 196.0];
    desc.forEach((hz, idx) => {
      playTone({ type: 'sawtooth', freq: hz, endFreq: hz * 0.94, duration: 0.24, gain: 0.16, delay: idx * 0.1 });
    });
  }

  function toggleMute() {
    muted = !muted;
    if (muted && tensionGain && ctx) {
      tensionGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.01);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    updateWireHum,
    playAnchorPin,
    playTag,
    playSnap,
    playGraze,
    playShard,
    playSever,
    playHurt,
    playWaveClear,
    playBossWarning,
    playGameOver,
    toggleMute,
    isMuted,
  };
}

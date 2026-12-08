export const defaultAudioPreferences = {
  muted: false,
  music: 0.35,
  effects: 0.65,
  reducedEffects: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
};

const cues = {
  arrow: { notes: [[300, 125, 0, 0.095, 0.22, 'triangle']], air: [2800, 0.11, 0.12] },
  slash: { notes: [[460, 180, 0.045, 0.09, 0.12, 'triangle']], air: [1250, 0.17, 0.26] },
  hit: { notes: [[450, 210, 0, 0.075, 0.37, 'triangle'], [820, 340, 0.02, 0.08, 0.12, 'square']] },
  damage: { notes: [[154, 55, 0, 0.21, 0.35, 'triangle']], air: [340, 0.17, 0.24] },
  bossEnter: { notes: [[87, 65, 0, 0.54, 0.3, 'triangle'], [131, 98, 0.1, 0.52, 0.18, 'sine']] },
  bossHit: { notes: [[205, 74, 0, 0.23, 0.37, 'triangle'], [620, 310, 0.035, 0.13, 0.16, 'square']] },
  bossDown: { notes: [[196, 196, 0, 0.26, 0.26], [294, 294, 0.12, 0.32, 0.22], [440, 440, 0.25, 0.52, 0.26]] },
  ally: { notes: [[440, 440, 0, 0.14, 0.18], [659, 659, 0.085, 0.2, 0.19], [880, 880, 0.17, 0.28, 0.19]] },
  combo: { notes: [[330, 330, 0, 0.09, 0.16], [495, 495, 0.085, 0.13, 0.16]] },
  frost: { notes: [[212, 90, 0, 0.2, 0.27, 'triangle'], [1480, 960, 0.02, 0.12, 0.1], [1860, 1300, 0.08, 0.16, 0.07]], air: [2600, 0.15, 0.2] },
  storm: { notes: [[110, 42, 0, 0.27, 0.36, 'triangle'], [710, 180, 0, 0.13, 0.16, 'square']], air: [1150, 0.23, 0.28] },
  foundryWarning: { notes: [[64, 60, 0, 0.55, 0.26], [128, 164, 0.04, 0.4, 0.16, 'triangle']] },
  victory: { notes: [[262, 262, 0, 0.47, 0.2], [392, 392, 0.16, 0.58, 0.2], [523, 523, 0.31, 0.7, 0.21], [659, 659, 0.42, 0.62, 0.16]] },
  defeat: { notes: [[220, 220, 0, 0.28, 0.2], [165, 165, 0.19, 0.35, 0.22], [110, 82, 0.36, 0.6, 0.19]] }
};

const musicPhrases = [[45, 52, 55, 59, 60, 59, 55, 52], [41, 48, 52, 57, 55, 52, 50, 48]];
class CombatAudio {
  preferences = defaultAudioPreferences;
  playing = false;
  paused = false;
  phrase = 0;

  async unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    if (!this.context) {
      this.context = new Context();
      this.effects = this.context.createGain();
      this.music = this.context.createGain();
      this.effects.connect(this.context.destination);
      this.music.connect(this.context.destination);
      this.noise = this.context.createBuffer(1, this.context.sampleRate / 4, this.context.sampleRate);
      const samples = this.noise.getChannelData(0);
      let state = 4373;
      for (let index = 0; index < samples.length; index++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        samples[index] = state / 2147483648 - 1;
      }
      this.applyMix();
    }
    if (this.context.state === 'suspended') {
      try { await this.context.resume(); } catch { return; }
    }
  }

  setPreferences(preferences) {
    this.preferences = preferences;
    this.applyMix();
  }

  setPaused(paused) {
    this.paused = paused;
    this.applyMix();
  }

  applyMix() {
    const { muted, music, effects } = this.preferences;
    if (!this.context) return;
    this.effects.gain.setTargetAtTime(muted ? 0 : effects, this.context.currentTime, 0.018);
    this.music.gain.setTargetAtTime(muted || this.paused || !this.playing ? 0 : music * 0.3, this.context.currentTime, 0.045);
  }

  tone(channel, [frequency, endFrequency, offset, length, strength, type = 'sine']) {
    const start = this.context.currentTime + offset;
    const end = start + length;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    osc.frequency.exponentialRampToValueAtTime(endFrequency, end);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(strength, start + Math.min(0.035, length / 3));
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain).connect(channel);
    osc.start(start);
    osc.stop(end);
  }

  cue(name, preview = false) {
    if (!this.context || this.preferences.muted || !this.preferences.effects || (this.paused && !preview)) return;
    const { notes, air } = cues[name];
    notes.forEach(note => this.tone(this.effects, note));
    if (!air) return;

    const [center, length, strength] = air;
    const time = this.context.currentTime;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = center;
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(strength, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    source.connect(filter).connect(gain).connect(this.effects);
    source.start(time);
    source.stop(time + length);
  }

  startMusic() {
    if (this.playing) return;
    this.playing = true;
    this.applyMix();
    const playPhrase = () => {
      if (!this.context || this.paused || this.preferences.muted || !this.preferences.music) return;
      const melody = musicPhrases[this.phrase];
      this.phrase = (this.phrase + 1) % musicPhrases.length;
      melody.forEach((pitch, index) => {
        const frequency = 440 * 2 ** ((pitch - 69) / 12);
        this.tone(this.music, [frequency, frequency, index * 0.48, 0.72, 0.14, 'triangle']);
        if (index % 4 === 0) this.tone(this.music, [frequency / 2, frequency / 2, index * 0.48, 1.48, 0.12]);
      });
    };
    playPhrase();
    this.musicTimer = setInterval(playPhrase, 3840);
  }

  stopMusic() {
    this.playing = false;
    clearInterval(this.musicTimer);
    this.applyMix();
  }
}

export const combatAudio = new CombatAudio();


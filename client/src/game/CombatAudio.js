import { voiceLines } from './voiceLines.js';

export const defaultAudioPreferences = {
  muted: false,
  music: 0.35,
  effects: 0.65,
  voices: 0.7,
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
  victory: { notes: [[262, 262, 0, 0.47, 0.2], [392, 392, 0.16, 0.58, 0.2], [523, 523, 0.31, 0.7, 0.21], [659, 659, 0.42, 0.62, 0.16]] },
  defeat: { notes: [[220, 220, 0, 0.28, 0.2], [165, 165, 0.19, 0.35, 0.22], [110, 82, 0.36, 0.6, 0.19]] }
};

const musicPhrases = [[45, 52, 55, 59, 60, 59, 55, 52], [41, 48, 52, 57, 55, 52, 50, 48]];
const voiceStyles = {
  guide: { rate: 0.92, pitch: 0.92 },
  ally: { rate: 1.04, pitch: 1.24 },
  boss: { rate: 0.8, pitch: 0.62 }
};

function voiceAsset(id) {
  return '/assets/voice/' + id + '.mp3';
}

class CombatAudio {
  preferences = defaultAudioPreferences;
  playing = false;
  paused = false;
  phrase = 0;
  voiceGeneration = 0;
  voiceBuffers = new Map();

  async unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) {
      if (!this.voicePlayer && globalThis.Audio && !this.preferences.muted && this.preferences.voices) {
        // Start the reusable player during the input gesture for later dialogue.
        const player = new Audio(voiceAsset('preview'));
        this.voicePlayer = player;
        const generation = this.voiceGeneration;
        player.muted = true;
        void player.play().then(() => {
          if (this.voiceGeneration === generation) player.pause();
        }).catch(() => {});
      }
      return;
    }
    if (!this.context) {
      this.context = new Context();
      this.effects = this.context.createGain();
      this.music = this.context.createGain();
      this.dialogue = this.context.createGain();
      this.effects.connect(this.context.destination);
      this.music.connect(this.context.destination);
      this.dialogue.connect(this.context.destination);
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
    if (preferences.muted || !preferences.voices) this.stopVoice();
    this.applyMix();
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused) this.stopVoice();
    this.applyMix();
  }

  applyMix() {
    const { muted, music, effects, voices } = this.preferences;
    if (this.voicePlayer) this.voicePlayer.volume = muted ? 0 : voices;
    if (!this.context) return;
    this.effects.gain.setTargetAtTime(muted ? 0 : effects, this.context.currentTime, 0.018);
    this.music.gain.setTargetAtTime(muted || this.paused || !this.playing ? 0 : music * 0.3, this.context.currentTime, 0.045);
    this.dialogue.gain.setTargetAtTime(muted ? 0 : voices, this.context.currentTime, 0.018);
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

  stopVoice() {
    this.voiceGeneration++;
    this.voice?.stop();
    this.voice = null;
    this.voicePlayer?.pause();
    globalThis.speechSynthesis?.cancel();
  }

  speak(id, preview = false) {
    if (this.preferences.muted || !this.preferences.voices || (this.paused && !preview)) return;
    this.stopVoice();
    const generation = this.voiceGeneration;
    if (!this.context) {
      this.playRecordedVoice(id, generation);
      return;
    }
    void this.voiceBuffer(id).then(buffer => {
      if (this.voiceGeneration !== generation) return;
      const voice = this.context.createBufferSource();
      voice.buffer = buffer;
      voice.connect(this.dialogue);
      voice.onended = () => { if (this.voice === voice) this.voice = null; };
      voice.start();
      this.voice = voice;
    }).catch(() => {
      if (this.voiceGeneration === generation) this.playRecordedVoice(id, generation);
    });
  }

  playRecordedVoice(id, generation) {
    if (!globalThis.Audio) {
      this.playDeviceVoice(...voiceLines[id]);
      return;
    }
    const player = this.voicePlayer ??= new Audio();
    player.muted = false;
    player.volume = this.preferences.voices;
    player.src = voiceAsset(id);
    void player.play().catch(() => {
      if (this.voiceGeneration === generation) this.playDeviceVoice(...voiceLines[id]);
    });
  }

  voiceBuffer(id) {
    if (!this.voiceBuffers.has(id)) {
      const load = fetch(voiceAsset(id)).then(response => {
        if (!response.ok) throw new Error('Voice clip unavailable');
        return response.arrayBuffer();
      }).then(bytes => this.context.decodeAudioData(bytes)).catch(error => {
        this.voiceBuffers.delete(id);
        throw error;
      });
      this.voiceBuffers.set(id, load);
    }
    return this.voiceBuffers.get(id);
  }

  playDeviceVoice(role, line) {
    const synth = globalThis.speechSynthesis;
    if (!synth || !globalThis.SpeechSynthesisUtterance) return;
    const utterance = new SpeechSynthesisUtterance(line);
    const voices = synth.getVoices().filter(voice => voice.localService && voice.lang.startsWith('en'));
    utterance.voice = voices[role === 'ally' ? 1 : 0] || voices[0] || null;
    utterance.lang = utterance.voice?.lang || 'en-US';
    Object.assign(utterance, voiceStyles[role], { volume: this.preferences.voices });
    synth.cancel();
    synth.speak(utterance);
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
    this.stopVoice();
  }
}

export const combatAudio = new CombatAudio();


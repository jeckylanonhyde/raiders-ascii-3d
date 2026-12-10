import { parseMidi } from './midi.js';

// [from Hz, to Hz, seconds, wave], or wave 'noise' filtered around those pitches.
// `tones` play one after another. Modelled on the 2600's buzzes and crunches.
const EFFECTS = {
  pickup: [[523, 523, 0.07, 'square'], [784, 784, 0.07, 'square'], [1047, 1047, 0.12, 'square']],
  steal: [[700, 500, 0.1, 'square'], [500, 350, 0.1, 'square'], [350, 180, 0.2, 'square']],
  whip: [[3000, 800, 0.06, 'noise'], [5000, 2000, 0.05, 'noise']],
  shot: [[1800, 150, 0.22, 'noise']],
  hit: [[900, 200, 0.12, 'noise'], [160, 60, 0.15, 'square']],
  boom: [[900, 60, 1.4, 'noise']],
  death: [[440, 400, 0.18, 'square'], [370, 340, 0.18, 'square'], [311, 280, 0.18, 'square'], [220, 50, 0.7, 'sawtooth']],
  fall: [[1300, 160, 1.3, 'triangle']],
  warp: [[200, 900, 0.18, 'triangle'], [300, 1200, 0.18, 'triangle'], [400, 1800, 0.25, 'triangle']],
  dig: [[500, 250, 0.12, 'noise']],
  hiss: [[6000, 4500, 0.5, 'noise']],
  buzz: [[190, 210, 0.2, 'sawtooth'], [215, 180, 0.2, 'sawtooth']],
  talk: [[330, 300, 0.05, 'square'], [390, 350, 0.05, 'square'], [310, 290, 0.05, 'square']],
  win: [],
};

const TRACKS = ['title', 'adventure', 'market', 'temple', 'danger', 'flute', 'victory'];
const LOOK_AHEAD = 0.25; // seconds of music queued in advance
const EFFECT_VOLUME = 0.16;
const MUSIC_VOLUME = 0.07;

/** Plays sound effects, and MIDI files through simple 8-bit style voices. */
export class Audio {
  muted = false;
  #context = null;
  #effects = null;
  #music = null;
  #noise = null;
  #songs = new Map();
  #track = null;
  #playing = null; // { song, gain, start, next }

  /** Starts audio. Browsers require this to come from a click or key press. */
  unlock() {
    if (this.#context) {
      this.#context.resume();
      return;
    }
    this.#context = new AudioContext();
    const { sampleRate, destination } = this.#context;
    this.#effects = this.#context.createGain();
    this.#effects.gain.value = EFFECT_VOLUME;
    this.#effects.connect(destination);
    this.#music = this.#context.createGain();
    this.#music.gain.value = MUSIC_VOLUME;
    this.#music.connect(destination);
    this.#noise = this.#context.createBuffer(1, sampleRate, sampleRate);
    const samples = this.#noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    TRACKS.forEach((name) => this.#load(name));
  }

  async #load(name) {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}music/${name}.mid`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.#songs.set(name, parseMidi(await response.arrayBuffer()));
    } catch (error) {
      console.warn(`No music for "${name}":`, error.message);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.#context) {
      this.#effects.gain.value = this.muted ? 0 : EFFECT_VOLUME;
      this.#music.gain.value = this.muted ? 0 : MUSIC_VOLUME;
    }
  }

  effect(name) {
    if (!this.#context) return;
    let at = this.#context.currentTime;
    for (const [from, to, seconds, wave] of EFFECTS[name]) {
      this.#voice(this.#effects, { at, from, to, seconds, wave, volume: 1 });
      at += seconds;
    }
  }

  /** Call every frame with the track that should be playing. */
  update(track) {
    if (!this.#context) return;
    const now = this.#context.currentTime;
    const song = this.#songs.get(track);
    if (track !== this.#track || (song && song !== this.#playing?.song)) {
      this.#track = track;
      this.#playing?.gain.gain.setTargetAtTime(0, now, 0.05); // fade the old song out
      this.#playing = null;
      if (song) {
        const gain = this.#context.createGain();
        gain.connect(this.#music);
        this.#playing = { song, gain, start: now + 0.1, next: 0 };
      }
    }
    const playing = this.#playing;
    if (!playing || song.notes.length === 0) return;
    for (;;) {
      const note = song.notes[playing.next];
      const at = playing.start + note.at;
      if (at > now + LOOK_AHEAD) break;
      // After a pause (a hidden tab), skip what should already have played.
      if (at > now - 0.05) this.#note(playing.gain, note, Math.max(at, now));
      playing.next++;
      if (playing.next === song.notes.length) {
        playing.next = 0;
        playing.start += song.seconds;
        if (playing.start + song.seconds < now) playing.start = now;
      }
    }
  }

  #note(output, { pitch, channel, volume, length }, at) {
    if (channel === 9) { // the MIDI drum channel
      const deep = pitch < 40;
      this.#voice(output, { at, from: deep ? 160 : 5000, to: deep ? 50 : 3000, seconds: deep ? 0.12 : 0.05, wave: deep ? 'triangle' : 'noise', volume: volume * (deep ? 2 : 0.6) });
      return;
    }
    const pitchHz = 440 * 2 ** ((pitch - 69) / 12);
    const wave = channel === 1 ? 'triangle' : channel === 2 ? 'sawtooth' : 'square';
    this.#voice(output, { at, from: pitchHz, to: pitchHz, seconds: Math.max(0.05, length * 0.95), wave, volume: volume * (channel === 1 ? 2 : channel === 2 ? 0.5 : 1) });
  }

  #voice(output, { at, from, to, seconds, wave, volume }) {
    const context = this.#context;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.setValueAtTime(volume, at + seconds * 0.6);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    gain.connect(output);

    let source;
    let pitch;
    if (wave === 'noise') {
      source = context.createBufferSource();
      source.buffer = this.#noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      pitch = filter.frequency;
      source.connect(filter).connect(gain);
    } else {
      source = context.createOscillator();
      source.type = wave;
      pitch = source.frequency;
      source.connect(gain);
    }
    pitch.setValueAtTime(from, at);
    pitch.exponentialRampToValueAtTime(to, at + seconds);
    source.onended = () => gain.disconnect();
    source.start(at);
    source.stop(at + seconds);
  }
}

const ROOM_TRACKS = {
  market: 'market', blackMarket: 'market',
  temple: 'temple', treasure: 'temple', map: 'temple',
  spider: 'danger', shining: 'danger', den: 'danger', well: 'danger', mesaSide: 'danger',
};

/** Which track suits the state of the game. */
export function trackFor(game) {
  if (game.phase === 'end') return game.won ? 'victory' : 'title';
  if (game.phase !== 'play') return 'title';
  if (game.item === 'flute') return 'flute';
  return ROOM_TRACKS[game.roomId] ?? 'adventure';
}

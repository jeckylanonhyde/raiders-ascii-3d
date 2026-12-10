// Writes the game's music to public/music as MIDI files: npm run music
// The tunes are original, so they can be shared freely. To use your own music,
// replace any of the .mid files (channel 10 is drums).
import { writeFileSync } from 'node:fs';

const BEAT = 96; // ticks
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4:1 D#4:.5 -:1' -> notes; a dash rests, and the number is in beats. */
function parse(text) {
  return text.trim().split(/[\s|]+/).map((token) => {
    const [name, beats] = token.split(':');
    const ticks = Math.round(Number(beats) * BEAT);
    if (name === '-') return { ticks, pitch: null };
    const [, letter, sharp, octave] = name.match(/^([A-G])([#b]?)(\d)$/);
    const shift = { '#': 1, b: -1, '': 0 }[sharp];
    return { ticks, pitch: 12 * (Number(octave) + 1) + NAMES[letter] + shift };
  });
}

function variable(value) {
  const bytes = [value & 127];
  while ((value >>= 7)) bytes.unshift((value & 127) | 128);
  return bytes;
}

const bytes32 = (n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const chunk = (id, body) => [...Buffer.from(id), ...bytes32(body.length), ...body];

function track(channel, text, volume, program) {
  const body = channel === 9 ? [] : [0, 0xc0 | channel, program];
  let wait = 0;
  for (const { ticks, pitch } of parse(text)) {
    if (pitch === null) wait += ticks;
    else {
      body.push(...variable(wait), 0x90 | channel, pitch, volume, ...variable(ticks), 0x80 | channel, pitch, 0);
      wait = 0;
    }
  }
  return chunk('MTrk', [...body, ...variable(wait), 0xff, 0x2f, 0]);
}

const totalBeats = (text) => parse(text).reduce((sum, note) => sum + note.ticks, 0) / BEAT;

function write(name, tempo, { lead, bass, harmony, drums }) {
  const length = totalBeats(lead);
  const fill = (text) => {
    const times = length / totalBeats(text);
    if (!Number.isInteger(times)) throw new Error(`${name}: ${totalBeats(text)} beats do not fit ${length}`);
    return Array(times).fill(text.trim()).join(' ');
  };
  const micros = Math.round(60e6 / tempo);
  const tracks = [chunk('MTrk', [0, 0xff, 0x51, 3, micros >> 16, (micros >> 8) & 255, micros & 255, 0, 0xff, 0x2f, 0])];
  tracks.push(track(0, lead, 95, 80), track(1, fill(bass), 90, 38));
  if (harmony) tracks.push(track(2, fill(harmony), 60, 81));
  if (drums) tracks.push(track(9, fill(drums), 80, 0));
  const header = chunk('MThd', [0, 1, 0, tracks.length, 0, BEAT]);
  const file = new URL(`../public/music/${name}.mid`, import.meta.url);
  writeFileSync(file, Buffer.from([...header, ...tracks.flat()]));
}

const MARCH = 'C2:.5 F#2:.25 F#2:.25 F#2:.5 F#2:.5 C2:.5 F#2:.5 F#2:.5 F#2:.5';

write('title', 126, {
  lead: `
    C5:1.5 G4:.5 C5:1 D5:1 | Eb5:1 D5:.5 C5:.5 G5:2 | F5:1.5 Eb5:.5 D5:1 Bb4:1 | C5:3 -:1 |
    C5:1.5 G4:.5 C5:1 D5:1 | Eb5:1 F5:.5 G5:.5 Ab5:2 | G5:1 Eb5:.5 C5:.5 D5:1 B4:1 | C5:3 -:1 |
    Ab5:1 G5:.5 F5:.5 Ab5:2 | G5:1 F5:.5 Eb5:.5 G5:2 | F5:.5 Eb5:.5 D5:.5 F5:.5 Eb5:.5 D5:.5 C5:1 | D5:2 G4:2 |
    C5:1.5 G4:.5 C5:1 D5:1 | Eb5:1 F5:.5 G5:.5 Ab5:2 | G5:1 Eb5:.5 C5:.5 D5:1 B4:1 | C5:3 -:1`,
  bass: `
    C3:1 G2:1 C3:1 G2:1 | C3:1 G2:1 C3:1 G2:1 | Bb2:1 F2:1 Bb2:1 F2:1 | C3:1 G2:1 C3:1 G2:1 |
    C3:1 G2:1 C3:1 G2:1 | Ab2:1 Eb3:1 Ab2:1 Eb3:1 | G2:1 D3:1 G2:1 D3:1 | C3:1 G2:1 C3:1 G2:1 |
    F2:1 C3:1 F2:1 C3:1 | Eb3:1 Bb2:1 Eb3:1 Bb2:1 | D3:1 Ab2:1 D3:1 Ab2:1 | G2:1 D3:1 G2:1 B2:1 |
    C3:1 G2:1 C3:1 G2:1 | Ab2:1 Eb3:1 Ab2:1 Eb3:1 | G2:1 D3:1 G2:1 D3:1 | C3:1 G2:1 C3:1 G2:1`,
  drums: MARCH,
});

write('adventure', 112, {
  lead: `
    A4:1 -:.5 E4:.5 A4:.5 B4:.5 C5:1 | B4:1 G4:1 E4:2 | F4:1 -:.5 A4:.5 C5:.5 B4:.5 A4:1 | B4:2 -:2 |
    A4:1 -:.5 E4:.5 A4:.5 B4:.5 C5:1 | D5:1 B4:1 E5:2 | F5:.5 E5:.5 D5:.5 C5:.5 B4:1 G#4:1 | A4:2 -:2`,
  bass: `
    A2:.5 E3:.5 A2:.5 E3:.5 A2:.5 E3:.5 A2:.5 E3:.5 | E2:.5 B2:.5 E2:.5 B2:.5 E2:.5 B2:.5 E2:.5 B2:.5 |
    F2:.5 C3:.5 F2:.5 C3:.5 F2:.5 C3:.5 F2:.5 C3:.5 | E2:.5 B2:.5 E2:.5 B2:.5 E2:.5 B2:.5 G#2:.5 B2:.5`,
  drums: 'C2:1 F#2:.5 F#2:.5 C2:.5 C2:.5 F#2:1',
});

write('market', 120, {
  lead: `
    D5:.5 Eb5:.5 F#5:.5 G5:.5 F#5:1 Eb5:.5 D5:.5 | C5:.5 D5:.5 Eb5:.5 D5:.5 C5:.5 Bb4:.5 A4:1 |
    Bb4:.5 C5:.5 D5:.5 Eb5:.5 D5:1 C5:.5 Bb4:.5 | A4:.5 Bb4:.5 C5:.5 Bb4:.5 A4:2 |
    D5:.5 D5:.25 Eb5:.25 F#5:.5 A5:.5 G5:1 F#5:.5 Eb5:.5 | D5:.5 Eb5:.5 D5:.5 C5:.5 Bb4:1 G4:1 |
    A4:.5 Bb4:.5 C5:.5 D5:.5 Eb5:.5 D5:.5 C5:.5 Bb4:.5 | A4:1 F#4:1 D4:2`,
  bass: 'D3:.75 D3:.25 A2:.5 D3:.5 D3:.75 A2:.25 D3:1',
  drums: 'C2:.75 F#2:.25 F#2:.5 C2:.5 F#2:.5 C2:.5 F#2:.5 F#2:.5',
});

write('temple', 72, {
  lead: `
    E4:2 F4:1 E4:1 | D4:1 E4:3 | G4:2 F4:1 E4:1 | D#4:4 |
    E4:2 A4:1 G#4:1 | A4:1 B4:1 C5:2 | B4:1 A4:1 F4:1 E4:1 | E4:4`,
  bass: 'E2:4 | E2:2 B2:2 | C3:4 | B2:4',
  harmony: 'B3:4 | A3:4 | G3:4 | F#3:4',
});

write('danger', 140, {
  lead: `
    E4:.5 -:.5 F4:.5 -:.5 E4:.5 -:.5 Bb4:1 | A4:.5 G#4:.5 A4:.5 F4:.5 E4:2 |
    E4:.5 -:.5 F4:.5 -:.5 E4:.5 -:.5 B4:1 | C5:.5 B4:.5 Bb4:.5 A4:.5 G#4:2`,
  bass: 'E2:.5 E2:.5 F2:.5 E2:.5 E2:.5 E2:.5 Bb2:.5 E2:.5',
  drums: 'C2:.5 F#2:.5 C2:.5 F#2:.5',
});

write('flute', 108, {
  lead: `
    A5:.5 B5:.5 C6:.5 D#6:.5 E6:1 D#6:.5 C6:.5 | B5:.5 C6:.5 B5:.5 A5:.5 G#5:1 A5:1 |
    E6:.5 F6:.5 E6:.5 D#6:.5 C6:.5 D#6:.5 C6:.5 B5:.5 | A5:.5 B5:.25 C6:.25 B5:.5 G#5:.5 A5:2`,
  bass: 'A2:1 E3:1 A2:1 E3:1',
});

write('victory', 132, {
  lead: `
    G4:.5 C5:.5 E5:.5 G5:1.5 E5:1 | A5:1.5 G5:.5 F5:1 D5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:2 G5:2 |
    G4:.5 C5:.5 E5:.5 G5:1.5 E5:1 | A5:1 B5:.5 C6:.5 A5:2 | G5:1 E5:1 F5:1 D5:1 | C5:3 -:1`,
  bass: `
    C3:1 G2:1 C3:1 G2:1 | F2:1 C3:1 D3:1 A2:1 | E3:1 B2:1 C3:1 G2:1 | G2:1 D3:1 G2:1 D3:1 |
    C3:1 G2:1 C3:1 G2:1 | F2:1 C3:1 F2:1 C3:1 | G2:1 D3:1 G2:1 D3:1 | C3:1 G2:1 C3:2`,
  drums: MARCH,
});

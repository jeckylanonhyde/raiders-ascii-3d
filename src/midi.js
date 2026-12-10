/**
 * Reads a Standard MIDI File.
 * @param buffer ArrayBuffer
 * @returns {{ seconds, notes: { at, length, pitch, channel, volume }[] }} in seconds
 */
export function parseMidi(buffer) {
  const data = new DataView(buffer);
  let at = 0;
  const byte = () => data.getUint8(at++);
  const word = () => (byte() << 8) | byte();
  const long = () => ((word() << 16) | word()) >>> 0;
  const variable = () => {
    let value = 0;
    let next;
    do {
      next = byte();
      value = (value << 7) | (next & 0x7f);
    } while (next & 0x80);
    return value;
  };

  if (long() !== 0x4d546864) throw new Error('Not a MIDI file');
  const headerEnd = long() + 8;
  word(); // format: tracks are merged either way
  word(); // track count: read until the data ends instead
  const perBeat = word();
  if (perBeat & 0x8000) throw new Error('SMPTE-timed MIDI files are not supported');
  at = headerEnd;

  const tempos = [{ tick: 0, micros: 500000 }];
  const raw = [];
  let lastTick = 0;
  while (at + 8 <= data.byteLength) {
    const isTrack = long() === 0x4d54726b;
    const size = long();
    const end = at + size;
    if (isTrack) readTrack(end);
    at = end;
  }

  function readTrack(end) {
    const sounding = new Map();
    let tick = 0;
    let status = 0;
    while (at < end) {
      tick += variable();
      if (data.getUint8(at) & 0x80) status = byte(); // else: running status
      const channel = status & 15;
      const type = status >> 4;
      if (status === 0xff) {
        const meta = byte();
        const size = variable();
        if (meta === 0x51) {
          tempos.push({ tick, micros: (data.getUint8(at) << 16) | data.getUint16(at + 1) });
        }
        at += size;
      } else if (status === 0xf0 || status === 0xf7) {
        const size = variable();
        at += size;
      } else if (type === 8 || type === 9) {
        const pitch = byte();
        const volume = byte() / 127;
        const key = channel * 128 + pitch;
        const note = sounding.get(key);
        if (note) note.end = tick;
        sounding.delete(key);
        if (type === 9 && volume > 0) {
          const started = { tick, end: tick, pitch, channel, volume };
          sounding.set(key, started);
          raw.push(started);
        }
      } else at += type === 12 || type === 13 ? 1 : 2;
    }
    lastTick = Math.max(lastTick, tick);
    for (const note of sounding.values()) note.end = tick;
  }

  tempos.sort((a, b) => a.tick - b.tick);
  const toSeconds = (tick) => {
    let seconds = 0;
    tempos.forEach(({ tick: from, micros }, i) => {
      const until = Math.min(tick, tempos[i + 1]?.tick ?? tick);
      if (until > from) seconds += ((until - from) / perBeat) * (micros / 1e6);
    });
    return seconds;
  };
  const notes = raw
    .map(({ tick, end, pitch, channel, volume }) => {
      const start = toSeconds(tick);
      return { at: start, length: toSeconds(end) - start, pitch, channel, volume };
    })
    .sort((a, b) => a.at - b.at);
  return { seconds: toSeconds(lastTick), notes };
}

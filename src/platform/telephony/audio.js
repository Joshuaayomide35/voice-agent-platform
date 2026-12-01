"use strict";
// Phone audio (G.711 mu-law, 8 kHz) <-> the voice models' PCM16 mono 24 kHz.
// Same path for Grok and OpenAI, so both providers (and the fallback) behave alike.

const BIAS = 0x84, CLIP = 32635;

const DECODE = new Int16Array(256);
for (let i = 0; i < 256; i++) {
  const u = ~i & 0xff;
  const sign = u & 0x80, exp = (u >> 4) & 0x07, man = u & 0x0f;
  let s = ((man << 3) + BIAS) << exp;
  s -= BIAS;
  DECODE[i] = sign ? -s : s;
}

function encodeSample(s) {
  let sign = (s >> 8) & 0x80;
  if (sign) s = -s;
  if (s > CLIP) s = CLIP;
  s += BIAS;
  let exp = 7;
  for (let mask = 0x4000; (s & mask) === 0 && exp > 0; exp--, mask >>= 1);
  const man = (s >> (exp + 3)) & 0x0f;
  return ~(sign | (exp << 4) | man) & 0xff;
}

// mu-law 8 kHz -> PCM16LE 24 kHz (linear interpolation, x3).
function ulawToPcm24k(buf, state = {}) {
  const out = Buffer.alloc(buf.length * 6);
  let prev = state.prev || 0;
  for (let i = 0; i < buf.length; i++) {
    const cur = DECODE[buf[i]];
    const o = i * 6;
    out.writeInt16LE(Math.round(prev + (cur - prev) / 3), o);
    out.writeInt16LE(Math.round(prev + (2 * (cur - prev)) / 3), o + 2);
    out.writeInt16LE(cur, o + 4);
    prev = cur;
  }
  state.prev = prev;
  return out;
}

// PCM16LE 24 kHz -> mu-law 8 kHz (average of 3 samples = simple low-pass, then /3).
// Keeps leftover samples between chunks in state.rest.
function pcm24kToUlaw(buf, state = {}) {
  const input = state.rest && state.rest.length ? Buffer.concat([state.rest, buf]) : buf;
  const samples = Math.floor(input.length / 2);
  const frames = Math.floor(samples / 3);
  const out = Buffer.alloc(frames);
  for (let f = 0; f < frames; f++) {
    const o = f * 6;
    const avg = (input.readInt16LE(o) + input.readInt16LE(o + 2) + input.readInt16LE(o + 4)) / 3;
    out[f] = encodeSample(Math.round(avg));
  }
  state.rest = input.subarray(frames * 6);
  return out;
}

module.exports = { ulawToPcm24k, pcm24kToUlaw, encodeSample, DECODE };

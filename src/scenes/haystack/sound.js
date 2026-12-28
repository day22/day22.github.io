// The beach, made from filtered noise and a few soft tones: nothing to
// download. Waves follow the swash on screen, wings follow the flock, and a
// slow chord underneath opens up as the flock spreads.

const LEVEL = 0.8;
const CHORD_SECONDS = 15;
// Slow, open chords in D (MIDI notes).
const CHORDS = [
  [38, 57, 61, 64, 66],
  [35, 54, 57, 62, 64],
  [43, 55, 59, 62, 69],
  [40, 55, 59, 62, 66],
];
const BELLS = [74, 76, 78, 81, 83, 86];

const hz = (note) => 440 * 2 ** ((note - 69) / 12);

const noiseBuffer = (ctx, seconds, soft) => {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  const blend = Math.floor(ctx.sampleRate * 0.5);
  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    const raw = new Float32Array(out.length + blend);
    let low = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const white = Math.random() * 2 - 1;
      low += (white - low) * 0.09;
      raw[i] = soft ? low * 3 : white;
    }
    out.set(raw.subarray(0, out.length));
    // Fade the tail into the start so the loop has no seam.
    for (let i = 0; i < blend; i += 1) {
      const k = i / blend;
      out[i] = raw[i] * Math.sqrt(k) + raw[out.length + i] * Math.sqrt(1 - k);
    }
  }
  return buffer;
};

const roomBuffer = (ctx) => {
  const length = Math.floor(ctx.sampleRate * 4);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < length; i += 1) {
      const k = i / length;
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * k);
      out[i] = low * (1 - k) ** 3;
    }
  }
  return buffer;
};

// Must be called from a click: browsers only start sound on a gesture.
export function createSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const gain = (value, to) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  };
  const filter = (type, frequency, q, to) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(to);
    return node;
  };
  const pan = (to) => {
    if (!ctx.createStereoPanner) return { node: to, set() {} };
    const node = ctx.createStereoPanner();
    node.connect(to);
    return { node, set: (v) => node.pan.setTargetAtTime(v, ctx.currentTime, 0.4) };
  };

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.connect(ctx.destination);
  const master = gain(0, limiter);
  const room = ctx.createConvolver();
  room.buffer = roomBuffer(ctx);
  room.connect(gain(0.5, master));

  const soft = noiseBuffer(ctx, 9, true);
  const bright = noiseBuffer(ctx, 7, false);
  const play = (buffer, to, rate = 1) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(to);
    source.start();
  };

  // Ocean: a constant low roar, a body that swells, and hissing foam.
  play(soft, filter('lowpass', 190, 0.4, gain(0.34, master)), 0.7);
  const waveGain = gain(0, master);
  const waveTone = filter('lowpass', 500, 0.3, waveGain);
  play(soft, waveTone);
  const foamGain = gain(0, master);
  play(bright, filter('highpass', 2400, 0.3, filter('lowpass', 7500, 0.3, foamGain)));

  // Wind.
  const windGain = gain(0.05, master);
  const windTone = filter('bandpass', 420, 1.6, windGain);
  play(soft, windTone, 1.2);

  // Wings: airy noise fluttering at about the speed the birds flap.
  const wingsPan = pan(master);
  const wingsGain = gain(0, wingsPan.node);
  const flutter = gain(0.6, wingsGain);
  [[7.3, 0.26], [10.9, 0.2]].forEach(([rate, depth]) => {
    const wobble = ctx.createOscillator();
    wobble.frequency.value = rate;
    wobble.connect(gain(depth, flutter.gain));
    wobble.start();
  });
  const wingsTone = filter('bandpass', 1300, 0.7, flutter);
  play(bright, wingsTone, 0.8);

  // Chords.
  const padGain = gain(0.15, master);
  padGain.connect(room);
  const padTone = filter('lowpass', 500, 0.5, padGain);
  let chord = 0;
  let nextChord = ctx.currentTime + 0.3;
  const voice = (note, at, length, level) => {
    [-5, 5].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = hz(note);
      osc.detune.value = detune;
      const env = gain(0, padTone);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(level, at + length * 0.36);
      env.gain.linearRampToValueAtTime(0, at + length);
      osc.connect(env);
      osc.start(at);
      osc.stop(at + length + 0.1);
      osc.onended = () => env.disconnect();
    });
  };

  // A quiet bell when the whole flock turns.
  const bellPan = pan(room);
  let heading = null;
  let lastBell = 0;
  const bell = (level) => {
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.value = hz(BELLS[Math.floor(Math.random() * BELLS.length)]);
    const env = gain(0, bellPan.node);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 3.2);
    osc.connect(env);
    osc.start(at);
    osc.stop(at + 3.3);
    osc.onended = () => env.disconnect();
  };

  let on = false;
  let resting = 0;
  const wake = () => {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };

  return {
    setOn(next) {
      on = next;
      clearTimeout(resting);
      if (on) wake();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(on ? LEVEL : 0, ctx.currentTime, on ? 0.7 : 0.15);
      if (!on) resting = setTimeout(() => ctx.suspend().catch(() => {}), 1200);
    },
    // Quiet while the tab is in the background.
    setHidden(hidden) {
      if (!on) return;
      if (hidden) ctx.suspend().catch(() => {});
      else wake();
    },
    update({ time, swash, mood, half }) {
      if (!on || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const ease = (param, value, seconds) => param.setTargetAtTime(value, now, seconds);
      const side = Math.max(-0.8, Math.min(0.8, mood.x / half));

      ease(waveGain.gain, 0.06 + swash * 0.42, 0.25);
      ease(waveTone.frequency, 320 + swash * 900, 0.3);
      ease(foamGain.gain, 0.003 + swash * swash * 0.045, 0.35);
      ease(windGain.gain, 0.06 + 0.04 * Math.sin(time * 0.23), 0.5);
      ease(windTone.frequency, 430 + 160 * Math.sin(time * 0.17 + 1), 0.5);

      const stir = Math.max(0, Math.min(1, mood.stir * 2.2));
      ease(wingsGain.gain, 0.012 + stir * 0.075, 0.25);
      ease(wingsTone.frequency, 1050 + stir * 900, 0.3);
      wingsPan.set(side);
      ease(padTone.frequency, 330 + Math.min(1, mood.spread * 2) * 900, 0.8);

      if (now > nextChord - 0.2) {
        const at = Math.max(now, nextChord);
        CHORDS[chord % CHORDS.length].forEach((note, i) =>
          voice(note, at + i * 0.35, CHORD_SECONDS * 1.45, i ? 0.11 : 0.2)
        );
        chord += 1;
        nextChord = at + CHORD_SECONDS;
      }

      if (heading === null) heading = mood.heading;
      const turn = Math.abs(Math.atan2(Math.sin(mood.heading - heading), Math.cos(mood.heading - heading)));
      if (turn > 1.1 && now - lastBell > 1.8) {
        heading = mood.heading;
        lastBell = now;
        bellPan.set(side);
        bell(0.05 + stir * 0.05);
      }
    },
    dispose() {
      clearTimeout(resting);
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    },
  };
}

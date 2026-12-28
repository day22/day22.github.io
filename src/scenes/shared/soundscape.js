// Everything the scenes' sounds share: building blocks for noise, filters and
// soft chords, and turning the whole thing on and off. All of it is made in the
// browser, so there is nothing to download.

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

// Must be called from a click: browsers only start sound on a gesture. The
// build function wires up one scene and returns what to do on every frame.
export function createSoundscape(level, build) {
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
    return { node, set: (v, seconds = 0.4) => node.pan.setTargetAtTime(v, ctx.currentTime, seconds) };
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
  const loop = (buffer, to, rate = 1) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(to);
    source.start();
  };
  const ease = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds);

  // Slow chords that overlap as they fade. Notes are MIDI numbers, bass first.
  const chords = (list, seconds, volume) => {
    const out = gain(volume, master);
    out.connect(room);
    const tone = filter('lowpass', 500, 0.5, out);
    let count = 0;
    let next = ctx.currentTime + 0.3;
    const voice = (note, at, length, loudness) => {
      [-5, 5].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = hz(note);
        osc.detune.value = detune;
        const env = gain(0, tone);
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(loudness, at + length * 0.36);
        env.gain.linearRampToValueAtTime(0, at + length);
        osc.connect(env);
        osc.start(at);
        osc.stop(at + length + 0.1);
        osc.onended = () => env.disconnect();
      });
    };
    return {
      tone,
      update() {
        const now = ctx.currentTime;
        if (now < next - 0.2) return;
        const at = Math.max(now, next);
        list[count % list.length].forEach((note, i) =>
          voice(note, at + i * 0.35, seconds * 1.45, i ? 0.11 : 0.2)
        );
        count += 1;
        next = at + seconds;
      },
    };
  };

  // One soft bell with a long tail.
  const bell = (note, loudness, to) => {
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.value = hz(note);
    const env = gain(0, to);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(loudness, at + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 3.2);
    osc.connect(env);
    osc.start(at);
    osc.stop(at + 3.3);
    osc.onended = () => env.disconnect();
  };

  const update = build({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords, bell });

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
      master.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, on ? 0.7 : 0.15);
      if (!on) resting = setTimeout(() => ctx.suspend().catch(() => {}), 1200);
    },
    // Quiet while the tab is in the background.
    setHidden(hidden) {
      if (!on) return;
      if (hidden) ctx.suspend().catch(() => {});
      else wake();
    },
    update(state) {
      if (on && ctx.state === 'running') update(state);
    },
    dispose() {
      clearTimeout(resting);
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    },
  };
}

import { createSoundscape } from '../shared/soundscape';

// Downtown on a December evening: river and traffic hum, crows near and far,
// and a rush of wings when a tree empties.

// Low, open chords in A minor.
const CHORDS = [
  [45, 57, 60, 64, 71],
  [41, 57, 60, 64, 67],
  [38, 57, 62, 65, 69],
  [40, 55, 59, 64, 66],
];

export const createSound = () =>
  createSoundscape(0.8, ({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords }) => {
    loop(soft, filter('lowpass', 150, 0.5, gain(0.42, master)), 0.6);
    const traffic = gain(0.05, master);
    const trafficTone = filter('bandpass', 380, 0.7, traffic);
    loop(soft, trafficTone, 0.9);
    const river = gain(0.007, master);
    loop(bright, filter('bandpass', 1500, 0.5, river), 0.5);

    // Wings beating up out of a tree.
    const wings = gain(0, master);
    const beating = gain(0.6, wings);
    [[4.6, 0.3], [6.1, 0.22]].forEach(([rate, depth]) => {
      const wobble = ctx.createOscillator();
      wobble.frequency.value = rate;
      wobble.connect(gain(depth, beating.gain));
      wobble.start();
    });
    loop(bright, filter('bandpass', 820, 0.7, beating), 0.6);

    // A caw: a rough buzz shaped by a throat, falling in pitch as it ends.
    const near = gain(1.7, master);
    const far = filter('lowpass', 1700, 0.4, gain(1.7, master));
    far.connect(room);
    const caw = (at, pitch, length, loudness, to) => {
      const env = gain(0, to);
      const throat = filter('bandpass', pitch * 2.7, 1.5, env);
      const chest = filter('bandpass', pitch * 4.6, 2.4, gain(0.5, env));
      const rough = gain(0.62, throat);
      rough.connect(chest);
      const voice = ctx.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(pitch * 0.9, at);
      voice.frequency.linearRampToValueAtTime(pitch * 1.06, at + length * 0.25);
      voice.frequency.linearRampToValueAtTime(pitch * 0.78, at + length);
      const rasp = ctx.createOscillator();
      rasp.type = 'sawtooth';
      rasp.frequency.value = 62 + Math.random() * 34;
      rasp.connect(gain(0.5, rough.gain));
      const breath = ctx.createBufferSource();
      breath.buffer = bright;
      breath.connect(gain(0.3, rough));
      voice.connect(rough);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(loudness, at + 0.022);
      env.gain.setValueAtTime(loudness * 0.9, at + length * 0.6);
      env.gain.linearRampToValueAtTime(0, at + length);
      [voice, rasp].forEach((osc) => {
        osc.start(at);
        osc.stop(at + length + 0.02);
      });
      breath.start(at, Math.random() * 5, length + 0.02);
      voice.onended = () => env.disconnect();
    };
    // Each crow says it a few times.
    const call = (side, close) => {
      const place = pan(close ? near : far);
      place.set(side, 0.001);
      const pitch = 400 + Math.random() * 190;
      const length = 0.17 + Math.random() * 0.15;
      const loudness = close ? 0.1 + Math.random() * 0.12 : 0.05 + Math.random() * 0.09;
      const times = 1 + Math.floor(Math.random() * 3.6);
      let at = ctx.currentTime + 0.03;
      for (let i = 0; i < times; i += 1) {
        caw(at, pitch * (1 - i * 0.015), length, loudness, place.node);
        at += length + 0.1 + Math.random() * 0.12;
      }
    };

    const pad = chords(CHORDS, 16, 0.13);
    let nextCall = 0;

    return ({ time, mood, half }) => {
      const now = ctx.currentTime;
      const side = Math.max(-0.7, Math.min(0.7, mood.x / half));
      ease(traffic.gain, 0.06 + 0.035 * Math.sin(time * 0.17), 0.8);
      ease(trafficTone.frequency, 380 + 120 * Math.sin(time * 0.11 + 2), 0.8);
      ease(wings.gain, 0.004 + mood.burst * 0.085, mood.burst > 0.8 ? 0.12 : 0.5);
      ease(pad.tone.frequency, 360 + mood.stir * 700, 1);
      pad.update();
      if (now > nextCall) {
        const busy = 0.35 + mood.burst * 2.4;
        nextCall = now + (0.12 + Math.random() * 0.95) / (busy * 1.5);
        call(Math.max(-0.95, Math.min(0.95, side + Math.random() * 1.4 - 0.7)), Math.random() < 0.2 + mood.burst * 0.2);
      }
    };
  });

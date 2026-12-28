import { createSoundscape } from '../shared/soundscape';

// A September evening on the hill: crickets, a murmuring crowd that lifts as
// the birds pour in, and swifts chittering overhead.

// Warm chords in G.
const CHORDS = [
  [43, 59, 62, 66, 69],
  [40, 59, 62, 64, 71],
  [48, 60, 64, 67, 71],
  [38, 57, 62, 64, 69],
];
const BELLS = [74, 76, 79, 81, 83];

export const createSound = () =>
  createSoundscape(1.5, ({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords, bell }) => {
    // The crowd: noise shaped like many far-off voices.
    const crowdGain = gain(0.05, master);
    [[330, 0.31], [560, 0.47], [980, 0.23]].forEach(([frequency, rate], i) => {
      const voices = gain(0.7, crowdGain);
      const wobble = ctx.createOscillator();
      wobble.frequency.value = rate * 5;
      wobble.connect(gain(0.24, voices.gain));
      wobble.start();
      loop(soft, filter('bandpass', frequency, 2.2, voices), 0.8 + i * 0.17);
    });

    const breeze = gain(0.05, master);
    loop(soft, filter('lowpass', 420, 0.3, breeze), 0.9);

    // Crickets: a high tone switched on and off very fast, in slow pulses.
    const crickets = gain(0.0065, master);
    [[4300, 23, 1.15, -0.6], [4650, 26, 0.92, 0.55]].forEach(([tone, trill, pulse, side]) => {
      const place = pan(crickets);
      place.set(side, 0.01);
      const slow = gain(0.5, place.node);
      const fast = gain(0.5, slow);
      [[trill, fast], [pulse, slow]].forEach(([rate, target]) => {
        const gate = ctx.createOscillator();
        gate.type = 'square';
        gate.frequency.value = rate;
        gate.connect(gain(0.5, target.gain));
        gate.start();
      });
      const osc = ctx.createOscillator();
      osc.frequency.value = tone;
      osc.connect(fast);
      osc.start();
    });

    // The rush of the funnel.
    const rushGain = gain(0, master);
    loop(bright, filter('bandpass', 2100, 0.6, rushGain), 0.7);

    // One bird's chitter: a burst of very quick falling chirps.
    const birds = gain(0.9, master);
    birds.connect(room);
    const chitter = (loudness) => {
      const place = pan(birds);
      place.set(Math.random() * 1.5 - 0.75, 0.001);
      const env = gain(0, place.node);
      const osc = ctx.createOscillator();
      const top = 5200 + Math.random() * 1700;
      const chirps = 5 + Math.floor(Math.random() * 9);
      const gap = 0.036 + Math.random() * 0.018;
      let at = ctx.currentTime + 0.02;
      osc.frequency.setValueAtTime(top, at);
      osc.connect(env);
      osc.start(at);
      for (let i = 0; i < chirps; i += 1) {
        const level = loudness * Math.sin(((i + 0.7) / chirps) * Math.PI);
        osc.frequency.setValueAtTime(top * (1 - i * 0.012), at);
        osc.frequency.exponentialRampToValueAtTime(top * 0.74, at + gap * 0.7);
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(Math.max(0, level), at + 0.004);
        env.gain.linearRampToValueAtTime(0, at + gap * 0.72);
        at += gap;
      }
      osc.stop(at + 0.05);
      osc.onended = () => env.disconnect();
    };

    const pad = chords(CHORDS, 14, 0.13);
    let nextCall = 0;
    let nextBell = 6;
    let last = 0;

    return ({ time, mood }) => {
      const now = ctx.currentTime;
      const flow = Math.min(1, mood.pouring * 5);
      ease(crowdGain.gain, 0.09 + flow * 0.16 + mood.cheer * 0.4, mood.cheer > 0.5 ? 0.15 : 1.2);
      ease(breeze.gain, 0.055 + 0.03 * Math.sin(time * 0.2), 0.6);
      ease(rushGain.gain, 0.004 + flow * 0.03, 0.8);
      ease(pad.tone.frequency, 380 + flow * 900, 1);
      pad.update();

      if (now > nextCall) {
        nextCall = now + (0.05 + Math.random() * 0.24) * (1.5 - flow);
        chitter(0.012 + Math.random() ** 3 * 0.05);
      }
      // A bell now and then while they pour.
      if (now - last > nextBell && flow > 0.25) {
        last = now;
        nextBell = 3 + Math.random() * 5;
        bell(BELLS[Math.floor(Math.random() * BELLS.length)], 0.05, room);
      }
    };
  });

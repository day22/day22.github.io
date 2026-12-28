import { createSoundscape } from '../../scenes/shared/soundscape';

// Under the bridge: a wide slow river, wind in the cables, wings echoing off the
// concrete, and organ-like chords for a park named after a cathedral.

const CHORDS = [
  [36, 55, 60, 64, 67],
  [41, 53, 60, 65, 69],
  [33, 52, 57, 60, 64],
  [43, 55, 59, 62, 67],
];
const BELLS = [72, 76, 79, 84, 88];

export const createSound = () =>
  createSoundscape(0.8, ({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords, bell }) => {
    loop(soft, filter('lowpass', 240, 0.4, gain(0.26, master)), 0.7);
    const lapGain = gain(0.03, master);
    loop(soft, filter('bandpass', 700, 0.8, lapGain), 0.9);

    // The cables hum when the wind gets up.
    const windGain = gain(0.05, master);
    const windTone = filter('bandpass', 380, 3.2, windGain);
    loop(soft, windTone, 1.2);

    const wingsPan = pan(room);
    const wingsGain = gain(0, wingsPan.node);
    const flutter = gain(0.6, wingsGain);
    [[8.7, 0.3], [12.4, 0.2]].forEach(([rate, depth]) => {
      const wobble = ctx.createOscillator();
      wobble.frequency.value = rate;
      wobble.connect(gain(depth, flutter.gain));
      wobble.start();
    });
    loop(bright, filter('bandpass', 1500, 0.7, flutter), 0.8);

    const pad = chords(CHORDS, 14, 0.17);
    const bellPan = pan(room);
    let nextBell = 6;

    return ({ time, mood }) => {
      ease(lapGain.gain, 0.03 + 0.025 * Math.sin(time * 0.9) * Math.sin(time * 0.37), 0.4);
      ease(windGain.gain, 0.05 + 0.035 * Math.sin(time * 0.21), 0.5);
      ease(windTone.frequency, 390 + 120 * Math.sin(time * 0.16 + 1), 0.5);
      ease(wingsGain.gain, 0.01 + mood.stir * 0.07, 0.25);
      wingsPan.set(Math.max(-0.8, Math.min(0.8, mood.x)));
      ease(pad.tone.frequency, 480 + mood.stir * 700, 0.8);
      pad.update();
      if (time > nextBell) {
        nextBell = time + 7 + Math.random() * 9;
        bellPan.set(Math.random() - 0.5);
        bell(BELLS[Math.floor(Math.random() * BELLS.length)], 0.05, bellPan.node);
      }
    };
  });

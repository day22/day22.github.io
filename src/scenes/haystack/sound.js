import { createSoundscape } from '../shared/soundscape';
import { swashAt } from './swash';

// The beach. Waves follow the swash on screen, wings follow the flock, and a
// slow chord underneath opens up as the flock spreads.

// Open chords in D.
const CHORDS = [
  [38, 57, 61, 64, 66],
  [35, 54, 57, 62, 64],
  [43, 55, 59, 62, 69],
  [40, 55, 59, 62, 66],
];
const BELLS = [74, 76, 78, 81, 83, 86];

export const createSound = () =>
  createSoundscape(0.8, ({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords, bell }) => {
    // Ocean: a constant low roar, a body that swells, and hissing foam.
    loop(soft, filter('lowpass', 190, 0.4, gain(0.34, master)), 0.7);
    const waveGain = gain(0, master);
    const waveTone = filter('lowpass', 500, 0.3, waveGain);
    loop(soft, waveTone);
    const foamGain = gain(0, master);
    loop(bright, filter('highpass', 2400, 0.3, filter('lowpass', 7500, 0.3, foamGain)));

    const windGain = gain(0.05, master);
    const windTone = filter('bandpass', 420, 1.6, windGain);
    loop(soft, windTone, 1.2);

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
    loop(bright, wingsTone, 0.8);

    const pad = chords(CHORDS, 15, 0.15);

    // A quiet bell when the whole flock turns.
    const bellPan = pan(room);
    let heading = null;
    let lastBell = 0;

    return ({ time, mood, half }) => {
      const side = Math.max(-0.8, Math.min(0.8, mood.x / half));
      const swash = swashAt(time);
      ease(waveGain.gain, 0.06 + swash * 0.42, 0.25);
      ease(waveTone.frequency, 320 + swash * 900, 0.3);
      ease(foamGain.gain, 0.003 + swash * swash * 0.045, 0.35);
      ease(windGain.gain, 0.06 + 0.04 * Math.sin(time * 0.23), 0.5);
      ease(windTone.frequency, 430 + 160 * Math.sin(time * 0.17 + 1), 0.5);

      const stir = Math.max(0, Math.min(1, mood.stir * 2.2));
      ease(wingsGain.gain, 0.012 + stir * 0.075, 0.25);
      ease(wingsTone.frequency, 1050 + stir * 900, 0.3);
      wingsPan.set(side);
      ease(pad.tone.frequency, 330 + Math.min(1, mood.spread * 2) * 900, 0.8);
      pad.update();

      if (heading === null) heading = mood.heading;
      const turn = Math.abs(Math.atan2(Math.sin(mood.heading - heading), Math.cos(mood.heading - heading)));
      if (turn > 1.1 && ctx.currentTime - lastBell > 1.8) {
        heading = mood.heading;
        lastBell = ctx.currentTime;
        bellPan.set(side);
        bell(BELLS[Math.floor(Math.random() * BELLS.length)], 0.05 + stir * 0.05, bellPan.node);
      }
    };
  });

import { createCaw } from '../shared/caw';
import { createSoundscape } from '../shared/soundscape';

// A quiet park: wind in dry leaves and a songbird or two. The walker tiptoes to
// a plucked bass line, which runs when they do, under a great deal of cawing.

const CHORDS = [
  [43, 59, 62, 67],
  [48, 60, 64, 67],
  [45, 60, 64, 69],
  [50, 57, 62, 66],
];
const STROLL = [43, 50, 47, 50, 48, 55, 52, 55, 45, 52, 48, 52, 50, 57, 54, 50];
const CHASE = [55, 56, 57, 58, 59, 58, 57, 56];

const hz = (note) => 440 * 2 ** ((note - 69) / 12);

export const createSound = () =>
  createSoundscape(1.35, ({ ctx, master, room, soft, bright, gain, filter, pan, loop, ease, chords }) => {
    const wind = gain(0.05, master);
    const leaves = filter('bandpass', 2400, 0.5, wind);
    loop(bright, leaves, 0.4);
    loop(soft, filter('lowpass', 300, 0.4, gain(0.12, master)), 0.5);

    const close = gain(1.5, master);
    close.connect(gain(0.25, room));
    const caw = createCaw({ ctx, bright, gain, filter });
    const call = (side, loud) => {
      const place = pan(close);
      place.set(side, 0.001);
      const pitch = 410 + Math.random() * 170;
      const length = 0.16 + Math.random() * 0.12;
      const times = 1 + Math.floor(Math.random() * 3);
      let at = ctx.currentTime + 0.02;
      for (let i = 0; i < times; i += 1) {
        caw(at, pitch, length, loud, place.node);
        at += length + 0.08 + Math.random() * 0.08;
      }
    };

    // One note with a quick envelope, sliding from one pitch to another.
    const note = (type, from, to, seconds, loudness, out) => {
      const at = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.8);
      const env = gain(0, out);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(loudness, at + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
      osc.connect(env);
      osc.start(at);
      osc.stop(at + seconds + 0.02);
      osc.onended = () => env.disconnect();
    };
    const pluck = filter('lowpass', 1100, 1, gain(0.9, master));
    pluck.connect(gain(0.2, room));
    const songbird = gain(0.05, room);

    const pad = chords(CHORDS, 13, 0.07);
    let nextCall = 0;
    let nextSong = ctx.currentTime + 2;
    let steps = null;
    let bonks = 0;

    return ({ time, mood, half }) => {
      const now = ctx.currentTime;
      const side = Math.max(-0.8, Math.min(0.8, mood.x / half));
      ease(wind.gain, 0.035 + 0.02 * Math.sin(time * 0.31) + mood.burst * 0.05, 0.6);
      pad.update();
      if (steps === null) {
        steps = mood.steps;
        bonks = mood.bonks;
      }
      if (mood.steps !== steps) {
        steps = mood.steps;
        const running = mood.run > 0.5;
        const pitch = hz(running ? CHASE[steps % CHASE.length] : STROLL[steps % STROLL.length]);
        note('triangle', pitch, pitch * 0.995, running ? 0.16 : 0.34, running ? 0.24 : 0.28, pluck);
      }
      if (mood.bonks !== bonks) {
        bonks = mood.bonks;
        // Rubber mask, meet beak.
        note('sine', 210, 720, 0.24, 0.17, master);
        call(side, 0.17);
      }
      if (now > nextCall) {
        const busy = 0.22 + mood.burst * 2 + mood.run * 0.9;
        nextCall = now + (0.3 + Math.random() * 1.1) / busy;
        call(Math.max(-0.9, Math.min(0.9, side + Math.random() * 1.2 - 0.6)), 0.05 + Math.random() * 0.08 + mood.burst * 0.06);
      }
      if (now > nextSong) {
        nextSong = now + 3 + Math.random() * 6;
        if (mood.run < 0.2) {
          for (let i = 0; i < 5; i += 1) {
            setTimeout(() => ctx.state === 'running' && note('sine', 2600 + Math.random() * 900, 3000 + Math.random() * 900, 0.13, 0.5, songbird), i * 150);
          }
        }
      }
    };
  });

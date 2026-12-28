// A crow's caw: a rough buzz shaped by a throat, falling in pitch as it ends.
export function createCaw({ ctx, bright, gain, filter }) {
  return (at, pitch, length, loudness, to) => {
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
}

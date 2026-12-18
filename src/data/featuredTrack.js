import artwork from '../public/imgs/album-art.jpg';

// The track the About section's player plays, served from public/audio.
// waveform: 64 loudness values (0 to 1) drawn as the seek bar's bars.
export const featuredTrack = {
  src: '/audio/tech-house-7-9-26.mp3',
  title: '123',
  artwork,
  waveform: [
    0.433, 0.493, 0.49, 0.453, 0.493, 0.461, 0.469, 0.436, 0.473, 0.479, 0.493, 0.558, 0.415, 1.0, 0.974, 0.941,
    0.926, 0.918, 0.977, 0.982, 0.965, 0.973, 0.913, 0.906, 0.91, 0.635, 0.429, 0.437, 0.446, 0.408, 0.453, 0.454,
    0.419, 0.471, 0.498, 0.486, 0.546, 0.645, 0.387, 0.15, 0.172, 0.346, 0.46, 0.495, 0.542, 0.924, 0.881, 0.753,
    0.758, 0.798, 0.736, 0.914, 0.874, 0.748, 0.802, 0.722, 0.76, 0.833, 0.906, 0.818, 0.793, 0.76, 0.792, 0.755,
  ],
};

export default featuredTrack;

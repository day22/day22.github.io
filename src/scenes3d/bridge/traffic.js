// Who is where on the bridge. No drawing here. Four lanes, driving on the right:
// the two on the +x side head away from us, toward Forest Park. `z` is the front
// bumper, `long` the length, both in scene units.

export const NEAR = 4.4;
export const FAR = -11.2;
const LANES = [
  { x: 0.111, away: true, speed: 0.27 },
  { x: -0.111, away: false, speed: 0.26 },
  { x: 0.037, away: true, speed: 0.32 },
  { x: -0.037, away: false, speed: 0.31 },
];
const DEAL = [0, 4, 5, 6]; // so that neighbors differ, and even a few cars cover every kind

export function createTraffic(lengths, count) {
  const span = NEAR - FAR;
  const cars = [];
  for (let i = 0; i < count; i += 1) {
    const n = i % LANES.length;
    const inLane = Math.ceil((count - n) / LANES.length);
    const slot = Math.floor(i / LANES.length);
    const lane = LANES[n];
    const kind = (slot * 3 + DEAL[n]) % lengths.length;
    cars.push({ ...lane, kind, long: lengths[kind], at: ((slot + n * 0.37) / inLane) * span, sway: i * 1.7, z: 0 });
  }
  let time = 0;
  const step = (dt) => {
    time += dt;
    cars.forEach((car) => {
      // Everyone holds a lane's pace, give or take a little.
      const run = (car.at + time * car.speed + Math.sin(time * 0.17 + car.sway) * 0.16) % span;
      car.z = car.away ? NEAR - run : FAR + run;
    });
  };
  step(0);
  return { cars, step };
}

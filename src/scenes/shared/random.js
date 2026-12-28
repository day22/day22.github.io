// Small repeatable random numbers, so a painted scene is the same every visit.
export const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

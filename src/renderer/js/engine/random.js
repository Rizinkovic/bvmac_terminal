// Small seeded random generator so that history is identical at every launch.
export function createRandom(seedText) {
  let state = 2166136261;
  for (const char of String(seedText)) state = Math.imul(state ^ char.charCodeAt(0), 16777619);

  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    between: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (probability) => next() < probability,
    // Bell-shaped number centred on 0 with a standard deviation of 1.
    normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    weighted(list, weightOf) {
      let ticket = next() * list.reduce((sum, item) => sum + weightOf(item), 0);
      return list.find((item) => (ticket -= weightOf(item)) <= 0) ?? list[list.length - 1];
    },
  };
}

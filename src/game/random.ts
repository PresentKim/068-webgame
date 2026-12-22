export function randomInt(min: number, max: number, random = Math.random) {
  return min + Math.floor(random() * (max - min + 1));
}
// Fisher-Yates, in place.
export function shuffle<T>(items: T[], random = Math.random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// A small seeded random number generator. The same seed always gives the same numbers, so the
// generated art (torn edges, contour lines, the spine shelf) looks identical on every visit.
// The formula is the Pagewise prototype's; keep it unchanged so the art matches the design.
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}
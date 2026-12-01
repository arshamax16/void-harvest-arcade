// VOID HARVEST — screenshot staging: URL parameters that put the real game
// into a real state for its own screenshots, through the same state machine
// the player uses. ?shot=title | play | over, with &wave= &score= &lives=
// &combo= to stage the moment. No fake overlays, no composited frames:
// the game renders the state and the browser photographs it.
export function readStaging() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const num = (key, fallback) => {
    const v = Number(params.get(key));
    return Number.isFinite(v) ? v : fallback;
  };
  return {
    shot,
    wave: Math.max(1, Math.floor(num('wave', 1))),
    score: Math.max(0, Math.floor(num('score', 0))),
    lives: Math.max(1, Math.min(3, Math.floor(num('lives', 3)))),
    combo: Math.max(0, Math.floor(num('combo', 0))),
    shields: Math.max(0, Math.min(3, Math.floor(num('shields', 0)))),
    shards: Math.max(0, Math.floor(num('shards', 0))),
    overdrive: params.get('overdrive') === '1',
    magnet: params.get('magnet') === '1',
  };
}

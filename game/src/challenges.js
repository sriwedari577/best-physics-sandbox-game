// Challenge scoring: six named goals, each measured from the live world every
// tick and turned into 0-100% plus 1-3 stars. A challenge is "tagged" with the
// bodies it measures when the scene is built; free-play builds are measured
// too where the world itself carries the answer (flag, goal zone, sky target).

import { CHALLENGES, WORLD } from './config.js';

export function createChallenges(yard) {
  const state = {};
  for (const c of CHALLENGES) state[c.id] = { progress: 0, stars: 0, done: false };
  let tower = null, castle = null, car = null, carStartX = 0, moonBest = 0;

  function starsFor(progress) {
    if (progress >= 90) return 3;
    if (progress >= 55) return 2;
    if (progress >= 25) return 1;
    return 0;
  }

  return {
    state,
    tagTower(bodies) { tower = bodies; },
    tagCastle(bodies) { castle = bodies; },
    tagCar(body) { car = body; carStartX = 0; },
    noteMoonHeight(y) { moonBest = Math.max(moonBest, WORLD.groundY - y); },

    update(phys, env) {
      // 1 Topple: tower crates displaced or tower links broken.
      if (tower) {
        let displaced = 0, broken = 0, links = 0;
        for (const b of tower) {
          if (phys.bodyMaxDisplacement(b) > 70) displaced += 1;
          broken += b.links.filter((l) => l.broken).length;
          links += b.links.length;
        }
        const frac = Math.max(displaced / tower.length, links ? broken / links : 0);
        state.topple.progress = Math.round(Math.min(100, frac * 130));
      }
      // 2 Ramp run: the tagged car must actually travel right from where it
      // started, past the finish flag — a parked car scores nothing.
      if (car) {
        const c = phys.bodyCentre(car);
        if (carStartX === 0) carStartX = c.x;
        const frac = (c.x - carStartX - 40) / (yard.finishX - carStartX - 40);
        state.ramp.progress = Math.round(Math.max(0, Math.min(100, frac * 100)));
      }
      // 3 Smash: castle links broken.
      if (castle) {
        let broken = 0, links = 0;
        for (const b of castle) { broken += b.links.filter((l) => l.broken).length; links += b.links.length; }
        state.smash.progress = Math.round(Math.min(100, (links ? broken / links : 0) * 150));
      }
      // 4 Bridge: a ball or wheel crossing the gap ON the bridge band
      // (just above the posts), not flying over it in moon gravity, and
      // not merely falling through the band right of the gap: it must
      // first be seen in the band left of the far post, then cross it.
      if (!env.moon) for (const b of phys.bodies) {
        if (b.kind !== 'ball' && b.kind !== 'wheel') continue;
        const c = phys.bodyCentre(b);
        const inBand = c.y > yard.gap.topY - 60 && c.y < yard.gap.topY + 30;
        if (inBand && c.x < yard.gap.x2 - 20) b._crossedBridgeLeft = true;
        if (inBand && c.x > yard.gap.x2 && b._crossedBridgeLeft) {
          state.bridge.progress = 100;
        } else if (inBand && c.x > yard.gap.x1 && c.x < yard.gap.x2) {
          state.bridge.progress = Math.max(state.bridge.progress, 55);
        }
      }
      // 5 Moon launch: only counts while moon gravity is on.
      if (env.moon) {
        const frac = moonBest / 420;
        state.moon.progress = Math.round(Math.max(state.moon.progress, Math.min(100, frac * 100)));
        for (const b of phys.bodies) {
          const c = phys.bodyCentre(b);
          if (Math.hypot(c.x - yard.skyTarget.x, c.y - yard.skyTarget.y) < yard.skyTarget.r + 20) {
            state.moon.progress = 100;
          }
        }
      }
      // 6 Wind sail: while the wind blows, a light part reaches the goal zone.
      if (env.wind > 0) {
        for (const b of phys.bodies) {
          if (b.kind !== 'crate' && b.kind !== 'ball' && b.kind !== 'wheel') continue;
          const c = phys.bodyCentre(b);
          if (c.x > yard.windGoal.x1 && c.x < yard.windGoal.x2 && c.y > yard.windGoal.y1) {
            state.wind.progress = 100;
          } else if (c.x > 620) {
            state.wind.progress = Math.max(state.wind.progress, Math.round((c.x - 300) / 6.6));
          }
        }
      }
      for (const c of CHALLENGES) {
        const s = state[c.id];
        s.progress = Math.max(0, Math.min(100, s.progress));
        s.stars = starsFor(s.progress);
        if (s.progress >= 100) s.done = true;
      }
    },

    totalStars() {
      return CHALLENGES.reduce((sum, c) => sum + state[c.id].stars, 0);
    },
    completedCount() {
      return CHALLENGES.reduce((sum, c) => sum + (state[c.id].done ? 1 : 0), 0);
    },
    activeId() {
      // The challenge with the most progress leads the top bar, so the
      // headline always shows the entry's best proof, not a 0% goal.
      let best = CHALLENGES[0];
      for (const c of CHALLENGES) {
        if (state[c.id].progress > state[best.id].progress) best = c;
      }
      return best.id;
    },
  };
}

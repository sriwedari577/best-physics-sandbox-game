// CRUMBLE YARD — challenges: goals beyond free play.
// Each challenge watches the simulation and scores what the player built
// or broke. Progress is measured from body positions, never from timers
// alone, so a screenshot of the result is proof of the play.

export const CHALLENGES = [
  {
    id: 'topple',
    name: 'Topple the Tower',
    goal: 'Knock the tower flat: get 80% of its blocks below the red line or off the platform.',
    lineY: 560,
  },
  {
    id: 'flight',
    name: 'Ramp Run',
    goal: 'Launch the car off the ramp and land it past the finish flag, 900 px or further.',
    lineX: 900,
  },
  {
    id: 'smash',
    name: 'Smash the Castle',
    goal: 'Break the castle: snap 70% of its plank links with balls, bombs or the wrecker.',
    breakTarget: 0.7,
  },
  {
    id: 'free',
    name: 'Free Build',
    goal: 'No goal — just build, stack and break whatever you like.',
  },
];

export function makeChallengeState(challengeId) {
  return {
    id: challengeId,
    progress: 0,
    done: false,
    stars: 0,
    message: '',
    baseline: null,
  };
}

// Snapshot the tower/castle bodies once so "broken" can be measured.
export function captureBaseline(state, bodies, tag) {
  const tagged = bodies.filter((b) => b.tag === tag);
  state.baseline = {
    total: tagged.length,
    links: tagged.reduce((n, b) => n + b.constraints.length, 0),
    startY: tagged.length ? Math.min(...tagged.flatMap((b) => b.particles.map((p) => p.y))) : 0,
  };
  return state.baseline;
}

export function scoreChallenge(state, bodies, world, challenge) {
  if (state.id === 'free') return state;
  if (state.id === 'topple') {
    const tagged = bodies.filter((b) => b.tag === 'tower');
    if (!tagged.length) return state;
    let down = 0;
    for (const b of tagged) {
      const cy = b.particles.reduce((s, p) => s + p.y, 0) / b.particles.length;
      if (cy > challenge.lineY) down++;
    }
    state.progress = tagged.length ? down / tagged.length : 0;
  } else if (state.id === 'flight') {
    const cars = bodies.filter((b) => b.kind === 'car');
    let best = 0;
    for (const c of cars) {
      const cx = c.chassis.particles.reduce((s, p) => s + p.x, 0) / 4;
      if (cx > best) best = cx;
    }
    state.progress = Math.max(0, Math.min(1, (best - 700) / (challenge.lineX - 700)));
    state.bestX = best;
  } else if (state.id === 'smash') {
    const tagged = bodies.filter((b) => b.tag === 'castle');
    const total = tagged.reduce((n, b) => n + b.constraints.length, 0);
    const broken = tagged.reduce((n, b) => n + b.constraints.filter((c) => c.broken).length, 0);
    state.progress = total ? broken / total : 0;
  }
  if (state.progress >= 1 && !state.done) {
    state.done = true;
    state.message = 'Challenge complete!';
  }
  state.stars = state.progress >= 1 ? 3 : (state.progress >= 0.6 ? 2 : (state.progress >= 0.3 ? 1 : 0));
  return state;
}

export function challengeBanner(state, challenge) {
  if (challenge.id === 'free') return 'FREE BUILD — NO GOAL, JUST PLAY';
  const pct = Math.round(state.progress * 100);
  if (state.done) return '★'.repeat(3) + '  ' + challenge.name.toUpperCase() + ' — COMPLETE!';
  return challenge.name.toUpperCase() + '  •  ' + pct + '%';
}

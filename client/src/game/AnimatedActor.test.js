import { expect, it, vi } from 'vitest';
import { AnimatedActor } from './AnimatedActor.js';

it('advances the walk cycle by traveled distance with combat effects reduced', () => {
  const actor = Object.assign(Object.create(AnimatedActor.prototype), {
    x: 0,
    y: 0,
    distance: 0,
    scene: { reducedEffects: true },
    motionData: { stride: 24, clips: { walk: [8, 12] } },
    showPose: vi.fn()
  });

  actor.moveAlong(0, 6);
  actor.moveAlong(0, 18);
  actor.moveAlong(0, 24);

  expect(actor.showPose.mock.calls).toEqual([['walk', 3], ['walk', 9], ['walk', 0]]);
});

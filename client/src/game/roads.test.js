import { describe, expect, it } from 'vitest';
import { HIT_DAMAGE, LIFE_HEALTH, nextHealth, roads } from './roads.js';

describe('road combat', () => {
  it.each([['bow', 3], ['slash', 2], ['boss', 1]])('%s needs %d strikes per life', (attack, strikes) => {
    let state = { health: LIFE_HEALTH, lives: 2 };
    for (let hit = 1; hit < strikes; hit++) {
      state = nextHealth(state.health, state.lives, HIT_DAMAGE[attack]);
      expect(state.lives).toBe(2);
      expect(state.health).toBeGreaterThan(0);
    }
    expect(nextHealth(state.health, state.lives, HIT_DAMAGE[attack])).toEqual({ health: LIFE_HEALTH, lives: 1 });
  });

  it('ends a run on the last life and carries mixed damage on the current life', () => {
    const afterArrow = nextHealth(LIFE_HEALTH, 1, HIT_DAMAGE.bow);
    const afterSword = nextHealth(afterArrow.health, afterArrow.lives, HIT_DAMAGE.slash);
    expect(afterSword).toEqual({ health: 1, lives: 1 });
    expect(nextHealth(afterSword.health, afterSword.lives, HIT_DAMAGE.bow)).toEqual({ health: 0, lives: 0 });
  });

  it('increases the wave size on every road', () => {
    expect(roads).toHaveLength(6);
    expect(roads.slice(1).every((road, index) => road.kills > roads[index].kills)).toBe(true);
  });
});

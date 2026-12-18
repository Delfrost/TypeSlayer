import { expect, it } from 'vitest';
import { Enemy } from './Enemy.js';

it('keeps the word hidden until there is space above the entering enemy', () => {
  const enemy = Object.assign(Object.create(Enemy.prototype), { y: -50, wordText: { height: 26 } });
  expect(enemy.canShowWordLabel).toBe(false);

  enemy.y = 0;
  expect(enemy.canShowWordLabel).toBe(false);

  enemy.y = 60;
  expect(enemy.canShowWordLabel).toBe(false);

  enemy.y = 61;
  expect(enemy.canShowWordLabel).toBe(true);
  expect(enemy.wordLabelY - enemy.wordText.height / 2).toBe(4);
});

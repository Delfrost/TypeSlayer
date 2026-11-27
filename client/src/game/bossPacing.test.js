import { expect, it } from 'vitest';
import { bossApproachMs } from './bossPacing.js';

it('raises the required pace on the final two roads', () => {
  const sentence = 'The storm of shadows shall shatter by my forbidden will';
  expect(bossApproachMs(3, sentence)).toBe(sentence.length * 300 + 1500);
  expect(bossApproachMs(4, sentence)).toBe(Math.ceil(sentence.length * 12000 / 46) + 1500);
  expect(bossApproachMs(5, sentence)).toBe(Math.ceil(sentence.length * 12000 / 52) + 1500);
  expect(bossApproachMs(1, 'Cast magic')).toBe(16000);
});

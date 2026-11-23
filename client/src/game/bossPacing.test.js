import { expect, it } from 'vitest';
import { bossApproachMs } from './bossPacing.js';

it('gives late boss sentences time to read and type at 40 WPM', () => {
  const sentence = 'The storm of shadows shall shatter by my forbidden will';
  expect(bossApproachMs(5, sentence)).toBe(sentence.length * 300 + 1500);
  expect(bossApproachMs(1, 'Cast magic')).toBe(16000);
});

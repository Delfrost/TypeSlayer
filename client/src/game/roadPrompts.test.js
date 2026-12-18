import { expect, it } from 'vitest';
import { createRoadPrompts } from './roadPrompts.js';
import { roadAt } from './roads.js';

function promptStorage() {
  const values = new Map();
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
}

it.each([1, 2, 3, 4, 5, 6])('draws enough distinct prompts to finish road %i', level => {
  const deck = createRoadPrompts(level, () => 0, promptStorage());
  const prompts = Array.from({ length: roadAt(level).kills }, () => deck.minion([]));
  expect(new Set(prompts).size).toBe(prompts.length);
  for (const prompt of prompts) {
    if (level <= 4) expect(prompt).toMatch(/^[a-z]+$/);
    else {
      expect(prompt).toMatch(/^[a-z]+(?: [a-z]+){1,2}$/);
      expect(prompt.length).toBeLessThanOrEqual(20);
    }
  }
});

it('skips active targets that could auto-submit a different word', () => {
  const deck = createRoadPrompts(4, () => 0, promptStorage());
  expect(deck.minion(['ancestorhood', 'brazi'])).toBe('cinders');
});

it.each([1, 2, 3, 4, 5, 6])('changes minion and boss draws on an immediate replay of road %i', level => {
  const storage = promptStorage();
  const first = createRoadPrompts(level, () => 0, storage);
  const minions = Array.from({ length: 5 }, () => first.minion([]));
  const boss = first.boss();
  const replay = createRoadPrompts(level, () => 0, storage);
  expect(minions).not.toContain(replay.minion([]));
  expect(replay.boss()).not.toBe(boss);
});

it('varies the Foundry boss by phase while preserving the story', () => {
  const storage = promptStorage();
  const first = createRoadPrompts(6, () => 0, storage);
  const lines = [0, 1, 2].map(phase => first.boss(phase));
  const replay = createRoadPrompts(6, () => 0, storage);
  expect(new Set(lines).size).toBe(3);
  expect(lines[1]).toContain('Elin');
  expect(lines[2]).toContain('Elin');
  [0, 1, 2].forEach(phase => expect(replay.boss(phase)).not.toBe(lines[phase]));
});

it.each([[1, 10, 25], [2, 24, 50], [3, 24, 55], [4, 45, 78], [5, 50, 84]])(
  'keeps road %i boss prompts within their intended length and typing format',
  (level, min, max) => {
    const deck = createRoadPrompts(level, () => 0, promptStorage());
    const prompts = Array.from({ length: 18 }, () => deck.boss());
    for (const prompt of prompts) {
      expect(prompt.length).toBeGreaterThanOrEqual(min);
      expect(prompt.length).toBeLessThanOrEqual(max);
      expect(prompt).toMatch(/^[A-Z][a-z]+(?: [a-z]+)+$/);
    }
  }
);

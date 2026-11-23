import { describe, expect, it } from 'vitest';
import { TypingSpeed } from './TypingSpeed.js';

describe('typing speed', () => {
  it('holds its pace through idle gaps and measures again once typing resumes', () => {
    const speed = new TypingSpeed();
    speed.record(1, 0);
    expect(speed.wpm).toBe(0);
    for (let i = 1; i <= 5; i++) speed.record(1, i * 200);
    expect(speed.wpm).toBe(60);

    speed.record(1, 6000);
    expect(speed.wpm).toBe(60);
    speed.record(1, 6200);
    expect(speed.wpm).toBe(60);
    speed.record(1, 6600);
    expect(speed.wpm).toBe(53);
  });

  it('excludes breaks between prompts, including short ones', () => {
    const speed = new TypingSpeed();
    speed.record(1, 0);
    speed.record(1, 1000);
    expect(speed.wpm).toBe(12);

    speed.endBurst();
    speed.record(1, 1900);
    expect(speed.wpm).toBe(12);
    speed.record(1, 2400);
    expect(speed.wpm).toBe(16);
  });

  it('counts the time spent on mistakes without awarding characters', () => {
    const speed = new TypingSpeed();
    speed.record(1, 0);
    speed.record(1, 1000);
    speed.record(0, 1500);
    expect(speed.wpm).toBe(8);
  });
});

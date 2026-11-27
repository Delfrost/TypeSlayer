const BASE_APPROACH_MS = [16000, 13000, 15000, 9000, 8000];
const READING_BUFFER_MS = 1500;
const BOSS_TARGET_WPM = [40, 40, 40, 46, 52];
export const BOSS_HITS = [2, 3, 2, 5, 6];

export function bossApproachMs(level, sentence) {
  const typingMs = Math.ceil(sentence.length * 60000 / (BOSS_TARGET_WPM[level - 1] * 5));
  return Math.max(BASE_APPROACH_MS[level - 1], typingMs + READING_BUFFER_MS);
}

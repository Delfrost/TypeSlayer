const IDLE_GAP_MS = 2000;
const MIN_SAMPLE_MS = 1000;
const MS_PER_MINUTE = 60000;
const CHARACTERS_PER_WORD = 5;
export const ACTIVE_WPM_VERSION = 2;
export const MAX_CAMPAIGN_WPM = 400;

export class TypingSpeed {
  lastInputAt = null;
  activeMs = 0;
  correctCharacters = 0;

  record(correctCharacters, now = performance.now()) {
    if (this.lastInputAt !== null) {
      const gap = now - this.lastInputAt;
      if (gap > 0 && gap <= IDLE_GAP_MS) {
        this.activeMs += gap;
        this.correctCharacters += correctCharacters;
      }
    }
    this.lastInputAt = now;
  }

  endBurst() {
    this.lastInputAt = null;
  }

  get wpm() {
    const measuredMs = Math.max(this.activeMs, MIN_SAMPLE_MS);
    return Math.min(MAX_CAMPAIGN_WPM, Math.round((this.correctCharacters * MS_PER_MINUTE) / (measuredMs * CHARACTERS_PER_WORD)));
  }
}

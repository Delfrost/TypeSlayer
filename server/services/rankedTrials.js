const { randomInt } = require('node:crypto');

const roadPrompts = [
  ['Guard the road until the morning light.', 'Hold the bridge and keep your lantern lit.', 'Watch the gate while the shadows gather.'],
  ['The old stones echo with footsteps from the forest.', 'The silver leaves whisper before the road grows quiet.', 'Beyond the broken bridge the watchman raises his torch.'],
  ['The keeper of the eastern gate will answer to the crown.', 'The ancient gate will open when the bells of Delfrost ring.', 'The captain waits beside the gate beneath a banner of ash.'],
  ['The lord of ash has sworn to shatter the shield of Delfrost.', 'Across the courtyard the crimson shadows gather for the crown.', 'Beyond the courtyard waits the keeper of the forgotten flame.'],
  ['From the last road I summon the crimson fire of the broken crown.', 'The forgotten throne shall fall before the force of your words.', 'Beneath the shattered sky the last lord calls upon the ancient flame.']
];

const DURATION_MS = 100000;
const TRIAL_METRIC_VERSION = 3;
const VERIFICATION = 'server-trial';

function makePrompts() {
  return roadPrompts.map(lines => lines[randomInt(lines.length)]);
}

function countMistakes(expected, text) {
  const left = expected.toLowerCase();
  const right = text.toLowerCase();
  let errors = 0;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i] !== right[i]) errors++;
  }
  return errors;
}

function calculateResult(trial) {
  const prompts = trial.prompts.slice(0, trial.step);
  if (!prompts.length) return null;
  const chars = prompts.reduce((total, prompt) => total + prompt.length, 0);
  const elapsedMs = Math.max(1, trial.finishedAt - trial.startedAt);
  return {
    submissionId: 'trial-' + trial.trialId,
    user: trial.user,
    score: Math.max(0, chars * 3 + prompts.length * 100 - 2 * trial.mistakes),
    levelReached: prompts.length,
    wpm: Math.round(chars * 12000 / elapsedMs),
    wpmVersion: TRIAL_METRIC_VERSION,
    accuracy: Math.round(chars * 100 / (chars + trial.mistakes)),
    wordsTyped: prompts.reduce((total, prompt) => total + prompt.split(' ').length, 0),
    durationSeconds: Math.round(elapsedMs / 1000),
    gameMode: 'ranked_trial',
    verification: VERIFICATION
  };
}

module.exports = { DURATION_MS, VERIFICATION, TRIAL_METRIC_VERSION, makePrompts, countMistakes, calculateResult };

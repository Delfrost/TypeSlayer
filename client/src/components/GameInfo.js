import { createElement as h } from 'react';

export const gameDescription = 'TypeSlayer is a free browser typing game set on the six roads of Delfrost. Type enemy words, collect relics, and defeat unique bosses with sentences, elemental weapons, and combos.';

const answers = [
  ['How do you play TypeSlayer?', 'Read the full word above an approaching enemy and type it into the typing field to attack automatically. You do not need to press Enter. Clear the wave, then type the boss sentence, including its spaces and punctuation. Letter case does not matter.'],
  ['Is TypeSlayer free, and do I need an account?', 'You can play the story and practice bosses for free as a guest. Sign in to save completed runs to your account. Ranked trials require a signed-in account with a verified email.'],
  ['Can I practice typing without a timer?', 'Choose Practice a boss on the home screen for an untimed sentence challenge. The boss waits while you type. A quick tutorial also explains the controls.'],
  ['What is included in the story?', 'Six chapters take you through the Forest Road, Drowned Crossing, Iron Gate, Ashen Court, Bell Tower, and Frostbound Foundry. Each chapter has its own boss. Choose a chapter to play its encounter directly.'],
  ['What do combos and relics do?', 'Defeating enemies builds a streak. At 3, 6, and 9 defeats, your attacks use the current road’s special weapons. Type a relic’s word to collect its reward, such as a shield or restored health.'],
  ['What do I need to play?', 'TypeSlayer runs in a web browser without an installation. A physical keyboard is recommended for typing words and sentences. Audio and effects controls are available from the main navigation.']
];

export default function GameInfo() {
  return h('section', { className: 'game-info', 'aria-labelledby': 'game-info-title' },
    h('h2', { id: 'game-info-title' }, 'A free typing adventure in your browser'),
    h('p', null, gameDescription),
    ...answers.map(([question, answer]) => h('article', { key: question }, h('h3', null, question), h('p', null, answer)))
  );
}

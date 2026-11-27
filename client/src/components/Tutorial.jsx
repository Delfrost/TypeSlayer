import { useState } from 'react';
import { combatAudio } from '../game/CombatAudio';

const lessons = [
  { title: 'Strike an enemy', prompt: 'thorn', instruction: 'Type the enemy’s word to attack. The last letter lands the hit.' },
  { title: 'Help an ally', prompt: 'shield', instruction: 'Type the ally’s word to earn a benefit. This ally gives you a shield.' },
  { title: 'Face a boss', prompt: 'Guard the road', instruction: 'Type every letter and space you see. Use Backspace to correct a letter.' }
];

export default function Tutorial({ onFinish }) {
  const [step, setStep] = useState(0);
  const [value, setValue] = useState('');
  const lesson = lessons[step];

  if (!lesson) {
    return <section className="training" aria-labelledby="training-title">
      <h2 id="training-title">Tutorial complete</h2>
      <p>You can now take on a road or try a boss at your own pace.</p>
      <button className="primary" onClick={onFinish} autoFocus>Continue</button>
    </section>;
  }

  const matches = lesson.prompt.toLowerCase().startsWith(value.toLowerCase());
  return <section className="training" aria-labelledby="training-title">
    <p className="eyebrow">Tutorial {step + 1} of {lessons.length}</p>
    <h2 id="training-title">{lesson.title}</h2>
    <p id="lesson-instruction">{lesson.instruction}</p>
    <p className="training-prompt"><span className={matches ? 'matched-chars' : ''}>{lesson.prompt.slice(0, matches ? value.length : 0)}</span>{lesson.prompt.slice(matches ? value.length : 0)}</p>
    <label htmlFor="lesson-input">Type the text above</label>
    <input id="lesson-input" className="console-typing-input" data-initial-focus aria-describedby="lesson-instruction lesson-feedback" autoFocus autoComplete="off" spellCheck={false}
      value={value} onChange={event => {
        const next = event.target.value;
        if (next.toLowerCase() === lesson.prompt.toLowerCase()) {
          combatAudio.cue(step === 1 ? 'ally' : 'hit', true);
          setStep(step + 1);
          setValue('');
        } else {
          setValue(next);
        }
      }} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setValue('');
        }
      }} />
    <p id="lesson-feedback" role="status">{matches ? '' : 'Use Backspace to correct the text.'}</p>
  </section>;
}

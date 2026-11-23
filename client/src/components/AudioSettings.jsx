import { combatAudio } from '../game/CombatAudio';

export default function AudioSettings({ preferences, onChange }) {
  const change = (name, value) => onChange({ ...preferences, [name]: value });
  return <>
    <h2 id="audio-settings-title">Audio and effects</h2>
    <div className="audio-settings">
      <label><input type="checkbox" checked={preferences.muted} onChange={event => change('muted', event.target.checked)} /> Mute audio</label>
      {['music', 'effects', 'voices'].map(name => <label key={name} className="audio-volume">
        <span>{name[0].toUpperCase() + name.slice(1)}</span>
        <input type="range" min="0" max="100" value={Math.round(preferences[name] * 100)}
          onChange={event => change(name, Number(event.target.value) / 100)} />
        <output>{Math.round(preferences[name] * 100)}%</output>
      </label>)}
      <label><input type="checkbox" checked={preferences.reducedEffects} onChange={event => change('reducedEffects', event.target.checked)} /> Reduce combat effects</label>
      <button type="button" onClick={async () => {
        await combatAudio.unlock();
        combatAudio.cue('ally', true);
        combatAudio.speak('preview', true);
      }}>Preview audio</button>
    </div>
  </>;
}

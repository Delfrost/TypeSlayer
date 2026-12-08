import { useEffect, useRef } from 'react';

export default function FoundryCinematic({ shot, shotId, reduced, blocked, onContinue, onSkip }) {
  const actionRef = useRef(null);
  useEffect(() => {
    if (!blocked) actionRef.current?.focus();
  }, [shot, blocked]);

  return <section className={`foundry-cinematic${reduced ? ' foundry-cinematic-still' : ''}`} data-shot={shotId} aria-labelledby="foundry-shot-title">
    <div className="foundry-shot-art">
      <img src={shot.image} alt="" width="832" height="466" />
      {shot.portrait && <img className="shot-portrait" src={shot.portrait} alt="" width="256" height="256" />}
    </div>
    <div className="foundry-shot-caption">
      <div>
        <h2 id="foundry-shot-title">{shot.title}</h2>
        <p>{shot.line}</p>
      </div>
      <div className="foundry-shot-actions">
        <button type="button" className="primary" ref={actionRef} onClick={onContinue}>{shot.action}</button>
        <button type="button" className="foundry-skip" onClick={onSkip}>Skip cinematics</button>
      </div>
    </div>
  </section>;
}

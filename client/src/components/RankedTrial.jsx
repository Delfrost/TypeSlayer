import { useEffect, useState } from 'react';
import axios from 'axios';

export default function RankedTrial({ signedIn, requestSignIn, onLeaderboard }) {
  const [trial, setTrial] = useState(null);
  const [result, setResult] = useState(undefined);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!trial) return;
    const timer = setInterval(() => setRemaining(Math.max(0, trial.endsAt - Date.now())), 250);
    return () => clearInterval(timer);
  }, [trial]);

  async function submit(action) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const endpoint = action === 'start' ? '/ranked/start' : `/ranked/${trial.id}/${action}`;
      const { data } = await axios.post(endpoint, action === 'answer' ? { step: trial.step, text: value } : {});
      if (data.finished) {
        setTrial(null);
        setResult(data.result);
      } else {
        setTrial({ ...data, endsAt: Date.now() + data.remainingMs });
        setRemaining(data.remainingMs);
        setResult(undefined);
        if (data.incorrect) setMessage('The sentence didn’t match. Check spaces and punctuation, then try again.');
        else setValue('');
      }
    } catch (error) {
      if (error.response?.status === 401) requestSignIn();
      else setMessage(error.response?.data?.error || 'Connection interrupted. Try the same action again.');
    } finally {
      setBusy(false);
    }
  }

  const seconds = Math.ceil(remaining / 1000);
  return <section className="ranked-trial" aria-labelledby="ranked-title">
    <h2 id="ranked-title">Ranked road trial</h2>
    {!trial && result === undefined && <>
      <p>Type up to five sentences in 100 seconds. TypeSlayer checks each answer, times the trial on the server, and publishes your best results.</p>
      {signedIn ? <button className="primary" onClick={() => submit('start')} disabled={busy}>Start trial</button>
        : <button className="primary" onClick={requestSignIn}>Sign in to enter</button>}
    </>}
    {trial && <>
      <p>Road {trial.step + 1} of 5 · <time>{seconds} seconds left</time></p>
      <p className="training-prompt">{trial.prompt}</p>
      <form onSubmit={event => { event.preventDefault(); void submit('answer'); }}>
        <label htmlFor="ranked-answer">Type the sentence, then press Enter</label>
        <input id="ranked-answer" key={trial.step} autoFocus autoComplete="off" spellCheck={false}
          value={value} onChange={event => setValue(event.target.value)}
          onPaste={event => event.preventDefault()} maxLength={180} disabled={remaining === 0} />
        <div className="practice-roads">
          <button type="submit" disabled={!value || busy || remaining === 0}>Check sentence</button>
          <button type="button" onClick={() => submit('finish')} disabled={busy}>Finish trial</button>
        </div>
      </form>
    </>}
    {result !== undefined && <>
      <p role="status">{result
        ? `Trial recorded. ${result.score} points · Road ${result.levelReached} · ${result.wpm} WPM · ${result.accuracy}% accuracy`
        : 'Trial ended before a sentence was completed.'}</p>
      <button onClick={onLeaderboard}>View rankings</button>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}

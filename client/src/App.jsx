import { lazy, Suspense, useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from './context/AuthContext';
import LoginForm from './components/Auth/LoginForm';
import RegisterForm from './components/Auth/RegisterForm';
import Leaderboard from './components/Leaderboard/Leaderboard';
import Tutorial from './components/Tutorial';
import AudioSettings from './components/AudioSettings';
import AccountAction from './components/Auth/AccountAction';
import EmailVerification from './components/Auth/EmailVerification';
import RankedTrial from './components/RankedTrial';
import GameLoadBoundary from './components/GameLoadBoundary';
import GameInfo from './components/GameInfo';
import { combatAudio, defaultAudioPreferences } from './game/CombatAudio';
import { usePendingRuns } from './context/usePendingRuns';
import { roadAt, roads } from './game/roads';
import { foundry } from './game/foundry';
import './index.css';
import './launch.css';
const Game = lazy(() => import('./components/Game'));
const dialogLabels = {
  login: 'Sign in', register: 'Create account', profile: 'Your chronicles', privacy: 'Your data',
  recover: 'Recover your account', reset: 'Choose a new password', delete: 'Delete account', verify: 'Verify your email',
  'email-confirmed': 'Email verified', 'logout-error': 'Sign out', guide: 'Field guide', audio: 'Audio and effects',
  leaderboard: 'Hall of champions', ranked: 'Ranked road trial', tutorial: 'Tutorial', practice: 'Practice a boss', chapters: 'Story chapters'
};

export default function App() {
  const auth = useAuth();
  const { user, logout, isAuthenticated } = auth;
  const [playing, setPlaying] = useState(false);
  const [practiceLevel, setPracticeLevel] = useState(null);
  const [chapterLevel, setChapterLevel] = useState(null);
  const [run, setRun] = useState(0);
  const [runOwner, setRunOwner] = useState(null);
  const [resumeRanked, setResumeRanked] = useState(false);
  const [accountToken, setAccountToken] = useState(null);
  const [modal, setModal] = useState(null);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('');
  const runSaves = usePendingRuns(auth, () => setModal('login'));
  useEffect(() => {
    const openAccountLink = () => {
      const { hash, pathname, search } = window.location;
      const params = new URLSearchParams(hash.slice(1));
      const reset = params.get('reset');
      const verify = params.get('verify');
      if (!reset && !verify) return;
      window.history.replaceState(window.history.state, '', pathname + search);
      setAccountToken(reset || verify);
      setModal(reset ? 'reset' : 'verify');
    };
    openAccountLink();
    window.addEventListener('hashchange', openAccountLink);
    return () => window.removeEventListener('hashchange', openAccountLink);
  }, []);
  const [audioPreferences, setAudioPreferences] = useState(() => {
    try { return { ...defaultAudioPreferences, ...JSON.parse(localStorage.getItem('typeslayer.audio')) }; }
    catch { return defaultAudioPreferences; }
  });

  useEffect(() => {
    combatAudio.setPreferences(audioPreferences);
    try { localStorage.setItem('typeslayer.audio', JSON.stringify(audioPreferences)); }
    catch { /* Audio settings remain available for this visit. */ }
  }, [audioPreferences]);

  const startGame = (level = null, chapter = null) => {
    void combatAudio.unlock();
    setRunOwner(user?.id ?? null);
    setPracticeLevel(level);
    setChapterLevel(chapter);
    setPlaying(true);
    setModal(null);
  };
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement;
    const dialog = document.querySelector('[role="dialog"]');
    const controls = () => [...dialog.querySelectorAll('button,input,select,a[href]')]
      .filter(control => !control.disabled && control.getClientRects().length > 0);
    (dialog.querySelector('[data-initial-focus]') || controls()[0])?.focus();
    const key = e => {
      if (e.key === 'Escape') setModal(null);
      if (e.key === 'Tab') {
        const list = controls(); const first = list[0]; const last = list.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus(); };
  }, [modal]);
  const accountId = user?.id;
  useEffect(() => {
    if (modal !== 'profile' || !accountId) return;
    const controller = new AbortController();
    setHistory([]);
    setMessage('Loading your adventures…');
    axios.get('/games/history', { signal: controller.signal, headers: { 'X-Run-Owner': accountId } })
      .then(({ data }) => { setHistory(data.games); setMessage(''); })
      .catch(() => { if (!controller.signal.aborted) setMessage('History is unavailable. Close this panel and try again.'); });
    return () => controller.abort();
  }, [modal, accountId]);
  const signOut = async () => {
    const outcome = await logout();
    setHistory([]);
    if (!outcome.success) {
      setMessage(outcome.error);
      setModal('logout-error');
    } else if (modal === 'logout-error') {
      setModal(null);
    }
  };
  return <div className="slayer-site">
    <header className="site-header">
      <button className="wordmark" onClick={() => setPlaying(false)}>TypeSlayer<span>A chronicle of Delfrost</span></button>
      <nav aria-label="Main navigation">
        <button onClick={() => setModal('guide')}>Field guide</button>
        <button onClick={() => setModal('audio')}>Audio and effects</button>
        <button onClick={() => setModal('leaderboard')}>Hall of champions</button>
        {isAuthenticated ? <><button onClick={() => setModal('profile')}>{user.username}</button><button onClick={signOut}>Sign out</button></> : <button onClick={() => setModal('login')}>Sign in</button>}
      </nav>
    </header>
    {runSaves.pending.length > 0 && <div className="pending-run-bar">
      <span role="status">{runSaves.status || `${runSaves.pending.length} result(s) queued for saving`}</span>
      <button disabled={runSaves.saving} onClick={runSaves.retry}>Retry save</button>
    </div>}
    <main>
      {playing ? <section className="play-section">
        <h1 className="play-title">{chapterLevel ? roadAt(chapterLevel).title : practiceLevel ? `Road ${practiceLevel} boss practice` : 'The defense of Delfrost'}</h1>
        {practiceLevel && <p className="play-note">Untimed practice. Complete the sentences to defeat the boss.</p>}
        <GameLoadBoundary key={run}>
          <Suspense fallback={<p role="status">Preparing the battlefield…</p>}><Game practiceLevel={practiceLevel} chapterLevel={chapterLevel} onComplete={result => runSaves.save(result, runOwner)}
            saveStatus={runSaves.pending.length ? '' : runSaves.status}
            onRestart={() => { startGame(practiceLevel, chapterLevel); setRun(current => current + 1); }}
            onHome={() => setPlaying(false)} blocked={!!modal} /></Suspense>
        </GameLoadBoundary>
      </section> : <>
        <section className="quest-hero">
          <div className="hero-copy"><span className="eyebrow">A keyboard adventure</span><h1>Hold the road.<br />One word at a time.</h1><p>Delfrost’s bell has gone silent, and the dead have taken the roads. Follow a ferryman’s lead, recover the stolen names, and find out who bound them to the bell.</p><div className="hero-actions"><button className="primary" onClick={() => startGame()}>Enter the forest <span aria-hidden="true">→</span></button><button onClick={() => { void combatAudio.unlock(); setModal('tutorial'); }}>Quick tutorial</button><button onClick={() => setModal('practice')}>Practice a boss</button></div><p className="hero-note">Play freely. Sign in to keep your results.<br />Physical keyboard recommended.</p></div>
          <div className="castle-window" role="img" aria-label="A red moon over the castle of Delfrost"><div className="scene-caption"><span>Delfrost</span><span>Six story chapters</span></div></div>
        </section>
        <section className="foundry-entry" aria-labelledby="foundry-entry-title">
          <img src={foundry.shots.reveal.image} width="832" height="466" alt="" loading="lazy" />
          <div>
            <h2 id="foundry-entry-title">Story chapters</h2>
            <p>Choose any road and play its full encounter, from the opening scene to its boss.</p>
          </div>
          <div className="chapter-actions">
            <button type="button" className="primary" onClick={() => setModal('chapters')}>Choose a chapter</button>
            <button type="button" onClick={() => startGame(null, foundry.level)}>Play the Foundry</button>
          </div>
        </section>
        <section className="field-notes" aria-label="How the quest works"><article><span>01</span><h2>Words become strikes</h2><p>Type an approaching enemy’s word. The final letter lands the blow. No Enter required.</p></article><article><span>02</span><h2>Choose your allies</h2><p>Complete an ally’s word for a shield, more time, or another chance to survive.</p></article><article><span>03</span><h2>Face the sentence</h2><p>Clear the road to summon its lord. Type the sentence to break through its defenses.</p></article></section>
        <GameInfo />
      </>}
    </main>
    <footer><span>TypeSlayer / Delfrost chronicles</span>{!playing && <a href="/licenses/credits.md">Asset credits</a>}<button onClick={() => setModal('privacy')}>Your data</button></footer>
    {modal && <div className="dialog-backdrop"><section className="site-dialog" role="dialog" aria-modal="true" aria-label={dialogLabels[modal]}><button className="dialog-close" aria-label="Close dialog" onClick={() => setModal(null)}>×</button>
      {modal === 'login' && <LoginForm onClose={() => { setModal(resumeRanked ? 'ranked' : null); setResumeRanked(false); }} onSwitchToRegister={() => setModal('register')} onForgotPassword={() => setModal('recover')} />}
      {modal === 'register' && <RegisterForm onClose={() => { setModal(resumeRanked ? 'ranked' : null); setResumeRanked(false); }} onSwitchToLogin={() => setModal('login')} />}
      {modal === 'recover' && <AccountAction key="recover" action="recover" onDone={() => setModal('login')} />}
      {modal === 'reset' && <AccountAction key={accountToken} action="reset" token={accountToken} onDone={() => { auth.invalidate(); setModal('login'); }} />}
      {modal === 'verify' && <EmailVerification key={accountToken} token={accountToken} onVerified={() => { void auth.refreshProfile(); setModal('email-confirmed'); }} />}
      {modal === 'email-confirmed' && <><h2>Email verified</h2><p>You can enter ranked trials once signed in.</p></>}
      {modal === 'delete' && <AccountAction key="delete" action="delete" onDone={() => {
        runSaves.discardOwnerRuns();
        try { localStorage.removeItem('typeslayer.activeBest.' + user?.id); } catch { /* Browser storage can be unavailable. */ }
        auth.invalidate();
        setHistory([]);
        setModal(null);
      }} />}
      {modal === 'logout-error' && <><h2>Sign out</h2><p role="status">{message}</p><button onClick={signOut}>Try again</button></>}
      {modal === 'tutorial' && <Tutorial onFinish={() => setModal('practice')} />}
      {modal === 'audio' && <AudioSettings preferences={audioPreferences} onChange={setAudioPreferences} />}
      {modal === 'chapters' && <>
        <h2>Story chapters</h2>
        <div className="chapter-menu">{roads.map(road => (
          <button type="button" key={road.id} onClick={() => startGame(null, road.level)}>
            <img src={road.shots.arrival.image} alt="" width="96" height="54" />
            <span><strong>{road.title}</strong><small>{road.boss}</small></span>
          </button>
        ))}</div>
      </>}
      {modal === 'practice' && <>
        <h2>Practice a boss</h2>
        <p>Choose a road. The boss waits while you type, and practice stays separate from campaign results.</p>
        <div className="practice-roads">{roads.map(({ level }) => <button key={level} onClick={() => startGame(level)}>Road {level}</button>)}</div>
      </>}
      {modal === 'leaderboard' && <><button className="primary" onClick={() => setModal('ranked')}>Enter a ranked trial</button><Leaderboard onClose={() => setModal(null)} /></>}
      {modal === 'ranked' && <RankedTrial signedIn={isAuthenticated} requestSignIn={() => {
        auth.invalidate();
        setResumeRanked(true);
        setModal('login');
      }} onLeaderboard={() => setModal('leaderboard')} />}
      {modal === 'guide' && <><span className="eyebrow">The field guide</span><h2>Make every letter count</h2><p>Type the word above an enemy to strike automatically. One word defeats every enemy sharing that name. At 3, 6 and 9 defeats in a streak, you use the road’s special weapons.</p><p>Type the word beside a relic to collect it. Three archer hits or two sword hits cost one life. A boss hit takes one life, and a ward blocks a hit.</p><p>Clear the wave to summon the boss. Type its sentence, including spaces and punctuation. Letter case does not matter. Use <kbd>Enter</kbd> or <kbd>Escape</kbd> to clear an unfinished enemy word.</p></>}
      {modal === 'profile' && <><h2>Your chronicles</h2>
        {user?.emailVerificationAvailable && !user.emailVerified && <><p>Verify your email to enter ranked trials.</p><EmailVerification /></>}
        <p role="status">{message}</p>{!message && !history.length && <p>Your first adventure is still ahead.</p>}<ul className="history-list">{history.map(item => <li key={item._id}><span>{new Date(item.playedAt).toLocaleDateString()} · {item.gameMode === 'ranked_trial' ? 'Trial road' : 'Road'} {item.level}</span><strong>{item.score} points</strong><span>{item.wpm} {item.wpmVersion === 2 ? 'active WPM' : item.wpmVersion === 3 ? 'trial WPM' : 'run-average WPM'} · {item.accuracy}% accuracy</span></li>)}</ul></>}
      {modal === 'privacy' && <><h2>Your data</h2><p>Guest personal bests stay in this browser. Accounts store your username, email, password hash and completed game results. Ranked trials publish your username and trial results.</p><p>Signing out clears the browser’s sign-in cookie. Queued results stay in this browser until you can save them.</p>{user && <button onClick={() => setModal('delete')}>Delete my account</button>}</>}
    </section></div>}
  </div>;
}

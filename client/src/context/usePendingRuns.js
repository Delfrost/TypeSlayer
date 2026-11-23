import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

const storagePrefix = 'typeslayer.pending.';

function storedRuns() {
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(storagePrefix))
      .flatMap(key => {
        try {
          const entry = JSON.parse(localStorage.getItem(key));
          return entry?.owner && entry?.result?.submissionId && key === storagePrefix + entry.result.submissionId
            ? [entry] : [];
        } catch {
          return [];
        }
      }).sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export function usePendingRuns({ user, invalidate, updateUserStats }, requestSignIn) {
  const owner = user?.id || user?._id;
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const [entries, setEntries] = useState(storedRuns);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    const onStorage = event => {
      if (event.key?.startsWith(storagePrefix)) setEntries(storedRuns());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  async function send(entry) {
    if (inFlight.current || entry.owner !== currentOwner.current) return;
    const key = storagePrefix + entry.result.submissionId;
    inFlight.current = true;
    setSaving(true);
    setStatus('Saving result…');
    try {
      const { data } = await axios.post('/games/session', entry.result);
      if (!data.success) throw new Error('Save did not complete');
      try { localStorage.removeItem(key); } catch { /* Idempotent server saves handle a later retry. */ }
      setEntries(previous => previous.filter(item => item.result.submissionId !== entry.result.submissionId));
      if (currentOwner.current === entry.owner) updateUserStats(data.updatedStats);
      setStatus('Result saved');
    } catch (error) {
      if (error.response?.status === 401 && currentOwner.current === entry.owner) {
        setStatus('Sign in again to save your result.');
        invalidate();
        requestSignIn();
      } else {
        setStatus('The result is queued. Retry when your connection returns.');
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  function save(result) {
    if (!owner) {
      setStatus('Guest result. Sign in before your next run to keep it in your account.');
      return;
    }
    const entry = { owner, result, createdAt: Date.now() };
    try { localStorage.setItem(storagePrefix + result.submissionId, JSON.stringify(entry)); }
    catch { /* This App instance keeps queued results while the tab is open. */ }
    setEntries(previous => [...previous, entry]);
    void send(entry);
  }

  const pending = entries.filter(entry => entry.owner === owner);
  function discardOwnerRuns() {
    for (const entry of pending) {
      try { localStorage.removeItem(storagePrefix + entry.result.submissionId); }
      catch { /* Also clear entries from the current tab. */ }
    }
    setEntries(previous => previous.filter(entry => entry.owner !== owner));
    setStatus('');
  }
  return { pending, saving, status, save, discardOwnerRuns, retry: () => pending[0] && send(pending[0]) };
}

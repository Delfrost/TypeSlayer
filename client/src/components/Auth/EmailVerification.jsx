import { useState } from 'react';
import axios from 'axios';
import { accountError } from './accountError.js';

export default function EmailVerification({ token, onVerified }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit() {
    setBusy(true);
    setMessage('');
    try {
      if (token) {
        await axios.post('/auth/email/verify', { token });
        onVerified();
      } else {
        await axios.post('/auth/email/request');
        setMessage('Check your inbox for a new verification link.');
      }
    } catch (error) {
      setMessage(accountError(error, 'Email verification is unavailable. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  return <>
    {token && <h2>Verify your email</h2>}
    <button type="button" disabled={busy} onClick={submit}>{token ? 'Confirm email address' : 'Send verification link'}</button>
    {message && <p role="status">{message}</p>}
  </>;
}

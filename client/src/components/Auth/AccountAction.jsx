import { useState } from 'react';
import axios from 'axios';
import { accountError } from './accountError.js';

export default function AccountAction({ action, token, onDone }) {
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const request = action === 'recover';
  const deleting = action === 'delete';
  const title = request ? 'Recover your account' : (deleting ? 'Delete account' : 'Choose a new password');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (request) {
        await axios.post('/auth/recovery/request', { email: value });
        setSent(true);
        setMessage('If an account uses this address, you’ll receive a one-time reset link shortly.');
      } else if (deleting) {
        await axios.delete('/auth/account', { data: { password: value } });
        onDone();
      } else {
        await axios.post('/auth/recovery/reset', { token, password: value });
        onDone();
      }
    } catch (error) {
      setMessage(accountError(error, 'The request could not be completed. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  return <section className="account-action" aria-labelledby="account-action-title">
    <h2 id="account-action-title">{title}</h2>
    {deleting && <p>This permanently deletes your account, saved runs, and ranking entries.</p>}
    {!sent && <form onSubmit={submit}>
      <label htmlFor="account-action-value">{request ? 'Email address' : (deleting ? 'Current password' : 'New password')}</label>
      <input id="account-action-value" type={request ? 'email' : 'password'} data-initial-focus required
        minLength={action === 'reset' ? 10 : undefined} autoComplete={request ? 'email' : (deleting ? 'current-password' : 'new-password')}
        value={value} onChange={event => setValue(event.target.value)} />
      <button type="submit" disabled={busy}>{request ? 'Send reset link' : (deleting ? 'Permanently delete account' : 'Set password')}</button>
    </form>}
    {message && <p role="status">{message}</p>}
    {sent && <button type="button" onClick={onDone}>Back to sign in</button>}
  </section>;
}

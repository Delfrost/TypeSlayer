const jwt = require('jsonwebtoken');
const User = require('../models/User');

const SESSION_COOKIE = 'typeslayer_session';

function cookieOptions() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api' };
}

function setSession(res, user) {
  const token = jwt.sign(
    { id: String(user._id), version: user.sessionVersion || 0 },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires: new Date(jwt.decode(token).exp * 1000) });
}

function clearSession(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

async function protect(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const header = req.get('Cookie') || '';
  const token = header.split(';').map(part => part.trim())
    .find(part => part.startsWith(SESSION_COOKIE + '='))?.slice(SESSION_COOKIE.length + 1);
  if (!token) return res.status(401).json({ error: 'Sign in to continue' });

  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    clearSession(res);
    return res.status(401).json({ error: 'Your sign-in has expired' });
  }

  try {
    req.user = await User.findById(claims.id).select('-password');
    if (!req.user || req.user.deletedAt || claims.version !== (req.user.sessionVersion || 0)) {
      clearSession(res);
      return res.status(401).json({ error: 'Sign in to continue' });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { clearSession, protect, setSession };

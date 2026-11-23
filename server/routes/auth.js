const express = require('express');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const User = require('../models/User');
const getStats = require('../services/stats');
const { clearSession, protect, setSession } = require('../middleware/auth');
const { emailSchema, newPasswordSchema, validateRegistration, validateLogin, validateProfileUpdate } = require('../middleware/validation');
const { mailAvailable, sendResetEmail, sendVerificationEmail } = require('../services/accountMail');
const { purgeAccount } = require('../services/accountCleanup');
const rateLimit = require('express-rate-limit');

const router = express.Router();
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: { error: 'Too many authentication attempts, please try again later.' }
});
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many email verification requests. Try again later.' }
});

async function profile(user) {
  return {
    id: user._id, username: user.username, email: user.email, stats: await getStats(user._id),
    emailVerified: !!user.emailVerifiedAt,
    emailVerificationAvailable: mailAvailable()
  };
}

const resetRequestSchema = Joi.object({ email: emailSchema });
const resetSchema = Joi.object({
  token: Joi.string().hex().length(64).required(),
  password: newPasswordSchema
});
const deleteSchema = Joi.object({ password: Joi.string().max(2000).required() });
const verifySchema = Joi.object({ token: Joi.string().hex().length(64).required() });
const digest = token => crypto.createHash('sha256').update(token).digest('hex');

async function issueVerification(user) {
  const token = crypto.randomBytes(32).toString('hex');
  const verifyDigest = digest(token);
  const update = await User.updateOne({ _id: user._id, emailVerifiedAt: null, deletedAt: null }, {
    verifyDigest,
    verifyExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
  });
  if (!update.modifiedCount) return;
  try {
    await sendVerificationEmail(user.email, token);
  } catch (error) {
    await User.updateOne({ _id: user._id, verifyDigest }, { $unset: { verifyDigest: 1, verifyExpiresAt: 1 } });
    throw error;
  }
}

router.post('/register', authLimiter, validateRegistration, async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email or username already exists' 
      });
    }

    const user = new User({ username, email, password });
    await user.save();

    const publicUser = await profile(user);
    if (mailAvailable()) void issueVerification(user).catch(() => console.error('Account verification email could not be delivered'));
    setSession(res, user);
    res.status(201).json({
      success: true,
      user: publicUser
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Email or username already exists' });
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

router.post('/login', authLimiter, validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, deletedAt: null });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const publicUser = await profile(user);
    setSession(res, user);
    res.json({
      success: true,
      user: publicUser
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.get('/profile', protect, async (req, res) => {
  try {
    res.json({
      success: true,
      user: await profile(req.user)
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Server error fetching profile' });
  }
});

router.post('/logout', (req, res) => {
  clearSession(res);
  res.sendStatus(204);
});

router.post('/email/request', protect, verificationLimiter, async (req, res, next) => {
  if (!mailAvailable()) return res.status(503).json({ error: 'Email verification is temporarily unavailable' });
  try {
    await issueVerification(req.user);
    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

router.post('/email/verify', verificationLimiter, async (req, res, next) => {
  const { error, value } = verifySchema.validate(req.body);
  if (error) return res.status(400).json({ error: 'Enter a valid verification link' });
  try {
    const result = await User.updateOne({
      verifyDigest: digest(value.token), verifyExpiresAt: { $gt: new Date() }, emailVerifiedAt: null, deletedAt: null
    }, { $set: { emailVerifiedAt: new Date() }, $unset: { verifyDigest: 1, verifyExpiresAt: 1 } });
    if (!result.modifiedCount) return res.status(400).json({ error: 'This verification link has expired or already been used' });
    return res.sendStatus(204);
  } catch (failure) {
    return next(failure);
  }
});

router.post('/recovery/request', authLimiter, async (req, res, next) => {
  const { error, value } = resetRequestSchema.validate(req.body);
  if (error) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!mailAvailable()) return res.status(503).json({ error: 'Password recovery is temporarily unavailable' });
  try {
    const token = crypto.randomBytes(32).toString('hex');
    const resetDigest = digest(token);
    const user = await User.findOneAndUpdate({ email: value.email, deletedAt: null }, {
      resetDigest,
      resetExpiresAt: new Date(Date.now() + 30 * 60 * 1000)
    });
    if (user) {
      void sendResetEmail(value.email, token).catch(async () => {
        console.error('Password recovery email could not be delivered');
        await User.updateOne({ _id: user._id, resetDigest }, { $unset: { resetDigest: 1, resetExpiresAt: 1 } });
      }).catch(() => console.error('Password recovery token cleanup failed'));
    }
    return res.sendStatus(202);
  } catch (failure) {
    return next(failure);
  }
});

router.post('/recovery/reset', authLimiter, async (req, res, next) => {
  const { error, value } = resetSchema.validate(req.body);
  if (error) return res.status(400).json({ error: 'Enter a valid reset link and a password of at least 10 characters' });
  try {
    const filter = { resetDigest: digest(value.token), resetExpiresAt: { $gt: new Date() }, deletedAt: null };
    if (!await User.exists(filter)) return res.status(400).json({ error: 'This reset link has expired or already been used' });
    const password = await bcrypt.hash(value.password, 12);
    const result = await User.updateOne({ ...filter, resetExpiresAt: { $gt: new Date() } }, {
      $set: { password },
      $unset: { resetDigest: 1, resetExpiresAt: 1 },
      $inc: { sessionVersion: 1 }
    });
    if (!result.modifiedCount) return res.status(400).json({ error: 'This reset link has expired or already been used' });
    clearSession(res);
    return res.sendStatus(204);
  } catch (failure) {
    return next(failure);
  }
});

router.delete('/account', protect, authLimiter, async (req, res, next) => {
  const { error, value } = deleteSchema.validate(req.body);
  if (error) return res.status(400).json({ error: 'Enter your current password to delete your account' });
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.deletedAt || !await user.comparePassword(value.password)) {
      return res.status(403).json({ error: 'Password did not match' });
    }
    const id = String(user._id);
    const redacted = await User.updateOne({ _id: user._id, password: user.password, deletedAt: null }, {
      $set: {
        deletedAt: new Date(),
        email: `deleted.${id}@example.invalid`,
        username: `deleted.${id}`,
        password: crypto.randomBytes(32).toString('hex')
      },
      $unset: { resetDigest: 1, resetExpiresAt: 1, verifyDigest: 1, verifyExpiresAt: 1, emailVerifiedAt: 1, stats: 1 },
      $inc: { sessionVersion: 1 }
    });
    if (!redacted.modifiedCount) return res.status(409).json({ error: 'Your account changed. Sign in and try again' });
    clearSession(res);
    try {
      await purgeAccount(user._id);
    } catch {
      console.error('Account result cleanup queued for retry');
    }
    return res.sendStatus(204);
  } catch (failure) {
    return next(failure);
  }
});

router.put('/profile', protect, validateProfileUpdate, async (req, res) => {
  try {
    const { username } = req.body;
    
    if (username && username !== req.user.username) {
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res.status(400).json({ error: 'Username already taken' });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { username: username || req.user.username },
      { new: true, select: '-password' }
    );

    res.json({
      success: true,
      user: await profile(user)
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Server error updating profile' });
  }
});

module.exports = router;

const express = require('express');
const { randomUUID } = require('node:crypto');
const Joi = require('joi');
const { rateLimit } = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const GameSession = require('../models/GameSession');
const RankedTrial = require('../models/RankedTrial');
const User = require('../models/User');
const { mailAvailable } = require('../services/accountMail');
const { DURATION_MS, makePrompts, countMistakes, calculateResult } = require('../services/rankedTrials');

const router = express.Router();
const startLimiter = rateLimit({ windowMs: 60000, limit: 5 });
const trialIdSchema = Joi.string().guid({ version: 'uuidv4' }).required();
const answerSchema = Joi.object({
  step: Joi.number().integer().min(0).max(4).required(),
  text: Joi.string().max(180).required()
});

function activePayload(trial) {
  return {
    id: trial.trialId,
    step: trial.step,
    prompt: trial.prompts[trial.step],
    remainingMs: Math.max(0, trial.deadline - Date.now())
  };
}

async function finishedPayload(trial) {
  const result = calculateResult(trial);
  if (!result) return { finished: true, result: null };
  await GameSession.updateOne({ submissionId: result.submissionId }, { $setOnInsert: result }, { upsert: true });
  if (!await User.exists({ _id: trial.user, deletedAt: null })) {
    await GameSession.deleteOne({ submissionId: result.submissionId });
    return { finished: true, result: null };
  }
  const { score, wpm, levelReached, accuracy } = result;
  return { finished: true, result: { score, wpm, levelReached, accuracy } };
}

async function finish(trial, at) {
  if (trial.finishedAt) return finishedPayload(trial);
  const saved = await RankedTrial.findOneAndUpdate({
    _id: trial._id, finishedAt: null, step: trial.step
  }, { finishedAt: at }, { new: true });
  if (saved) return finishedPayload(saved);
  const current = await RankedTrial.findById(trial._id);
  if (!current) return { finished: true, result: null };
  return current.finishedAt ? finishedPayload(current) : activePayload(current);
}

router.post('/start', protect, startLimiter, async (req, res, next) => {
  if (mailAvailable() && !req.user.emailVerifiedAt) {
    return res.status(403).json({ error: 'Verify your email from your profile before entering ranked trials' });
  }
  try {
    const now = Date.now();
    const trial = await RankedTrial.create({
      trialId: randomUUID(), user: req.user._id, prompts: makePrompts(),
      startedAt: new Date(now), promptIssuedAt: new Date(now),
      deadline: new Date(now + DURATION_MS), expiresAt: new Date(now + 30 * 60 * 1000)
    });
    return res.status(201).json(activePayload(trial));
  } catch (error) {
    return next(error);
  }
});

router.use('/:trialId', protect, async (req, res, next) => {
  if (trialIdSchema.validate(req.params.trialId).error) return res.status(404).json({ error: 'Trial not found' });
  try {
    req.trial = await RankedTrial.findOne({ trialId: req.params.trialId, user: req.user._id, expiresAt: { $gt: new Date() } });
    if (!req.trial) return res.status(404).json({ error: 'Trial expired or unavailable' });
    return next();
  } catch (error) {
    return next(error);
  }
});

router.post('/:trialId/answer', async (req, res, next) => {
  const { error, value } = answerSchema.validate(req.body);
  if (error) return res.status(400).json({ error: 'Enter the displayed trial sentence' });
  try {
    const trial = req.trial;
    const now = new Date();
    if (trial.finishedAt) return res.json(await finishedPayload(trial));
    if (now >= trial.deadline) return res.json(await finish(trial, trial.deadline));
    if (value.step !== trial.step) return res.json(activePayload(trial));

    const prompt = trial.prompts[trial.step];
    if (now - trial.promptIssuedAt < prompt.length * 30) return res.status(429).json({ error: 'Read the new prompt before submitting' });

    const mistakes = countMistakes(prompt, value.text);
    const isLast = !mistakes && trial.step === trial.prompts.length - 1;
    const update = mistakes ? { $inc: { mistakes } } : {
      $inc: { step: 1 },
      $set: isLast ? { finishedAt: now } : { promptIssuedAt: now }
    };
    const saved = await RankedTrial.findOneAndUpdate({
      _id: trial._id, step: trial.step, deadline: { $gt: now }, finishedAt: null
    }, update, { new: true }) || await RankedTrial.findById(trial._id);
    if (!saved) return res.status(404).json({ error: 'Trial expired or unavailable' });
    if (saved.finishedAt) return res.json(await finishedPayload(saved));
    return res.json({ ...activePayload(saved), incorrect: Boolean(mistakes && saved.step === trial.step) });
  } catch (failure) {
    return next(failure);
  }
});

router.post('/:trialId/finish', async (req, res, next) => {
  try {
    const now = new Date();
    return res.json(await finish(req.trial, now < req.trial.deadline ? now : req.trial.deadline));
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

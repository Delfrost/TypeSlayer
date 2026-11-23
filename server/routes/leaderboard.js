const express = require('express');
const mongoose = require('mongoose');
const GameSession = require('../models/GameSession');
const { VERIFICATION, TRIAL_METRIC_VERSION } = require('../services/rankedTrials');

const router = express.Router();
const day = 24 * 60 * 60 * 1000;
const lookback = { daily: day, weekly: 7 * day, monthly: 30 * day };
const orders = {
  score: { score: -1, levelReached: -1, accuracy: -1, wpm: -1 },
  wpm: { wpm: -1, accuracy: -1, levelReached: -1, score: -1 },
  level: { levelReached: -1, score: -1, accuracy: -1, wpm: -1 }
};

function rankedPlayers(category, timeframe) {
  const filter = { verification: VERIFICATION, wpmVersion: TRIAL_METRIC_VERSION };
  if (lookback[timeframe]) filter.createdAt = { $gte: new Date(Date.now() - lookback[timeframe]) };
  const order = { ...orders[category], createdAt: 1, _id: 1 };
  return [
    { $match: filter },
    { $sort: order },
    { $group: { _id: '$user', result: { $first: '$$ROOT' }, gamesPlayed: { $sum: 1 } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'player' } },
    { $unwind: '$player' },
    { $match: { 'player.deletedAt': null } },
    { $project: {
      username: '$player.username',
      score: '$result.score',
      wpm: '$result.wpm',
      accuracy: '$result.accuracy',
      levelReached: '$result.levelReached',
      createdAt: '$result.createdAt',
      gamesPlayed: 1
    } },
    { $sort: order }
  ];
}

function leaderboard(category) {
  return async (req, res, next) => {
    try {
      const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 10));
      const legacyPeriod = req.query.period === 'week' ? 'weekly' : req.query.period === 'month' ? 'monthly' : 'all';
      const timeframe = req.query.timeframe || legacyPeriod;
      if (!['all', 'daily', 'weekly', 'monthly'].includes(timeframe)) return res.status(400).json({ error: 'Unsupported timeframe' });
      const rows = await GameSession.aggregate([...rankedPlayers(category, timeframe), { $limit: limit }]);
      const leaderboard = rows.map(({ _id, levelReached, ...row }, index) => ({ ...row, level: levelReached, rank: index + 1 }));
      if (req.path === '/') {
        return res.json({ success: true, topPlayers: leaderboard, period: req.query.period || 'all', totalPlayers: leaderboard.length });
      }
      return res.json({ success: true, leaderboard, timeframe });
    } catch (error) {
      return next(error);
    }
  };
}

router.get('/', leaderboard('wpm'));
router.get('/top-scores', leaderboard('score'));
router.get('/top-wpm', leaderboard('wpm'));
router.get('/top-levels', leaderboard('level'));

router.get('/user-rank/:userId', async (req, res, next) => {
  try {
    const category = req.query.category || 'score';
    if (!Object.hasOwn(orders, category) || !mongoose.isObjectIdOrHexString(req.params.userId)) {
      return res.status(400).json({ error: 'Invalid ranking request' });
    }
    const userId = new mongoose.Types.ObjectId(req.params.userId);
    const [summary] = await GameSession.aggregate([
      ...rankedPlayers(category, 'all'),
      { $setWindowFields: {
        sortBy: { ...orders[category], createdAt: 1, _id: 1 },
        output: { rank: { $documentNumber: {} } }
      } },
      { $facet: { player: [{ $match: { _id: userId } }], total: [{ $count: 'count' }] } }
    ]);
    return res.json({
      success: true,
      rank: summary.player[0]?.rank || 'Unranked',
      totalUsers: summary.total[0]?.count || 0,
      category
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

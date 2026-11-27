const express = require('express');
const GameSession = require('../models/GameSession');
const User = require('../models/User');
const getStats = require('../services/stats');
const { protect } = require('../middleware/auth');
const { validateGameSession } = require('../middleware/validation');

const { gameSessionLimiter } = require('../middleware/rateLimiter');
const router = express.Router();

function checkRunOwner(req, res, next) {
  const owner = req.get('X-Run-Owner');
  if (owner && owner !== req.user.id) {
    return res.status(409).json({ code: 'ACCOUNT_CHANGED', error: 'The signed-in account changed' });
  }
  return next();
}

router.post('/session', protect, checkRunOwner, gameSessionLimiter, validateGameSession, async (req, res) => {
  try {
    const existing = await GameSession.findOne({ submissionId: req.body.submissionId });
    if (existing) {
      if (String(existing.user) !== req.user.id) return res.status(409).json({ error: 'Submission conflict' });
      return res.json({ success: true, gameSession: existing, updatedStats: await getStats(req.user._id) });
    }
    const gameSession = new GameSession({
      user: req.user.id,
      ...req.body
    });

    await gameSession.save();
    if (!await User.exists({ _id: req.user._id, deletedAt: null })) {
      await gameSession.deleteOne();
      return res.status(401).json({ error: 'Sign in to continue' });
    }

    const updatedStats = await getStats(req.user._id);

    res.status(201).json({
      success: true,
      gameSession,
      updatedStats
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Submission already exists. Retry to retrieve the result.' });
    console.error('Game session save error:', error);
    res.status(500).json({ error: 'Server error saving game session' });
  }
});

router.get('/history', protect, checkRunOwner, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const sessions = await GameSession.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('score levelReached wpm wpmVersion accuracy wordsTyped createdAt gameMode gameStats');

    const total = await GameSession.countDocuments({ user: req.user.id });

    // Format the sessions to match frontend expectations
    const games = sessions.map(session => ({
      _id: session._id,
      score: session.score,
      level: session.levelReached,
      wpm: session.wpm,
      wpmVersion: session.wpmVersion || 1,
      accuracy: Math.round(session.accuracy),
      wordsTyped: session.wordsTyped,
      playedAt: session.createdAt,
      gameMode: session.gameMode || 'normal',
      gameStats: session.gameStats
    }));

    res.json({
      success: true,
      games,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalGames: total,
        hasMore: page < Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Game history fetch error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error fetching game history',
      games: []
    });
  }
});

router.get('/stats', protect, async (req, res) => {
  try {
    const stats = await getStats(req.user._id);
    
    const recentSessions = await GameSession.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10);

    const monthlyStats = await GameSession.aggregate([
      {
        $match: {
          user: req.user._id,
          gameMode: { $ne: 'ranked_trial' },
          createdAt: {
            $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: null,
          gamesPlayed: { $sum: 1 },
          averageScore: { $avg: '$score' },
          averageWPM: { $avg: { $cond: [{ $eq: ['$wpmVersion', 2] }, '$wpm', null] } },
          averageAccuracy: { $avg: '$accuracy' },
          totalWordsTyped: { $sum: '$wordsTyped' }
        }
      }
    ]);

    res.json({
      success: true,
      overallStats: stats,
      recentSessions,
      monthlyStats: monthlyStats[0] || {
        gamesPlayed: 0,
        averageScore: 0,
        averageWPM: 0,
        averageAccuracy: 0,
        totalWordsTyped: 0
      }
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ error: 'Server error fetching stats' });
  }
});

router.delete('/session/:id', protect, async (req, res) => {
  try {
    const session = await GameSession.findById(req.params.id);
    
    if (!session) {
      return res.status(404).json({ error: 'Game session not found' });
    }

    if (session.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this session' });
    }

    await GameSession.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Game session deleted successfully'
    });
  } catch (error) {
    console.error('Session delete error:', error);
    res.status(500).json({ error: 'Server error deleting session' });
  }
});

module.exports = router;

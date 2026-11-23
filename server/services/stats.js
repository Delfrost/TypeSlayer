const GameSession = require('../models/GameSession');
// Completed sessions are the source of truth; retries and deletions cannot drift totals.
module.exports = async function getStats(userId) {
  const [stats] = await GameSession.aggregate([
    { $match: { user: userId, gameMode: { $ne: 'ranked_trial' } } },
    { $group: { _id: null, gamesPlayed: { $sum: 1 }, bestScore: { $max: '$score' }, bestWPM: { $max: { $cond: [{ $eq: ['$wpmVersion', 2] }, '$wpm', 0] } }, bestLevel: { $max: '$levelReached' }, totalWordsTyped: { $sum: '$wordsTyped' }, averageAccuracy: { $avg: '$accuracy' } } },
    { $project: { _id: 0 } }
  ]);
  return stats || { gamesPlayed: 0, bestScore: 0, bestWPM: 0, bestLevel: 1, totalWordsTyped: 0, averageAccuracy: 0 };
};

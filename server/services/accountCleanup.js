const User = require('../models/User');
const GameSession = require('../models/GameSession');
const RankedTrial = require('../models/RankedTrial');

async function purgeAccount(userId) {
  await GameSession.deleteMany({ user: userId });
  await RankedTrial.deleteMany({ user: userId });
  await User.deleteOne({ _id: userId, deletedAt: { $type: 'date' } });
}

async function purgeDeletedAccounts() {
  for await (const user of User.find({ deletedAt: { $type: 'date' } }).select('_id').cursor()) {
    await purgeAccount(user._id);
  }
}

module.exports = { purgeAccount, purgeDeletedAccounts };

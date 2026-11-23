const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  trialId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  prompts: { type: [String], required: true },
  step: { type: Number, default: 0 },
  mistakes: { type: Number, default: 0 },
  startedAt: { type: Date, required: true },
  promptIssuedAt: { type: Date, required: true },
  deadline: { type: Date, required: true },
  finishedAt: Date,
  expiresAt: { type: Date, required: true, expires: 0 }
});

schema.index({ user: 1 });
module.exports = mongoose.model('RankedTrial', schema);

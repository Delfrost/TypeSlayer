const Joi = require('joi');

const emailSchema = Joi.string().email().lowercase().trim().required();
const newPasswordSchema = Joi.string().min(10).max(72, 'utf8').required();

const validateRegistration = (req, res, next) => {
  const schema = Joi.object({
    username: Joi.string().min(3).max(50).alphanum().required(),
    email: emailSchema,
    password: newPasswordSchema
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  req.body = value;
  next();
};

const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email: emailSchema,
    password: Joi.string().required()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  req.body = value;
  next();
};

const validateGameSession = (req, res, next) => {
  const schema = Joi.object({
    submissionId: Joi.string().guid({ version: 'uuidv4' }).required(),
    score: Joi.number().integer().min(0).max(10000000).required(),
    levelReached: Joi.number().integer().min(1).max(6).required(),
    wpm: Joi.number().min(0).max(400).required(),
    wpmVersion: Joi.number().valid(1, 2).default(1),
    accuracy: Joi.number().min(0).max(100).required(),
    wordsTyped: Joi.number().min(0).max(10000000).required(),
    durationSeconds: Joi.number().min(0).max(10000000).required(),
    gameMode: Joi.string().valid('normal', 'boss_battle', 'practice').default('normal'),
    gameStats: Joi.object({
      enemiesDefeated: Joi.number().min(0).default(0),
      bossesDefeated: Joi.number().min(0).default(0),
      relicsCollected: Joi.number().integer().min(0).max(6).default(0),
      alliesHelped: Joi.number().min(0).default(0),
      livesLost: Joi.number().min(0).default(0)
    }).optional()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  req.body = value;
  next();
};

const validateProfileUpdate = (req, res, next) => {
  const schema = Joi.object({
    username: Joi.string().min(3).max(50).alphanum().optional()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  req.body = value;
  next();
};

module.exports = {
  emailSchema,
  newPasswordSchema,
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
  validateGameSession
};

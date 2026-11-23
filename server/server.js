require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/database');
const { generalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const { purgeDeletedAccounts } = require('./services/accountCleanup');

const authRoutes = require('./routes/auth');
const gameRoutes = require('./routes/games');
const leaderboardRoutes = require('./routes/leaderboard');
const rankedRoutes = require('./routes/ranked');

const app = express();

// Connect to MongoDB
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-with-')) {
  throw new Error('JWT_SECRET must be a unique random value of at least 32 characters');
}
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

// Security middleware
app.use(helmet());
const allowedOrigins = [
  ...(process.env.NODE_ENV === 'production' ? [] : [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:3001'
  ]),
  ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : [])
];
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use('/api', (req, res, next) => {
  const origin = req.get('Origin');
  if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
      && !allowedOrigins.includes(origin) && origin !== `${req.protocol}://${req.get('Host')}`) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  next();
});

app.get('/api/health', (req, res) => {
  const connected = require('mongoose').connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'OK' : 'UNAVAILABLE',
    message: 'TypeSlayer API is running!',
    timestamp: new Date().toISOString()
  });
});

app.use('/api', generalLimiter, express.json({ limit: '32kb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/ranked', rankedRoutes);

// The dev client runs through Vite. A same-origin production server needs the built client.
const clientDist = path.join(__dirname, '../client/dist');
const indexPath = path.join(clientDist, 'index.html');
if (process.env.SERVE_CLIENT !== 'false') {
  const hasClient = fs.existsSync(indexPath);
  if (!hasClient && process.env.NODE_ENV === 'production') throw new Error('Build the client before starting production');
  if (hasClient) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/') || path.extname(req.path) || !req.accepts('html')) return next();
      return res.sendFile(indexPath);
    });
  }
}

app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found' }));

// Error handling middleware (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => app.listen(PORT, () => {
  const purge = () => purgeDeletedAccounts().catch(() => console.error('Deferred account cleanup failed'));
  void purge();
  setInterval(purge, 60 * 60 * 1000).unref();
  console.log(`🚀 TypeSlayer server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🎮 Game client: http://localhost:${PORT}`);
}));

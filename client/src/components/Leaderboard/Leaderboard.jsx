import { useState, useEffect } from 'react';
import axios from 'axios';
import './Leaderboard.css';

const Leaderboard = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState('scores');
  const [timeframe, setTimeframe] = useState('all');
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = { timeframe: activeTab === 'levels' ? 'all' : timeframe, limit: 10 };
    setLoading(true);
    setError('');
    axios.get('/leaderboard/top-' + activeTab, { params, signal: controller.signal })
      .then(({ data }) => setLeaderboardData(data.leaderboard))
      .catch(() => { if (!controller.signal.aborted) setError('Failed to load rankings'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [activeTab, timeframe, retry]);

  const tabs = [
    { id: 'scores', label: 'Top Scores', icon: '' },
    { id: 'wpm', label: 'Fastest WPM', icon: '' },
    { id: 'levels', label: 'Highest Levels', icon: '⭐' }
  ];

  const timeframes = [
    { id: 'all', label: 'All Time' },
    { id: 'monthly', label: 'This Month' },
    { id: 'weekly', label: 'This Week' },
    { id: 'daily', label: 'Today' }
  ];

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1: return '1';
      case 2: return '2';
      case 3: return '3';
      default: return `#${rank}`;
    }
  };

  const formatValue = (entry) => {
    switch (activeTab) {
      case 'scores':
        return `${entry.score.toLocaleString()} pts`;
      case 'wpm':
        return `${entry.wpm} WPM`;
      case 'levels':
        return `Level ${entry.level}`;
      default:
        return entry.score;
    }
  };

  const getSubInfo = (entry) => {
    switch (activeTab) {
      case 'scores':
        return `Level ${entry.level} • ${entry.wpm} WPM`;
      case 'wpm':
        return `${entry.accuracy}% accuracy • ${entry.score} pts`;
      case 'levels':
        return `${entry.score} pts • ${entry.wpm} WPM`;
      default:
        return '';
    }
  };

  return (
    <div className="leaderboard-modal">
      <div className="leaderboard-container">
        <button className="close-btn" onClick={onClose}>×</button>
        
        <div className="leaderboard-header">
          <h2 className="leaderboard-title"> Hall of Champions</h2>
          <p className="leaderboard-subtitle">Server-timed ranked road trials</p>
        </div>

        <div className="leaderboard-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab !== 'levels' && (
          <div className="timeframe-selector">
            {timeframes.map(tf => (
              <button
                key={tf.id}
                className={`timeframe-btn ${timeframe === tf.id ? 'active' : ''}`}
                onClick={() => setTimeframe(tf.id)}
              >
                {tf.label}
              </button>
            ))}
          </div>
        )}

        <div className="leaderboard-content">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading champions...</p>
            </div>
          ) : error ? (
            <div className="error-state">
              <p>{error}</p>
              <button onClick={() => setRetry(retry + 1)} className="retry-btn">
                Try Again
              </button>
            </div>
          ) : leaderboardData.length === 0 ? (
            <div className="empty-state">
              <p>No champions yet. Be the first!</p>
            </div>
          ) : (
            <div className="leaderboard-list">
              {leaderboardData.map((entry, index) => (
                <div 
                  key={`${entry.username}-${index}`}
                  className={`leaderboard-entry ${index < 3 ? 'podium' : ''}`}
                >
                  <div className="rank-badge">
                    {getRankIcon(entry.rank || index + 1)}
                  </div>
                  
                  <div className="player-info">
                    <div className="player-name">{entry.username}</div>
                    <div className="player-details">{getSubInfo(entry)}</div>
                  </div>
                  
                  <div className="player-score">
                    <div className="score-value">{formatValue(entry)}</div>
                    {entry.createdAt && (
                      <div className="score-date">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;

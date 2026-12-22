import React, { useState } from 'react';
import { motion } from 'framer-motion';

const DailyPrep = () => {
  const [preMarketChecklist, setPreMarketChecklist] = useState([
    { id: 1, item: 'Review overnight market news and events', completed: false },
    { id: 2, item: 'Check key support/resistance levels', completed: false },
    { id: 3, item: 'Verify economic calendar events', completed: false },
    { id: 4, item: 'Confirm trading plan and strategy', completed: false },
    { id: 5, item: 'Set risk per trade and daily loss limit', completed: false },
    { id: 6, item: 'Prepare trade journal entries', completed: false },
    { id: 7, item: 'Check open positions and exposure', completed: false },
    { id: 8, item: 'Set alert levels for entry and exit', completed: false }
  ]);

  const [focusArea, setFocusArea] = useState('market-overview');

  const handleToggle = (id) => {
    setPreMarketChecklist(prev =>
      prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
    );
  };

  const allCompleted = preMarketChecklist.every(t => t.completed);

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0', margin: '0 0 24px 0' }}>
          📋 Pre-Market Prep
        </h1>

        {/* Focus Area Tabs */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', background: '#1a1817', borderRadius: '12px', padding: '8px' }}>
          <button
            style={{
              padding: '10px 16px', border: 'none', borderRadius: '8px',
              fontSize: '0.85rem', fontWeight: 500, color: focusArea === 'market-overview' ? '#c9a84c' : '#7a7a7a',
              background: focusArea === 'market-overview' ? 'rgba(201,168,76,0.1)' : 'transparent',
              cursor: 'pointer', transition: 'all 0.2s'
            }}
            onClick={() => setFocusArea('market-overview')}
          >
            Market Overview
          </button>
          <button
            style={{
              padding: '10px 16px', border: 'none', borderRadius: '8px',
              fontSize: '0.85rem', fontWeight: 500, color: focusArea === 'watchlist' ? '#c9a84c' : '#7a7a7a',
              background: focusArea === 'watchlist' ? 'rgba(201,168,76,0.1)' : 'transparent',
              cursor: 'pointer', transition: 'all 0.2s'
            }}
            onClick={() => setFocusArea('watchlist')}
          >
            Watchlist
          </button>
          <button
            style={{
              padding: '10px 16px', border: 'none', borderRadius: '8px',
              fontSize: '0.85rem', fontWeight: 500, color: focusArea === 'risk' ? '#c9a84c' : '#7a7a7a',
              background: focusArea === 'risk' ? 'rgba(201,168,76,0.1)' : 'transparent',
              cursor: 'pointer', transition: 'all 0.2s'
            }}
            onClick={() => setFocusArea('risk')}
          >
            Risk Check
          </button>
        </div>

        {/* Market Overview Section */}
        {focusArea === 'market-overview' && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Market Overview</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {preMarketChecklist.map(item => (
                <li key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <motion.input
                    checked={item.completed}
                    onChange={e => handleToggle(item.id)}
                    style={{ width: '16px', height: '16px', accentColor: '#c9a84c', cursor: 'pointer' }}
                  />
                  <span style={{ color: item.completed ? '#7a7a7a' : '#f0f0f0', textDecoration: item.completed ? 'line-through' : 'none' }}>
                    {item.item}
                  </span>
                </li>
              ))}
            </ul>
            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.02)' }}>
              <span style={{ color: '#7a7a7a' }}>All checklists complete</span>
              <span style={{ color: allCompleted ? '#28c849' : '#e03e3e', fontWeight: 'bold', marginLeft: '8px' }}>{allCompleted ? '✓' : '✗'}</span>
            </div>
          </div>
        )}

        {/* Watchlist Section */}
        {focusArea === 'watchlist' && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Watchlist</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
              {['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'BTCUSD', 'AAPL', 'MSFT', 'TSLA'].map(symbol => (
                <div key={symbol} style={{
                  background: '#12110f', borderRadius: '12px', padding: '20px', textAlign: 'center',
                  transition: 'background 0.2s', border: '1px solid rgba(255,255,255,0.03)'
                }}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f0f0f0', marginBottom: '8px' }}>{symbol}</div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.8rem' }}>
                    <span style={{ color: '#c9a84c' }}>▲</span> +1.2%
                    <span style={{ color: '#7a7a7a', marginLeft: '8px' }}>|</span>
                    <span style={{ color: '#e03e3e' }}>▼</span> -0.8%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Risk Section */}
        {focusArea === 'risk' && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Risk Check</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              <div>
                <label style={{ color: '#7a7a7a', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Daily Loss Limit</label>
                <div style={{ background: '#12110f', borderRadius: '8px', padding: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#e03e3e', fontWeight: '600' }}>$500 used of $2,000</div>
                  <div style={{ marginTop: '4px', color: '#7a7a7a', fontSize: '0.7rem' }}>12% of daily limit</div>
                </div>
              </div>
              <div>
                <label style={{ color: '#7a7a7a', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Max Position Size</label>
                <div style={{ background: '#12110f', borderRadius: '8px', padding: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#28c849', fontWeight: '600' }}>$50,000 max</div>
                  <div style={{ marginTop: '4px', color: '#7a7a7a', fontSize: '0.7rem' }}>5% of account</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Quick Actions</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            <button
              style={{
                background: 'none', border: '1px solid rgba(255,255,255,0.05)', color: '#7a7a7a',
                padding: '12px', borderRadius: '10px', cursor: 'pointer', fontSize: '0.85rem', transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(201,168,76,0.1)'}
              onMouseLeave={(e) => e.target.style.background = 'none'}
            >
              Review Trade Setups
            </button>
            <button
              style={{
                background: 'none', border: '1px solid rgba(255,255,255,0.05)', color: '#7a7a7a',
                padding: '12px', borderRadius: '10px', cursor: 'pointer', fontSize: '0.85rem', transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(201,168,76,0.1)'}
              onMouseLeave={(e) => e.target.style.background = 'none'}
            >
              Update Journal
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default DailyPrep;
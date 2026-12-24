import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AICoach = ({ trades = [], playbooks = [] }) => {
  const [coachTabs, setCoachTabs] = useState('insights'); // insights, patterns, recommendations
  const [loading, setLoading] = useState(true);
  const [aiSuggestions, setAISuggestions] = useState([]);

  // Calculate metrics from trades
  const metrics = useMemo(() => {
    const total = trades.length;
    if (total === 0) return { winRate: 0, totalPnL: 0, profitFactor: 0, expectancy: 0, maxDrawdown: 0, trades: 0 };

    const wins = trades.filter(t => t.profitLoss > 0);
    const losses = trades.filter(t => t.profitLoss < 0);
    const grossProfit = wins.reduce((sum, t) => sum + t.profitLoss, 0);
    const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.profitLoss, 0));
    const winRate = (wins.length / total) * 100;
    const profitFactor = grossLoss === 0 ? grossProfit.toFixed(2) : (grossProfit / grossLoss).toFixed(2);
    const expectancy = (grossProfit - grossLoss) / total;

    // Calculate max drawdown
    const sortedTrades = [...trades].sort((a, b) => new Date(a.entryTime) - new Date(b.entryTime));
    let cumulative = 0, peak = 0, maxDrawdown = 0;
    sortedTrades.forEach(t => {
      cumulative += t.profitLoss;
      if (cumulative > peak) peak = cumulative;
      const drawdown = peak === 0 ? 0 : ((peak - cumulative) / peak) * 100;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    });

    return {
      winRate: winRate.toFixed(1),
      totalPnL: (grossProfit - grossLoss).toFixed(2),
      profitFactor: profitFactor,
      expectancy: expectancy.toFixed(2),
      maxDrawdown: maxDrawdown.toFixed(2),
      trades: total
    };
  }, [trades]);

  // Generate AI suggestions based on trade patterns
  useEffect(() => {
    setLoading(true);

    // Analyze trade patterns
    const suggestions = [];

    // Win rate analysis
    const winRate = metrics.winRate * 1;
    if (winRate < 40) {
      suggestions.push({
        id: 1,
        title: 'Low Win Rate Detected',
        message: `Your win rate is ${metrics.winRate}%. Consider reviewing your entry strategy and risk-to-reward ratio.`,
        priority: 'high',
        category: 'performance'
      });
    } else if (winRate > 60) {
      suggestions.push({
        id: 2,
        title: 'Strong Win Rate',
        message: `Your win rate of ${metrics.winRate}% is excellent! Focus on position sizing to maximize profits.`,
        priority: 'positive',
        category: 'performance'
      });
    }

    // Risk analysis
    if (metrics.profitFactor && parseFloat(metrics.profitFactor) < 1.5) {
      suggestions.push({
        id: 3,
        title: 'Profit Factor Below 1.5',
        message: `Your profit factor is ${metrics.profitFactor}. Ensure your average win exceeds your average loss significantly.`,
        priority: 'high',
        category: 'risk'
      });
    }

    // Drawdown analysis
    if (metrics.maxDrawdown && parseFloat(metrics.maxDrawdown) > 20) {
      suggestions.push({
        id: 4,
        title: 'High Max Drawdown',
        message: `Your max drawdown is ${metrics.maxDrawdown}%. Consider tighter stop-losses and position sizing.`,
        priority: 'high',
        category: 'risk'
      });
    }

    // R-multiple analysis
    const rMultiples = trades.map(t => t.riskReward || 0);
    const avgRMultiple = rMultiples.reduce((sum, r) => sum + r, 0) / rMultiples.length;
    if (avgRMultiple && parseFloat(avgRMultiple) < 1) {
      suggestions.push({
        id: 5,
        title: 'Average R-Multiple Below 1R',
        message: `Your average R-multiple is ${avgRMultiple.toFixed(2)}R. Focus on trades with 1R+ risk-reward ratio.`,
        priority: 'high',
        category: 'strategy'
      });
    }

    setAISuggestions(suggestions);
    setLoading(false);
  }, [metrics, trades]);

  // Category-specific insights
  const insights = useMemo(() => {
    const result = [];

    // Trading session analysis
    const sessions = { LONG: 0, SHORT: 0, ASIAN: 0, LONDON: 0, NEWYORK: 0 };
    const sessionPnL = { LONG: 0, SHORT: 0, ASIAN: 0, LONDON: 0, NEWYORK: 0 };
    trades.forEach(t => {
      const session = t.session || 'ASIAN';
      const direction = t.direction || 'LONG';
      if (sessions[direction] !== undefined) sessions[direction]++;
      if (sessionPnL[direction] !== undefined) sessionPnL[direction] += (t.profitLoss || 0);
      if (sessions[session] !== undefined) sessions[session]++;
      if (sessionPnL[session] !== undefined) sessionPnL[session] += (t.profitLoss || 0);
    });

    result.push({
      title: 'Session Performance',
      data: [
        { name: 'Asian', pnl: sessionPnL.ASIAN || 0, trades: sessions.ASIAN || 0 },
        { name: 'London', pnl: sessionPnL.LONDON || 0, trades: sessions.LONDON || 0 },
        { name: 'New York', pnl: sessionPnL.NEWYORK || 0, trades: sessions.NEWYORK || 0 }
      ]
    });

    // Direction analysis
    result.push({
      title: 'Long vs Short',
      data: [
        { name: 'Long', pnl: trades.filter(t => t.direction === 'LONG').reduce((s, t) => s + (t.profitLoss || 0), 0), count: trades.filter(t => t.direction === 'LONG').length },
        { name: 'Short', pnl: trades.filter(t => t.direction === 'SHORT').reduce((s, t) => s + (t.profitLoss || 0), 0), count: trades.filter(t => t.direction === 'SHORT').length }
      ]
    });

    // Time of day analysis (simplified)
    result.push({
      title: 'Trade Distribution',
      data: trades.slice(0, 50).map((t, i) => ({
        hour: new Date(t.entryTime).getHours(),
        pnl: t.profitLoss || 0,
        direction: t.direction
      }))
    });

    return result;
  }, [trades]);

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0' }}>
            🤖 AI Trading Coach
          </h1>
          <p style={{ color: '#7a7a7a', margin: '8px 0 0 0', fontSize: '0.9rem' }}>
            Personalized insights and recommendations based on your trading data
          </p>
        </div>

        {/* Loading State */}
        {loading && !aiSuggestions.length && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', textAlign: 'center', color: '#7a7a7a' }}>
            <div style={{ fontSize: '2rem', marginBottom: '16px' }}>🔍</div>
            <p>Analyzing your trading patterns...</p>
          </div>
        )}

        {/* AI Suggestions */}
        {aiSuggestions.length > 0 && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: '#c9a84c', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
              AI Insights ({aiSuggestions.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {aiSuggestions.map((suggestion, i) => (
                <div key={suggestion.id} style={{
                  background: suggestion.priority === 'high' ? 'rgba(224,62,62,0.1)' : 'rgba(40,200,73,0.1)',
                  border: suggestion.priority === 'high' ? '1px solid rgba(224,62,62,0.2)' : '1px solid rgba(40,200,73,0.1)',
                  borderRadius: '12px',
                  padding: '20px',
                  transition: 'all 0.3s'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: suggestion.priority === 'high' ? '#e03e3e' : '#28c849', flexShrink: '0' }} />
                    <span style={{ color: suggestion.priority === 'high' ? '#e03e3e' : '#28c849', fontWeight: '600' }}>
                      {suggestion.priority === 'high' ? '⚠' : '✓'}
                    </span>
                    <span style={{ color: '#f0f0f0', fontSize: '0.85rem' }}>{suggestion.title}</span>
                  </div>
                  <p style={{ color: '#7a7a7a', fontSize: '0.85rem', lineHeight: '1.4' }}>
                    {suggestion.message}
                  </p>
                  <div style={{ marginTop: '8px', fontSize: '0.7rem', color: '#7a7a7a' }}>
                    Category: {suggestion.category}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Insights Tabs */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '20px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <button
              style={{
                padding: '10px 16px', border: 'none', borderRadius: '8px',
                fontSize: '0.85rem', fontWeight: 500, color: coachTabs === 'insights' ? '#c9a84c' : '#7a7a7a',
                background: coachTabs === 'insights' ? 'rgba(201,168,76,0.1)' : 'transparent',
                cursor: 'pointer', transition: 'all 0.2s'
              }}
              onClick={() => setCoachTabs('insights')}
            >
              Insights
            </button>
            <button
              style={{
                padding: '10px 16px', border: 'none', borderRadius: '8px',
                fontSize: '0.85rem', fontWeight: 500, color: coachTabs === 'patterns' ? '#c9a84c' : '#7a7a7a',
                background: coachTabs === 'patterns' ? 'rgba(201,168,76,0.1)' : 'transparent',
                cursor: 'pointer', transition: 'all 0.2s'
              }}
              onClick={() => setCoachTabs('patterns')}
            >
              Patterns
            </button>
            <button
              style={{
                padding: '10px 16px', border: 'none', borderRadius: '8px',
                fontSize: '0.85rem', fontWeight: 500, color: coachTabs === 'recommendations' ? '#c9a84c' : '#7a7a7a',
                background: coachTabs === 'recommendations' ? 'rgba(201,168,76,0.1)' : 'transparent',
                cursor: 'pointer', transition: 'all 0.2s'
              }}
              onClick={() => setCoachTabs('recommendations')}
            >
              Recommendations
            </button>
          </div>
        </div>

        {/* Insights Content */}
        {coachTabs === 'insights' && aiSuggestions.length === 0 && insights.length > 0 && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
              Trading Insights
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px' }}>
              {insights.map((insight, i) => (
                <div key={i} style={{ background: '#12110f', borderRadius: '12px', padding: '16px' }}>
                  <h4 style={{ color: '#c9a84c', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                    {insight.title}
                  </h4>
                  <p style={{ color: '#7a7a7a', fontSize: '0.8rem', lineHeight: '1.4' }}>
                    {insight.data ? (
                      <pre style={{ color: '#7a7a7a', fontSize: '0.7rem', background: '#12110f', padding: '8px', borderRadius: '6px', overflow: 'auto' }}>
                        {JSON.stringify(insight.data, null, 2).substring(0, 500)}
                      </pre>
                    ) : (
                      <p style={{ color: '#7a7a7a' }}>{/* placeholder */}</p>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Patterns Content */}
        {coachTabs === 'patterns' && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
              Trading Patterns
            </h3>
            <p style={{ color: '#7a7a7a', fontSize: '0.8rem', lineHeight: '1.6' }}>
              Analysis of your trade patterns and behaviors is available once sufficient trade data has been logged. The AI coach will identify:
            </p>
            <ul style={{ margin: '16px 0 0 0', padding: '0 0 0 16px', color: '#7a7a7a', fontSize: '0.8rem' }}>
              <li>Optimal trading times and sessions</li>
              <li>Most profitable instrument combinations</li>
              <li>Risk management patterns</li>
              <li>Win/loss streak analysis</li>
            </ul>
          </div>
        )}

        {/* Recommendations Content */}
        {coachTabs === 'recommendations' && (
          <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px' }}>
            <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
              Personalized Recommendations
            </h3>
            <p style={{ color: '#7a7a7a', fontSize: '0.8rem', lineHeight: '1.6' }}>
              Based on your trading history, here are key recommendations:
            </p>
            <ul style={{ margin: '16px 0 0 0', padding: '0 0 0 16px', color: '#7a7a7a', fontSize: '0.8rem' }}>
              <li>Focus on trades with 2R+ risk-reward ratio</li>
              <li>Avoid trading during high-impact news events</li>
              <li>Maintain a 1:3 risk-to-reward ratio for consistent profitability</li>
              <li>Review and journal every trade immediately after execution</li>
            </ul>
            <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.02)' }}>
              <button
                style={{
                  background: '#c9a84c', color: '#0d0d0d', border: 'none', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#a88a3e'}
                onMouseLeave={(e) => e.target.style.background = '#c9a84c'}
              >
                Apply Recommendations
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AICoach;
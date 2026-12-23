import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getToken } from '../auth/authService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (value, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(value || 0);
};

const ChallengeSettings = ({ trades = [], selectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localAccountId, setLocalAccountId] = useState(selectedAccountId);

  const fetchAccounts = async () => {
    try {
      const res = await fetch(`${API}/prop-accounts`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
        if (data.length > 0 && !localAccountId) {
          setLocalAccountId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch prop accounts:', err);
    }
  };

  const fetchMetrics = async (accountId) => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/prop-accounts/${accountId}/metrics`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed to fetch metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (localAccountId) {
      fetchMetrics(localAccountId);
    }
  }, [localAccountId]);

  useEffect(() => {
    if (selectedAccountId && selectedAccountId !== localAccountId) {
      setLocalAccountId(selectedAccountId);
    }
  }, [selectedAccountId]);

  const m = metrics;
  const account = m?.account;

  if (!m && !loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#7a7a7a' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚙️</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#f0f0f0' }}>Challenge Settings</h2>
        <p style={{ margin: '0 0 24px 0' }}>Select a prop firm account to view and modify challenge settings</p>
      </div>
    );
  }

  // Calculate challenge metrics from trades
  const challengeMetrics = useMemo(() => {
    if (!m || !m.account || !trades.length) return null;

    const accountTrades = trades.filter(t => t.propAccountId === m.account.id);
    const closedTrades = accountTrades.filter(t => t.status === 'CLOSED');

    const grossProfit = closedTrades.reduce((sum, t) => {
      const pnl = parseFloat(t.profitLoss || 0);
      return pnl > 0 ? sum + pnl : sum;
    }, 0);

    const grossLoss = closedTrades.reduce((sum, t) => {
      const pnl = parseFloat(t.profitLoss || 0);
      return pnl < 0 ? sum + Math.abs(pnl) : sum;
    }, 0);

    const totalTrades = closedTrades.length;
    const winningTrades = closedTrades.filter(t => parseFloat(t.profitLoss || 0) > 0).length;
    const losingTrades = closedTrades.filter(t => parseFloat(t.profitLoss || 0) < 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    const profitFactor = grossLoss === 0 ? 0 : grossProfit / grossLoss;
    const avgWin = winningTrades > 0 ? grossProfit / winningTrades : 0;
    const avgLoss = losingTrades > 0 ? grossLoss / losingTrades : 0;

    return {
      grossProfit,
      grossLoss,
      totalTrades,
      winningTrades,
      losingTrades,
      winRate,
      profitFactor,
      avgWin,
      avgLoss
    };
  }, [m, trades]);

  return (
    <motion.div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 700, color: '#f0f0f0' }}>
            Challenge Settings
          </h1>
          <p style={{ margin: 0, color: '#7a7a7a', fontSize: '0.9rem' }}>
            Configure prop firm challenge parameters and rules
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {accounts.length > 1 && (
            <select
              value={localAccountId}
              onChange={(e) => setLocalAccountId(e.target.value)}
              style={{
                background: '#12110f',
                border: '1px solid rgba(255,255,255,0.04)',
                color: '#f0f0f0',
                padding: '12px 16px',
                borderRadius: '12px',
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.propFirmName} - {acc.accountName} ({acc.status})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      {m && (
        <motion.div style={{ background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '24px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
            Performance Summary
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Total Trades</div>
              <div style={{ color: '#f0f0f0', fontSize: '1.5rem', fontWeight: '600' }}>${m.totalTrades}</div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Win Rate</div>
              <div style={{ color: m.winRate >= 50 ? '#28c849' : '#e03e3e', fontSize: '1.5rem', fontWeight: '600' }}>{m.winRate.toFixed(1)}%</div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Profit Factor</div>
              <div style={{ color: '#f0f0f0', fontSize: '1.5rem', fontWeight: '600' }}>${m.profitFactor.toFixed(2)}</div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Avg Win</div>
              <div style={{ color: '#28c849', fontSize: '1.5rem', fontWeight: '600' }}>${fmt(m.avgWin)}</div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Challenge Rules Configuration */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{
          background: '#1a1817',
          border: '1px solid rgba(255,255,255,0.04)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
        }}
      >
        <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Challenge Rules
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          <div>
            <h4 style={{ margin: '0 0 16px 0', color: '#c9a84c', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Profit Target</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Target %</div>
                <input
                  type="number"
                  value={m?.account?.profitTargetPercent || 10}
                  style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                />
              </div>
              <div>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Allow Open Profits</div>
                <select
                  style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                >
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.02)' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Max Drawdown</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <select
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  >
                    <option value="percent">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>
                <div>
                  <input
                    type="number"
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Daily Loss Limit</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <select
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                    >
                      <option value="percent">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                    </select>
                  </div>
                  <div>
                    <input
                      type="number"
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 16px 0', color: '#e03e3e', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Daily Loss Rules</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Limit Type</div>
                <select
                  style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                >
                  <option value="percent">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Baseline</div>
                <select
                  style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                >
                  <option value="start_of_day_equity">Start of Day Equity</option>
                  <option value="start_of_day_balance">Start of Day Balance</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.02)' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Profit Split</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <input
                    type="number"
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  />
                </div>
                <div>
                  <select
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  >
                    <option value="80">80% Trader / 20% Firm</option>
                    <option value="70">70% Trader / 30% Firm</option>
                    <option value="60">60% Trader / 40% Firm</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
        <button
          style={{
            background: 'none', border: '1px solid rgba(255,255,255,0.05)', color: '#7a7a7a',
            padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = 'rgba(201,168,76,0.1)'}
          onMouseLeave={(e) => e.target.style.background = 'none'}
        >
          Cancel
        </button>
        <button
          style={{
            background: '#c9a84c', color: '#0d0d0d', border: 'none', padding: '14px 28px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', transition: 'background 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = '#a88a3e'}
          onMouseLeave={(e) => e.target.style.background = '#c9a84c'}
        >
          Save Settings
        </button>
      </div>
    </motion.div>
  );
};

const fmt = (v) => formatCurrency(v, /*account?.currency*/ 'USD');

export default ChallengeSettings;
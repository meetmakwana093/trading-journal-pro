import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (value, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value || 0);
};

const RiskDrawdown = ({ trades = [], selectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [snapshots, setSnapshots] = useState([]);
  const [localAccountId, setLocalAccountId] = useState(selectedAccountId);

  const fetchAccounts = async () => {
    try {
      const res = await fetch(`${API}/prop-accounts`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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

  const fetchSnapshots = async (accountId) => {
    try {
      const res = await fetch(`${API}/prop-accounts/${accountId}/snapshots`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data);
      }
    } catch (err) {
      console.error('Failed to fetch snapshots:', err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (localAccountId) {
      fetchMetrics(localAccountId);
      fetchSnapshots(localAccountId);
    }
  }, [localAccountId]);

  useEffect(() => {
    if (selectedAccountId && selectedAccountId !== localAccountId) {
      setLocalAccountId(selectedAccountId);
    }
  }, [selectedAccountId]);

  if (!metrics && !loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📉</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Risk & Drawdown Analysis</h2>
        <p style={{ margin: '0 0 24px 0' }}>Select a prop firm account to view detailed risk metrics</p>
      </div>
    );
  }

  const m = metrics;
  const dd = m?.maxDrawdown;
  const dl = m?.dailyLoss;

  // Prepare drawdown chart data from snapshots
  const drawdownChartData = useMemo(() => {
    return snapshots.map((s, i) => ({
      date: s.date,
      equity: s.endEquity || s.startEquity,
      highWatermark: s.highWatermark,
      drawdown: s.highWatermark - (s.endEquity || s.startEquity),
      drawdownPercent: s.highWatermark > 0 ? ((s.highWatermark - (s.endEquity || s.startEquity)) / s.highWatermark) * 100 : 0
    }));
  }, [snapshots]);

  // Prepare daily loss chart data
  const dailyLossChartData = useMemo(() => {
    return snapshots.map(s => ({
      date: s.date,
      dailyNetPnl: s.dailyNetPnl,
      dailyLossLimit: dl?.limit || 0,
      utilization: dl?.limit > 0 ? (Math.abs(Math.min(0, s.dailyNetPnl)) / dl.limit) * 100 : 0
    }));
  }, [snapshots, dl]);

  const getSeverityColor = (percentage) => {
    if (percentage >= 90) return '#FF3333';
    if (percentage >= 70) return '#FF8800';
    if (percentage >= 50) return '#F2994A';
    return '#00FF88';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #8B5CF6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Risk & Drawdown
          </h1>
          <p style={{ margin: 0, color: '#9B9A97', fontSize: '0.9rem' }}>
            Monitor drawdown limits, daily loss exposure, and risk thresholds
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {accounts.length > 1 && (
            <select
              value={localAccountId}
              onChange={(e) => setLocalAccountId(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#FFF',
                padding: '10px 16px',
                borderRadius: '8px',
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

      {/* Key Risk Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {/* Max Drawdown Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: dd?.breached ? 'rgba(13,17,28,0.95)' : 'rgba(13,17,28,0.95)',
            border: dd?.breached ? '1px solid rgba(255,51,51,0.3)' : '1px solid rgba(139,92,246,0.2)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: dd?.breached ? '0 4px 24px rgba(255,51,51,0.1)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Maximum Overall Drawdown
            </h3>
            <span style={{
              background: dd?.breached ? 'rgba(255,51,51,0.2)' : 'rgba(139,92,246,0.1)',
              color: dd?.breached ? '#FF3333' : '#8B5CF6',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {dd?.breached ? 'BREACHED ⚠️' : `${dd?.type?.replace('_', ' ').toUpperCase() || 'STATIC'}`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Current Drawdown</div>
              <div style={{ color: '#FF3333', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.currentDrawdown || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Max Loss Threshold</div>
              <div style={{ color: '#8B5CF6', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.maxLossThreshold || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining Allowance</div>
              <div style={{ color: (dd?.remainingAllowance || 0) >= 0 ? '#00FF88' : '#FF3333', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.remainingAllowance || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'rgba(255,255,255,0.6)' }}>Drawdown Usage</span>
              <span style={{ color: getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100), fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100).toFixed(1)}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: `linear-gradient(90deg, ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}, ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}CC)`,
                  borderRadius: '5px',
                  boxShadow: `0 0 10px ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}80`
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', fontSize: '0.75rem', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>High Watermark</span>
              <span style={{ color: '#FFF', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.highWatermark || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Limit</span>
              <span style={{ color: '#8B5CF6', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.limit || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Reference</span>
              <span style={{ color: '#FFF', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                {dd?.trailingReference || 'equity'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Current Equity</span>
              <span style={{ color: '#3b82f6', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.currentEquity || 0)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Daily Loss Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: dl?.breached ? 'rgba(13,17,28,0.95)' : 'rgba(13,17,28,0.95)',
            border: dl?.breached ? '1px solid rgba(255,51,51,0.3)' : '1px solid rgba(255,51,51,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: dl?.breached ? '0 4px 24px rgba(255,51,51,0.1)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Daily Loss Limit
            </h3>
            <span style={{
              background: dl?.breached ? 'rgba(255,51,51,0.2)' : 'rgba(255,51,51,0.1)',
              color: dl?.breached ? '#FF3333' : '#FF5555',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {dl?.breached ? 'BREACHED ⚠️' : `${dl?.utilizationPercent?.toFixed(1) || 0}% Used`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Daily Limit</div>
              <div style={{ color: '#FF5555', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.limit || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Used Today</div>
              <div style={{ color: '#FF3333', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.used || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining</div>
              <div style={{ color: '#00FF88', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.remaining || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'rgba(255,255,255,0.6)' }}>Daily Loss Utilization</span>
              <span style={{ color: getSeverityColor(dl?.utilizationPercent || 0), fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {dl?.utilizationPercent?.toFixed(1) || 0}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(dl?.utilizationPercent || 0, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: `linear-gradient(90deg, ${getSeverityColor(dl?.utilizationPercent || 0)}, ${getSeverityColor(dl?.utilizationPercent || 0)}CC)`,
                  borderRadius: '5px',
                  boxShadow: `0 0 10px ${getSeverityColor(dl?.utilizationPercent || 0)}80`
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', fontSize: '0.75rem', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Realized P&L</span>
              <span style={{ color: (dl?.realizedPnl || 0) >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {dl?.realizedPnl >= 0 ? '+' : ''}{formatCurrency(dl?.realizedPnl || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Floating P&L</span>
              <span style={{ color: (dl?.floatingPnl || 0) >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {dl?.floatingPnl >= 0 ? '+' : ''}{formatCurrency(dl?.floatingPnl || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Commissions</span>
              <span style={{ color: '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                -{formatCurrency(dl?.commissions || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Swaps</span>
              <span style={{ color: '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                -{formatCurrency(dl?.swaps || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Net P&L</span>
              <span style={{ color: (dl?.netPnl || 0) >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {dl?.netPnl >= 0 ? '+' : ''}{formatCurrency(dl?.netPnl || 0)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Profit Target Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(0,255,136,0.12)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Profit Target
            </h3>
            <span style={{
              background: m?.profitTarget?.targetCompleted ? 'rgba(0,255,136,0.2)' : 'rgba(0,255,136,0.1)',
              color: m?.profitTarget?.targetCompleted ? '#00FF88' : '#00FF88',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {m?.profitTarget?.targetCompleted ? 'TARGET REACHED ✓' : 'IN PROGRESS'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Target Amount</div>
              <div style={{ color: '#FFF', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.targetAmount || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Achieved Profit</div>
              <div style={{ color: (m?.profitTarget?.achievedProfit || 0) >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.achievedProfit || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining</div>
              <div style={{ color: '#FF3333', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.remainingTarget || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'rgba(255,255,255,0.6)' }}>Target Progress</span>
              <span style={{ color: '#00FF88', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {m?.profitTarget?.targetProgress?.toFixed(1) || 0}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(m?.profitTarget?.targetProgress || 0, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, #00FF88, #00CC6A)',
                  borderRadius: '5px',
                  boxShadow: '0 0 10px rgba(0,255,136,0.5)'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', fontSize: '0.75rem', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Target %</span>
              <span style={{ color: '#FFF', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {m?.account?.profitTargetPercent || 0}%
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Allow Open Profits</span>
              <span style={{ color: m?.profitTarget?.allowOpenProfitsForTarget ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {m?.profitTarget?.allowOpenProfitsForTarget ? 'YES' : 'NO'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Current Balance</span>
              <span style={{ color: '#3b82f6', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.currentBalance || 0)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Current Equity</span>
              <span style={{ color: '#3b82f6', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.currentEquity || 0)}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Drawdown Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(139,92,246,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Drawdown Over Time
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            {drawdownChartData.length > 0 ? (
              <AreaChart data={drawdownChartData}>
                <defs>
                  <linearGradient id="drawdownArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF3333" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#FF3333" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="equityArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00FF88" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#00FF88" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="hwArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
                <Tooltip
                  contentStyle={{ background: '#0D111C', border: '1px solid rgba(255,51,51,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                  formatter={(value, name) => [formatCurrency(value), name]}
                />
                <Area type="monotone" dataKey="highWatermark" stroke="#8B5CF6" strokeWidth={1} fill="url(#hwArea)" strokeDasharray="5 5" />
                <Area type="monotone" dataKey="equity" stroke="#00FF88" strokeWidth={2} fill="url(#equityArea)" />
                <Area type="monotone" dataKey="drawdown" stroke="#FF3333" strokeWidth={2} fill="url(#drawdownArea)" />
              </AreaChart>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6B7280' }}>
                No historical data available yet. Start trading to see drawdown chart.
              </div>
            )}
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: '16px', marginTop: '16px', fontSize: '0.7rem', color: '#9CA3AF' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: '#00FF88', borderRadius: '2px' }} />
              <span>Equity</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: '#8B5CF6', borderRadius: '2px', opacity: 0.5 }} />
              <span>High Watermark</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: '#FF3333', borderRadius: '2px' }} />
              <span>Drawdown</span>
            </div>
          </div>
        </motion.div>

        {/* Daily Loss Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,51,51,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Daily Loss Utilization
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            {dailyLossChartData.length > 0 ? (
              <BarChart data={dailyLossChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip
                  contentStyle={{ background: '#0D111C', border: '1px solid rgba(255,51,51,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                  formatter={(value, name) => {
                    if (name === 'utilization') return [`${value.toFixed(1)}%`, 'Utilization'];
                    if (name === 'dailyNetPnl') return [formatCurrency(value), 'Net P&L'];
                    return [value, name];
                  }}
                />
                <Bar dataKey="utilization" radius={[4, 4, 0, 0]}>
                  {dailyLossChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.utilization >= 90 ? '#FF3333' : entry.utilization >= 70 ? '#FF8800' : entry.utilization >= 50 ? '#F2994A' : '#00FF88'} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6B7280' }}>
                No daily loss data available yet.
              </div>
            )}
          </ResponsiveContainer>
          <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)', fontSize: '0.75rem' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Daily Loss Baseline: {dl?.baseline?.replace('_', ' ').toUpperCase()}</div>
            <div style={{ color: '#D1D5DB' }}>
              Daily reset at <strong style={{ color: '#FFF' }}>{m?.account?.dailyResetTime || '17:00'}</strong>
              in <strong style={{ color: '#FFF' }}>{m?.account?.timezone || 'UTC'}</strong> timezone.
              {dl?.includeFloatingInDailyLoss && ' Floating P&L is included in daily loss calculation.'}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Risk Configuration Details */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{
          background: 'rgba(13,17,28,0.95)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
        }}
      >
        <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Risk Configuration Details
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          <div>
            <h4 style={{ margin: '0 0 16px 0', color: '#8B5CF6', fontSize: '0.85rem', fontWeight: 600' }}>Max Drawdown Rules</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Calculation Method</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {dd?.type?.replace('_', ' ').toUpperCase() || 'STATIC'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Trailing Reference</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                  {dd?.trailingReference || 'equity'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Lock at Initial Balance</span>
                <span style={{ color: m?.account?.trailingLockAtInitial ? '#00FF88' : '#FF3333', fontWeight: 500 }}>
                  {m?.account?.trailingLockAtInitial ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Can Move Down</span>
                <span style={{ color: m?.account?.trailingCanMoveDown ? '#00FF88' : '#FF3333', fontWeight: 500 }}>
                  {m?.account?.trailingCanMoveDown ? 'YES' : 'NO'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Limit Type</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                  {m?.account?.maxDrawdownType || 'percent'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Limit Value</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.maxDrawdownValue || 0}{m?.account?.maxDrawdownType === 'percent' ? '%' : ''}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 16px 0', color: '#FF5555', fontSize: '0.85rem', fontWeight: 600' }}>Daily Loss Rules</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Limit Type</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                  {m?.account?.dailyLossType || 'percent'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Baseline</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {dl?.baseline?.replace('_', ' ').toUpperCase() || 'START OF DAY EQUITY'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Include Floating P&L</span>
                <span style={{ color: m?.account?.includeFloatingInDailyLoss ? '#00FF88' : '#FF3333', fontWeight: 500 }}>
                  {m?.account?.includeFloatingInDailyLoss ? 'YES' : 'NO'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Daily Reset Time</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.dailyResetTime || '17:00'} ({m?.account?.timezone || 'UTC'})
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Limit Value</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.dailyLossValue || 0}{m?.account?.dailyLossType === 'percent' ? '%' : ''}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 16px 0', color: '#00FF88', fontSize: '0.85rem', fontWeight: 600' }}>Profit Target Rules</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Target Percentage</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.profitTargetPercent || 0}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Allow Open Profits</span>
                <span style={{ color: m?.profitTarget?.allowOpenProfitsForTarget ? '#00FF88' : '#FF3333', fontWeight: 500 }}>
                  {m?.profitTarget?.allowOpenProfitsForTarget ? 'YES' : 'NO'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Challenge Phase</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.challengePhase || 'Phase 1'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Profit Split</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.profitSplitPercent || 80}% Trader / {100 - (m?.account?.profitSplitPercent || 80)}% Firm
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Min Trading Days</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.minTradingDays || 5}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>Max Trading Days</span>
                <span style={{ color: '#FFF', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                  {m?.account?.maxTradingDays || 'Unlimited'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default RiskDrawdown;
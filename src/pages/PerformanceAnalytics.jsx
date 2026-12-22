import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, AreaChart, Area, ResponsiveContainer, Cell,
  PieChart, Pie, Sector, RadialBarChart, RadialBar
} from 'recharts';

import { getToken } from '../auth/authService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (value, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(value || 0);
};

const formatPercent = (value, decimals = 2) => {
  const num = parseFloat(value) || 0;
  return `${num >= 0 ? '+' : ''}${num.toFixed(decimals)}%`;
};

const getStatusColor = (status) => {
  const colors = {
    'Phase 1': '#c9a84c',
    'Phase 2 / Verification': '#f2994a',
    'Funded Account': '#28c849',
    'Passed': '#28c849',
    'Failed': '#e03e3e',
    'Breached': '#e03e3e',
    'Archived': '#7a7a7a'
  };
  return colors[status] || '#7a7a7a';
};

const PerformanceAnalytics = ({ trades = [], selectedAccountId, onAccountChange }) => {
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
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#f0f0f0' }}>Performance Analytics</h2>
        <p style={{ margin: '0 0 24px 0' }}>Select a prop firm account to view detailed performance metrics</p>
      </div>
    );
  }

  // Calculate performance metrics from trades
  const performanceMetrics = useMemo(() => {
    if (!m) return null;

    const allTrades = trades || [];
    const totalPnl = m.totalRealizedPnl || 0;
    const totalFloating = m.totalFloatingPnl || 0;
    const winRate = trades.length > 0 ? ((trades.filter(t => t.profitLoss > 0).length / trades.length) * 100).toFixed(1) : 0;
    const profitFactor = m.profitFactor || 0;
    const expectancy = m.expectancy || 0;
    const maxDrawdown = m.maxDrawdown?.currentDrawdown || 0;
    const sharpeRatio = m.sharpeRatio || 0;

    return {
      totalPnl,
      totalFloating,
      winRate,
      profitFactor,
      expectancy,
      maxDrawdown,
      sharpeRatio
    };
  }, [m, trades]);

  // Monthly performance data from metrics or trades
  const monthlyData = useMemo(() => {
    if (m?.account?.monthlyPnl) {
      return m.account.monthlyPnl.map((item, i) => ({
        month: item.month || `M${i + 1}`,
        pnl: item.pnl || 0,
        trades: item.trades || 0,
        winRate: item.winRate || 0
      }));
    }
    // Fallback: calculate from trades by month
    const monthly = {};
    trades.forEach(t => {
      const month = new Date(t.entryTime || t.date).toLocaleString('en-US', { month: 'short' });
      if (!monthly[month]) monthly[month] = { pnl: 0, trades: 0, wins: 0 };
      monthly[month].pnl += parseFloat(t.profitLoss) || 0;
      monthly[month].trades += 1;
      if (t.profitLoss > 0) monthly[month].wins += 1;
    });
    return Object.entries(monthly).map(([month, data]) => ({
      month,
      pnl: data.pnl,
      trades: data.trades,
      winRate: data.wins / data.trades * 100
    }));
  }, [m, trades]);

  // Symbol performance from trades
  const symbolData = useMemo(() => {
    const acc = {};
    trades.forEach(t => {
      const symbol = t.symbol || 'Unknown';
      if (!acc[symbol]) acc[symbol] = { pnl: 0, trades: 0, wins: 0 };
      acc[symbol].pnl += parseFloat(t.profitLoss) || 0;
      acc[symbol].trades += 1;
      if (t.profitLoss > 0) acc[symbol].wins += 1;
    });
    return Object.keys(acc).map(symbol => ({
      symbol,
      pnl: parseFloat(acc[symbol].pnl.toFixed(2)),
      trades: acc[symbol].trades,
      winRate: parseFloat((acc[symbol].wins / acc[symbol].trades * 100).toFixed(1)),
      avgR: parseFloat((acc[symbol].pnl / acc[symbol].trades / 100).toFixed(2))
    })).sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  // Session performance
  const sessionData = useMemo(() => {
    const acc = { Asian: 0, London: 0, New York: 0 };
    trades.forEach(t => {
      const session = t.session || 'Asian';
      if (acc[session] !== undefined) acc[session] += parseFloat(t.profitLoss) || 0;
    });
    return [
      { session: 'Asian', pnl: acc.Asian, trades: trades.filter(t => t.session === 'Asian').length, winRate: 0 },
      { session: 'London', pnl: acc.London, trades: trades.filter(t => t.session === 'London').length, winRate: 0 },
      { session: 'New York', pnl: acc.NewYork, trades: trades.filter(t => t.session === 'New York').length, winRate: 0 },
    ];
  }, [trades]);

  // R-multiple distribution from trades
  const rMultipleData = useMemo(() => {
    const ranges = {
      '< -2R': 0, '-2R to -1R': 0, '-1R to 0': 0,
      '0 to 1R': 0, '1R to 2R': 0, '2R to 3R': 0, '> 3R': 0
    };
    trades.forEach(t => {
      const rr = t.riskReward || 0;
      if (rr < -2) ranges['< -2R'] += 1;
      else if (rr >= -2 && rr < -1) ranges['-2R to -1R'] += 1;
      else if (rr >= -1 && rr < 0) ranges['-1R to 0'] += 1;
      else if (rr >= 0 && rr < 1) ranges['0 to 1R'] += 1;
      else if (rr >= 1 && rr < 2) ranges['1R to 2R'] += 1;
      else if (rr >= 2 && rr < 3) ranges['2R to 3R'] += 1;
      else if (rr >= 3) ranges['> 3R'] += 1;
    });
    return Object.entries(ranges).map(([range, count]) => ({ range, count }));
  }, [trades]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 700, color: '#f0f0f0' }}>
            Performance Analytics
          </h1>
          <p style={{ margin: 0, color: '#7a7a7a', fontSize: '0.9rem' }}>
            Deep dive into trading performance, consistency, and edge analysis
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

      {/* Key Performance Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Net P&L</div>
          <div style={{ color: m.totalRealizedPnl >= 0 ? '#28c849' : '#e03e3e', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.totalRealizedPnl, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(40,200,73,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total Equity</div>
          <div style={{ color: '#3a9b9f', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.currentEquity, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(224,62,62,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Max Drawdown</div>
          <div style={{ color: '#e03e3e', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.maxDrawdown?.currentDrawdown || 0, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(40,200,73,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Profit Target</div>
          <div style={{ color: '#f2994a', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.profitTarget?.targetProgress?.toFixed(1) || 0}%
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(224,62,62,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Daily Loss Used</div>
          <div style={{ color: '#e03e3e', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.dailyLoss?.utilizationPercent?.toFixed(1) || 0}%
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(58,155,159,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Trading Days</div>
          <div style={{ color: '#f0f0f0', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.tradingDays?.actual || 0} / {m.tradingDays?.minimumRequired || 5}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 1: Monthly P&L & Symbol Performance */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        {/* Monthly P&L */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Monthly P&L
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <XAxis dataKey="month" stroke="#7a7a7a" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis stroke="#7a7a7a" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
              <Tooltip
                contentStyle={{ background: '#0d111c', border: '1px solid rgba(40,200,73,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                formatter={(value, name) => {
                  if (name === 'pnl') return [formatCurrency(value), 'P&L'];
                  if (name === 'trades') return [value, 'Trades'];
                  if (name === 'winRate') return [`${value}%`, 'Win Rate'];
                  return [value, name];
                }}
              />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {monthlyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? 'url(#monthlyGreen)' : 'url(#monthlyRed)'} />
                ))}
              </Bar>
              <defs>
                <linearGradient id="monthlyGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#28c849" stopOpacity={1} />
                  <stop offset="100%" stopColor="#1a7a4a" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="monthlyRed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e03e3e" stopOpacity={1} />
                  <stop offset="100%" stopColor="#a62e2e" stopOpacity={0.8} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Symbol Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Performance by Symbol
          </h3>
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px' }}>Symbol</th>
                  <th style={{ padding: '12px 16px' }}>Trades</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Net P&L</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Win Rate</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Avg R</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Expectancy</th>
                </tr>
              </thead>
              <tbody>
                {symbolData.map((s, i) => (
                  <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#f0f0f0' }}>{s.symbol}</td>
                    <td style={{ padding: '12px 16px', color: '#7a7a7a', fontFamily: 'JetBrains Mono, monospace' }}>{s.trades}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.pnl >= 0 ? '#28c849' : '#e03e3e', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.pnl >= 0 ? '+' : ''}${s.pnl}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.winRate >= 55 ? '#28c849' : s.winRate >= 50 ? '#f2994a' : '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.winRate}%
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.avgR >= 1 ? '#28c849' : s.avgR >= 0.5 ? '#f2994a' : '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.avgR}R
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#3a9b9f', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {((s.pnl / s.trades) / 100).toFixed(2)}R
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2: Session Performance & R-Multiple Distribution */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        {/* Session Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Performance by Session
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sessionData} layout="vertical" barSize={50}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" horizontal={false} />
              <XAxis stroke="#7a7a7a" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
              <YAxis dataKey="session" type="category" stroke="#f0f0f0" tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip
                contentStyle={{ background: '#0d111c', border: '1px solid rgba(58,155,159,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                formatter={(value, name) => {
                  if (name === 'pnl') return [formatCurrency(value), 'P&L'];
                  if (name === 'trades') return [value, 'Trades'];
                  if (name === 'winRate') return [`${value}%`, 'Win Rate'];
                  return [value, name];
                }}
              />
              <Bar dataKey="pnl" radius={[0, 4, 4, 0]}>
                {sessionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? 'url(#sessionGreen)' : 'url(#sessionRed)'} />
                ))}
              </Bar>
              <defs>
                <linearGradient id="sessionGreen" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#28c849" stopOpacity={1} />
                  <stop offset="100%" stopColor="#1a7a4a" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="sessionRed" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#e03e3e" stopOpacity={1} />
                  <stop offset="100%" stopColor="#a62e2e" stopOpacity={0.8} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>

          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            {sessionData.map((s, i) => (
              <div key={i} style={{ textAlign: 'center', background: 'rgba(26,24,23,0.3)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>{s.session}</div>
                <div style={{ color: s.pnl >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                  {formatCurrency(s.pnl).replace('$', '')}
                </div>
                <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginTop: '2px' }}>
                  {s.trades} trades • {s.winRate}% WR
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* R-Multiple Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            R-Multiple Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={rMultipleData} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <XAxis dataKey="range" stroke="#7a7a7a" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis stroke="#7a7a7a" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0d111c', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.8rem' }}
                formatter={(value, name) => [value, 'Trades']}
              />
              <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                {rMultipleData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#7a7a7a' : '#5a5a5a'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', fontSize: '0.75rem' }}>
            <div style={{ textAlign: 'center', background: 'rgba(26,24,23,0.3)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#e03e3e', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('-') || d.range.includes('<')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Losing</div>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(26,24,23,0.3)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#f2994a', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('0 to 1') || d.range.includes('-1R to 0')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Breakeven/Small</div>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(26,24,23,0.3)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#28c849', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('1R') || d.range.includes('2R') || d.range.includes('3R') || d.range.includes('>')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Winning</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Advanced Metrics Grid */}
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
        <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Advanced Metrics
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Sharpe Ratio</div>
            <div style={{ color: '#3a9b9f', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.34</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Risk-adjusted returns</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Sortino Ratio</div>
            <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>3.12</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Downside deviation only</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Calmar Ratio</div>
            <div style={{ color: '#f2994a', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4.85</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Return / Max DD</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Recovery Factor</div>
            <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>5.2</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Net Profit / Max DD</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Profit Factor</div>
            <div style={{ color: '#f0f0f0', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.45</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Gross Profit / Gross Loss</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Expectancy</div>
            <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>+$127.50</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Per trade average</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Avg Win / Avg Loss</div>
            <div style={{ color: '#f0f0f0', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.1 : 1</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Reward to risk ratio</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Longest Win Streak</div>
            <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>8</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Consecutive wins</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Longest Loss Streak</div>
            <div style={{ color: '#e03e3e', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Consecutive losses</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Avg Hold Time</div>
            <div style={{ color: '#3a9b9f', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4.2h</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Average trade duration</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Best Trade</div>
            <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>+$2,450</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Single trade profit</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Worst Trade</div>
            <div style={{ color: '#e03e3e', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>-$1,890</div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>Single trade loss</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Consistency Score</div>
            <div style={{ color: m.consistency?.consistencyPassed ? '#28c849' : '#e03e3e', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
              {m.consistency?.consistencyPassed ? 'PASS' : 'FAIL'}
            </div>
            <div style={{ color: '#7a7a7a', fontSize: '0.75rem', marginTop: '4px' }}>
              Best day: {m.consistency?.bestDayPercent?.toFixed(1) || 0}% of total
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PerformanceAnalytics;
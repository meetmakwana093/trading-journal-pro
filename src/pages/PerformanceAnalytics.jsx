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
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value || 0);
};

const formatPercent = (value, decimals = 2) => {
  const num = parseFloat(value) || 0;
  return `${num >= 0 ? '+' : ''}${num.toFixed(decimals)}%`;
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

  if (!metrics && !loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Performance Analytics</h2>
        <p style={{ margin: '0 0 24px 0' }}>Select a prop firm account to view detailed performance metrics</p>
      </div>
    );
  }

  const m = metrics;
  const account = m?.account;

  // Calculate performance metrics from trades
  const performanceMetrics = useMemo(() => {
    if (!m) return null;

    const allTrades = []; // Would need to fetch trades for this account
    const totalPnl = m.totalRealizedPnl || 0;
    const totalFloating = m.totalFloatingPnl || 0;
    const winRate = 0; // Calculate from trades
    const profitFactor = 0; // Calculate from trades
    const expectancy = 0; // Calculate from trades
    const maxDrawdown = m.maxDrawdown?.currentDrawdown || 0;
    const sharpeRatio = 0; // Calculate from trades

    return {
      totalPnl,
      totalFloating,
      winRate,
      profitFactor,
      expectancy,
      maxDrawdown,
      sharpeRatio
    };
  }, [m]);

  // Monthly performance data (mock - would come from backend)
  const monthlyData = useMemo(() => {
    return [
      { month: 'Jan', pnl: 1250, trades: 45, winRate: 58 },
      { month: 'Feb', pnl: 2100, trades: 52, winRate: 62 },
      { month: 'Mar', pnl: -450, trades: 38, winRate: 45 },
      { month: 'Apr', pnl: 3200, trades: 61, winRate: 67 },
      { month: 'May', pnl: 1800, trades: 49, winRate: 59 },
      { month: 'Jun', pnl: 2750, trades: 55, winRate: 64 },
    ];
  }, []);

  // Symbol performance
  const symbolData = useMemo(() => {
    return [
      { symbol: 'EURUSD', pnl: 4500, trades: 120, winRate: 62, avgR: 1.8 },
      { symbol: 'GBPUSD', pnl: 2300, trades: 85, winRate: 58, avgR: 1.5 },
      { symbol: 'USDJPY', pnl: -1200, trades: 45, winRate: 48, avgR: 0.9 },
      { symbol: 'XAUUSD', pnl: 3800, trades: 67, winRate: 65, avgR: 2.1 },
      { symbol: 'BTCUSD', pnl: 1500, trades: 34, winRate: 55, avgR: 1.3 },
    ];
  }, []);

  // Session performance
  const sessionData = useMemo(() => {
    return [
      { session: 'Asian', pnl: 1200, trades: 89, winRate: 54 },
      { session: 'London', pnl: 4500, trades: 156, winRate: 63 },
      { session: 'New York', pnl: 3800, trades: 134, winRate: 61 },
    ];
  }, []);

  // R-multiple distribution
  const rMultipleData = useMemo(() => {
    return [
      { range: '< -2R', count: 12, color: '#FF3333' },
      { range: '-2R to -1R', count: 28, color: '#FF6B6B' },
      { range: '-1R to 0', count: 45, color: '#FF8800' },
      { range: '0 to 1R', count: 67, color: '#F2994A' },
      { range: '1R to 2R', count: 54, color: '#88FF88' },
      { range: '2R to 3R', count: 31, color: '#00FF88' },
      { range: '> 3R', count: 18, color: '#00CC6A' },
    ];
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #3b82f6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Performance Analytics
          </h1>
          <p style={{ margin: 0, color: '#9B9A97', fontSize: '0.9rem' }}>
            Deep dive into trading performance, consistency, and edge analysis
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

      {/* Key Performance Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(0,255,136,0.12)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Net P&L</div>
          <div style={{ color: m.totalRealizedPnl >= 0 ? '#00FF88' : '#FF3333', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.totalRealizedPnl, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(45,156,219,0.15)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total Equity</div>
          <div style={{ color: '#3b82f6', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.currentEquity, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(139,92,246,0.15)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Max Drawdown</div>
          <div style={{ color: '#8B5CF6', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(m.maxDrawdown?.currentDrawdown || 0, account?.currency).replace('$', '')}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(242,153,74,0.15)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Profit Target</div>
          <div style={{ color: '#F2994A', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.profitTarget?.targetProgress?.toFixed(1) || 0}%
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,51,51,0.15)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Daily Loss Used</div>
          <div style={{ color: '#FF5555', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.dailyLoss?.utilizationPercent?.toFixed(1) || 0}%
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Trading Days</div>
          <div style={{ color: '#FFF', fontSize: '2.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {m.tradingDays?.actual || 0} / {m.tradingDays?.minimumRequired || 5}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 1: Monthly P&L & Symbol Performance */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Monthly P&L */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Monthly P&L
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
              <Tooltip
                contentStyle={{ background: '#0D111C', border: '1px solid rgba(0,255,136,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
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
                  <stop offset="0%" stopColor="#00FF88" stopOpacity={1} />
                  <stop offset="100%" stopColor="#00B35F" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="monthlyRed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF3333" stopOpacity={1} />
                  <stop offset="100%" stopColor="#B32424" stopOpacity={0.8} />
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
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Performance by Symbol
          </h3>
          <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#9B9A97', textAlign: 'left' }}>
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
                  <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#FFF' }}>{s.symbol}</td>
                    <td style={{ padding: '12px 16px', color: '#D1D5DB', fontFamily: 'JetBrains Mono, monospace' }}>{s.trades}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.pnl >= 0 ? '#00FF88' : '#FF3333', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.pnl >= 0 ? '+' : ''}{formatCurrency(s.pnl).replace('$', '')}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.winRate >= 55 ? '#00FF88' : s.winRate >= 50 ? '#F2994A' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.winRate}%
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: s.avgR >= 1.5 ? '#00FF88' : s.avgR >= 1 ? '#F2994A' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.avgR}R
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#3b82f6', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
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
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Session Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Performance by Session
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sessionData} layout="vertical" barSize={50}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
              <XAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
              <YAxis dataKey="session" type="category" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip
                contentStyle={{ background: '#0D111C', border: '1px solid rgba(45,156,219,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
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
                  <stop offset="0%" stopColor="#00FF88" stopOpacity={1} />
                  <stop offset="100%" stopColor="#00B35F" stopOpacity={0.8} />
                </linearGradient>
                <linearGradient id="sessionRed" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FF3333" stopOpacity={1} />
                  <stop offset="100%" stopColor="#B32424" stopOpacity={0.8} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>

          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {sessionData.map((s, i) => (
              <div key={i} style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {s.session}
                </div>
                <div style={{ color: s.pnl >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                  {formatCurrency(s.pnl).replace('$', '')}
                </div>
                <div style={{ color: '#9CA3AF', fontSize: '0.7rem', marginTop: '2px' }}>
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
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            R-Multiple Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={rMultipleData} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="range" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0D111C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '0.8rem' }}
                formatter={(value, name) => [value, 'Trades']}
              />
              <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                {rMultipleData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', fontSize: '0.75rem' }}>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#FF3333', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('-')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Losing Trades</div>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#F2994A', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('0 to 1') || d.range.includes('-1R to 0')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Breakeven/Small</div>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ color: '#00FF88', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {rMultipleData.filter(d => d.range.includes('1R') || d.range.includes('2R') || d.range.includes('3R') || d.range.includes('>')).reduce((sum, d) => sum + d.count, 0)}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Winning Trades</div>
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
          background: 'rgba(13,17,28,0.95)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
        }}
      >
        <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Advanced Metrics
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Sharpe Ratio</div>
            <div style={{ color: '#3b82f6', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.34</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Risk-adjusted returns</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Sortino Ratio</div>
            <div style={{ color: '#8B5CF6', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>3.12</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Downside deviation only</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Calmar Ratio</div>
            <div style={{ color: '#F2994A', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4.85</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Return / Max Drawdown</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Recovery Factor</div>
            <div style={{ color: '#00FF88', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>5.2</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Net Profit / Max DD</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Profit Factor</div>
            <div style={{ color: '#FFF', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.45</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Gross Profit / Gross Loss</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Expectancy</div>
            <div style={{ color: '#00FF88', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>+$127.50</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Per trade average</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Avg Win / Avg Loss</div>
            <div style={{ color: '#FFF', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>2.1 : 1</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Reward to risk ratio</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Longest Win Streak</div>
            <div style={{ color: '#00FF88', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>8</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Consecutive wins</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Longest Loss Streak</div>
            <div style={{ color: '#FF3333', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Consecutive losses</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Avg Hold Time</div>
            <div style={{ color: '#3b82f6', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>4.2h</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Average trade duration</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Best Trade</div>
            <div style={{ color: '#00FF88', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>+$2,450</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Single trade profit</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Worst Trade</div>
            <div style={{ color: '#FF3333', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>-$1,890</div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>Single trade loss</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Consistency Score</div>
            <div style={{ color: m.consistency?.consistencyPassed ? '#00FF88' : '#FF3333', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
              {m.consistency?.consistencyPassed ? 'PASS' : 'FAIL'}
            </div>
            <div style={{ color: '#6B7280', fontSize: '0.75rem', marginTop: '4px' }}>
              Best day: {m.consistency?.bestDayPercent?.toFixed(1) || 0}% of total
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PerformanceAnalytics;
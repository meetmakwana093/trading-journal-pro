import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area, ResponsiveContainer, BarChart, Bar, Cell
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

const RiskDrawdown = ({ trades = [], selectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [snapshots, setSnapshots] = useState([]);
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

  const fetchSnapshots = async (accountId) => {
    try {
      const res = await fetch(`${API}/prop-accounts/${accountId}/snapshots`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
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
    if (percentage >= 90) return '#e03e3e';
    if (percentage >= 70) return '#f2994a';
    if (percentage >= 50) return '#f2c94c';
    return '#28c849';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 700, color: '#f0f0f0' }}>
            Risk & Drawdown
          </h1>
          <p style={{ margin: 0, color: '#7a7a7a', fontSize: '0.9rem' }}>
            Monitor drawdown limits, daily loss exposure, and risk thresholds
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

      {/* Key Risk Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        {/* Max Drawdown Card */}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Maximum Overall Drawdown
            </h3>
            <span style={{
              background: dd?.breached ? 'rgba(224,62,62,0.1)' : 'rgba(40,200,73,0.1)',
              color: dd?.breached ? '#e03e3e' : '#28c849',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {dd?.breached ? 'BREACHED ⚠️' : `${dd?.type?.replace('_', ' ').toUpperCase() || 'STATIC'}`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Current Drawdown</div>
              <div style={{ color: dd?.breached ? '#e03e3e' : '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.currentDrawdown || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Max Loss Threshold</div>
              <div style={{ color: '#28c849', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.maxLossThreshold || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining Allowance</div>
              <div style={{ color: (dd?.remainingAllowance || 0) >= 0 ? '#28c849' : '#e03e3e', fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dd?.remainingAllowance || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: '#7a7a7a' }}>Drawdown Usage</span>
              <span style={{ color: getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100), fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100).toFixed(1)}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: `linear-gradient(90deg, ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}, ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}CC)`,
                  borderRadius: '6px',
                  boxShadow: `0 0 10px ${getSeverityColor((dd?.currentDrawdown || 0) / (dd?.limit || 1) * 100)}80`
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* Daily Loss Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Daily Loss Limit
            </h3>
            <span style={{
              background: dl?.breached ? 'rgba(224,62,62,0.1)' : 'rgba(40,200,73,0.1)',
              color: dl?.breached ? '#e03e3e' : '#28c849',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {dl?.breached ? 'BREACHED ⚠️' : `${dl?.utilizationPercent?.toFixed(1) || 0}% Used`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Daily Limit</div>
              <div style={{ color: '#e03e3e', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.limit || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Used Today</div>
              <div style={{ color: '#e03e3e', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.used || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining</div>
              <div style={{ color: '#28c849', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(dl?.remaining || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: '#7a7a7a' }}>Daily Loss Utilization</span>
              <span style={{ color: getSeverityColor(dl?.utilizationPercent || 0), fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {dl?.utilizationPercent?.toFixed(1) || 0}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(dl?.utilizationPercent || 0, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: `linear-gradient(90deg, ${getSeverityColor(dl?.utilizationPercent || 0)}, ${getSeverityColor(dl?.utilizationPercent || 0)}CC)`,
                  borderRadius: '6px',
                  boxShadow: `0 0 10px ${getSeverityColor(dl?.utilizationPercent || 0)}80`
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* Profit Target Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(40,200,73,0.1)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Profit Target
            </h3>
            <span style={{
              background: m?.profitTarget?.targetCompleted ? 'rgba(40,200,73,0.1)' : 'rgba(26,24,23,0.05)',
              color: m?.profitTarget?.targetCompleted ? '#28c849' : '#7a7a7a',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.65rem',
              fontWeight: 700
            }}>
              {m?.profitTarget?.targetCompleted ? 'TARGET REACHED ✓' : 'IN PROGRESS'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Target Amount</div>
              <div style={{ color: '#f0f0f0', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.targetAmount || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Achieved Profit</div>
              <div style={{ color: (m?.profitTarget?.achievedProfit || 0) >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.achievedProfit || 0)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '6px' }}>Remaining</div>
              <div style={{ color: '#e03e3e', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                {formatCurrency(m?.profitTarget?.remainingTarget || 0)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: '#7a7a7a' }}>Target Progress</span>
              <span style={{ color: '#28c849', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {m?.profitTarget?.targetProgress?.toFixed(1) || 0}%
              </span>
            </div>
            <div style={{ height: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(m?.profitTarget?.targetProgress || 0, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, #28c849, #1a7a4a)',
                  borderRadius: '6px',
                  boxShadow: '0 0 10px rgba(40,200,73,0.5)'
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          {/* Drawdown Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: '#1a1817',
              border: '1px solid rgba(40,200,73,0.1)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
            }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Drawdown Over Time
            </h3>
            <ResponsiveContainer width="100%" height={350}>
              {drawdownChartData.length > 0 ? (
                <AreaChart data={drawdownChartData}>
                  <defs>
                    <linearGradient id="drawdownArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e03e3e" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#e03e3e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="equityArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#28c849" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#28c849" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="hwArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor:#28c849 stopOpacity={0.2} />
                      <stop offset="100%" stopColor:#28c849 stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.1)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis stroke="rgba(255,255,255,0.1)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => formatCurrency(v).replace('$', '')} />
                  <Tooltip
                    contentStyle={{ background: '#0d111c', border: '1px solid rgba(224,62,62,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                    formatter={(value, name) => [formatCurrency(value), name]}
                  />
                  <Area type="monotone" dataKey="highWatermark" stroke="#28c849" strokeWidth={1} fill="url(#hwArea)" strokeDasharray="5 5" />
                  <Area type="monotone" dataKey="equity" stroke="#00FF88" strokeWidth={2} fill="url(#equityArea)" />
                  <Area type="monotone" dataKey="drawdown" stroke="#e03e3e" strokeWidth={2} fill="url(#drawdownArea)" />
                </AreaChart>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#7a7a7a' }}>
                  No historical data available yet. Start trading to see drawdown chart.
                </div>
              )}
              <div style={{ display: 'flex', gap: '16px', marginTop: '16px', fontSize: '0.7rem', color: '#7a7a7a' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', background: '#28c849', borderRadius: '2px' }} />
                  <span>Equity</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', background: '#28c849', opacity: 0.5, borderRadius: '2px' }} />
                  <span>High Watermark</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', background: '#e03e3e', borderRadius: '2px' }} />
                  <span>Drawdown</span>
                </div>
              </div>
            </ResponsiveContainer>
          </motion.div>

          {/* Daily Loss Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            style={{
              background: '#1a1817',
              border: '1px solid rgba(224,62,62,0.1)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
            }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Daily Loss Utilization
            </h3>
            <ResponsiveContainer width="100%" height={350}>
              {dailyLossChartData.length > 0 ? (
                <BarChart data={dailyLossChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.1)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis stroke="rgba(255,255,255,0.1)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip
                    contentStyle={{ background: '#0d111c', border: '1px solid rgba(224,62,62,0.2)', borderRadius: '8px', fontSize: '0.8rem' }}
                    formatter={(value, name) => {
                      if (name === 'utilization') return [`${value.toFixed(1)}%`, 'Utilization'];
                      if (name === 'dailyNetPnl') return [formatCurrency(value), 'Net P&L'];
                      return [value, name];
                    }}
                  />
                  <Bar dataKey="utilization" radius={[4, 4, 0, 0]}>
                    {dailyLossChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.utilization >= 90 ? '#e03e3e' : entry.utilization >= 70 ? '#f2994a' : entry.utilization >= 50 ? '#f2c94c' : '#28c849'} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#7a7a7a' }}>
                  No daily loss data available yet.
                </div>
              )}
              <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,255,255,0.01)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.02)', fontSize: '0.75rem' }}>
                <div style={{ color: '#7a7a7a', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Daily Loss Baseline: {dl?.baseline?.replace('_', ' ').toUpperCase()}</div>
                <div style={{ color: '#7a7a7a' }}>
                  Daily reset at <strong style={{ color: '#f0f0f0' }}>{m?.account?.dailyResetTime || '17:00'}</strong>
                  in <strong style={{ color: '#f0f0f0' }}>{m?.account?.timezone || 'UTC'}</strong> timezone.
                  {dl?.includeFloatingInDailyLoss && ' Floating P&L is included in daily loss calculation.'}
                </div>
              </div>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Risk Configuration Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)'
          }}
        >
          <h3 style={{ margin: '0 0 24px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Risk Configuration Details
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
            <div>
              <h4 style={{ margin: '0 0 16px 0', color: '#28c849', fontSize: '0.85rem', fontWeight: 600 }}>Max Drawdown Rules</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Calculation Method</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {dd?.type?.replace('_', ' ').toUpperCase() || 'STATIC'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Trailing Reference</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                    {dd?.trailingReference || 'equity'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Lock at Initial Balance</span>
                  <span style={{ color: m?.account?.trailingLockAtInitial ? '#28c849' : '#e03e3e', fontWeight: 500 }}>
                    {m?.account?.trailingLockAtInitial ? 'ENABLED' : 'DISABLED'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Can Move Down</span>
                  <span style={{ color: m?.account?.trailingCanMoveDown ? '#28c849' : '#e03e3e', fontWeight: 500 }}>
                    {m?.account?.trailingCanMoveDown ? 'YES' : 'NO'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Limit Type</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                    {m?.account?.maxDrawdownType || 'percent'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Limit Value</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.maxDrawdownValue || 0}{m?.account?.maxDrawdownType === 'percent' ? '%' : ''}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ margin: '0 0 16px 0', color: '#e03e3e', fontSize: '0.85rem', fontWeight: 600 }}>Daily Loss Rules</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Limit Type</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', textTransform: 'capitalize' }}>
                    {m?.account?.dailyLossType || 'percent'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Baseline</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {dl?.baseline?.replace('_', ' ').toUpperCase() || 'START OF DAY EQUITY'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Include Floating P&L</span>
                  <span style={{ color: m?.account?.includeFloatingInDailyLoss ? '#28c849' : '#e03e3e', fontWeight: 500 }}>
                    {m?.account?.includeFloatingInDailyLoss ? 'YES' : 'NO'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Daily Reset Time</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.dailyResetTime || '17:00'} ({m?.account?.timezone || 'UTC'})
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Limit Value</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.dailyLossValue || 0}{m?.account?.dailyLossType === 'percent' ? '%' : ''}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ margin: '0 0 16px 0', color: '#28c849', fontSize: '0.85rem', fontWeight: 600 }}>Profit Target Rules</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Target Percentage</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.profitTargetPercent || 0}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Allow Open Profits</span>
                  <span style={{ color: m?.profitTarget?.allowOpenProfitsForTarget ? '#28c849' : '#e03e3e', fontWeight: 500 }}>
                    {m?.profitTarget?.allowOpenProfitsForTarget ? 'YES' : 'NO'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Challenge Phase</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.challengePhase || 'Phase 1'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Profit Split</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.profitSplitPercent || 80}% Trader / {100 - (m?.account?.profitSplitPercent || 80)}% Firm
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Min Trading Days</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.minTradingDays || 5}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ color: '#7a7a7a' }}>Max Trading Days</span>
                  <span style={{ color: '#f0f0f0', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m?.account?.maxTradingDays || 'Unlimited'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default RiskDrawdown;
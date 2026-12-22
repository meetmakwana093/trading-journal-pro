import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, AreaChart, Area, ResponsiveContainer, Cell,
  PieChart, Pie, Sector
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

const getStatusColor = (status) => {
  const colors = {
    'Phase 1': '#2D9CDB',
    'Phase 2 / Verification': '#F2994A',
    'Funded Account': '#00FF88',
    'Passed': '#00FF88',
    'Failed': '#FF3333',
    'Breached': '#FF3333',
    'Archived': '#9B9A97'
  };
  return colors[status] || '#9B9A97';
};

const getPhaseIcon = (phase) => {
  const icons = {
    'Phase 1': '1️⃣',
    'Phase 2 / Verification': '2️⃣',
    'Funded Account': '💰',
    'Passed': '✅',
    'Failed': '❌',
    'Breached': '🚫',
    'Archived': '📦'
  };
  return icons[phase] || '📊';
};

const MetricCard = ({ label, value, prefix = '', suffix = '', color = '#00FF88', glow = 'rgba(0,255,136,0.4)', trend, subLabel, warning = false }) => (
  <motion.div
    whileHover={{ y: -4, boxShadow: `0 12px 40px ${glow}` }}
    style={{
      background: warning ? 'rgba(255,51,51,0.05)' : 'rgba(13,17,28,0.95)',
      border: warning ? '1px solid rgba(255,51,51,0.2)' : '1px solid rgba(255,255,255,0.07)',
      borderRadius: '16px',
      padding: '20px 16px',
      textAlign: 'center',
      cursor: 'pointer',
      transition: 'all 0.3s',
      boxShadow: warning ? '0 4px 20px rgba(255,51,51,0.2)' : '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)'
    }}
  >
    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
      {label}
    </div>
    <div style={{ color: warning ? '#FF3333' : color, fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '-0.02em' }}>
      {prefix}{value}{suffix}
    </div>
    {trend !== undefined && (
      <div style={{ marginTop: '8px', fontSize: '0.75rem', color: trend >= 0 ? '#00FF88' : '#FF3333' }}>
        {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(2)}%
      </div>
    )}
    {subLabel && (
      <div style={{ marginTop: '4px', fontSize: '0.65rem', color: '#6B7280' }}>
        {subLabel}
      </div>
    )}
  </motion.div>
);

const ProgressBar = ({ value, max = 100, color = '#00FF88', bgColor = 'rgba(255,255,255,0.05)', height = 8, showLabel = true, label = '', warning = false }) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const isWarning = warning || percentage >= 80;

  return (
    <div style={{ width: '100%' }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.75rem' }}>
          <span style={{ color: 'rgba(255,255,255,0.6)' }}>{label}</span>
          <span style={{ color: isWarning ? '#FF3333' : color, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
            {value.toFixed(2)} / {max.toFixed(2)} ({percentage.toFixed(1)}%)
          </span>
        </div>
      )}
      <div style={{ height, background: bgColor, borderRadius: height / 2, overflow: 'hidden' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{
            height: '100%',
            background: isWarning ? 'linear-gradient(90deg, #FF3333, #FF6B6B)' : `linear-gradient(90deg, ${color}, ${color}CC)`,
            borderRadius: height / 2,
            boxShadow: isWarning ? `0 0 10px rgba(255,51,51,0.5)` : `0 0 10px ${color}80`
          }}
        />
      </div>
    </div>
  );
};

const CircularProgress = ({ value, max = 100, size = 120, strokeWidth = 8, color = '#00FF88', bgColor = 'rgba(255,255,255,0.05)', children }) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={bgColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            filter: `drop-shadow(0 0 6px ${color})`
          }}
        />
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        {children}
      </div>
    </div>
  );
};

const PropFirmOverview = ({ trades = [], onRefresh, selectedAccountId: propSelectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState(propSelectedAccountId);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    propFirmName: '',
    accountName: '',
    accountNumber: '',
    initialBalance: 100000,
    currency: 'USD',
    challengeType: '2-Phase',
    challengePhase: 'Phase 1',
    profitTargetPercent: 10,
    dailyLossType: 'percent',
    dailyLossValue: 5,
    dailyLossBaseline: 'start_of_day_equity',
    includeFloatingInDailyLoss: true,
    maxDrawdownType: 'percent',
    maxDrawdownValue: 10,
    drawdownCalcType: 'static',
    trailingReference: 'equity',
    trailingLockAtInitial: true,
    trailingCanMoveDown: false,
    minTradingDays: 5,
    maxTradingDays: '',
    consistencyEnabled: false,
    maxConsistencyPercent: 40,
    maxPositionSize: '',
    profitSplitPercent: 80,
    timezone: 'America/New_York',
    dailyResetTime: '17:00',
    allowOpenProfitsForTarget: false,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    status: 'Phase 1'
  });
  const [editingAccountId, setEditingAccountId] = useState(null);

  const fetchAccounts = async () => {
    try {
      const res = await fetch(`${API}/prop-accounts`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
        if (data.length > 0 && !selectedAccountId) {
          setSelectedAccountId(data[0].id);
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
    if (selectedAccountId) {
      fetchMetrics(selectedAccountId);
    } else {
      setMetrics(null);
    }
  }, [selectedAccountId]);

  const handleAddAccount = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/prop-accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowAddModal(false);
        setFormData({
          propFirmName: '',
          accountName: '',
          accountNumber: '',
          initialBalance: 100000,
          currency: 'USD',
          challengeType: '2-Phase',
          challengePhase: 'Phase 1',
          profitTargetPercent: 10,
          dailyLossType: 'percent',
          dailyLossValue: 5,
          dailyLossBaseline: 'start_of_day_equity',
          includeFloatingInDailyLoss: true,
          maxDrawdownType: 'percent',
          maxDrawdownValue: 10,
          drawdownCalcType: 'static',
          trailingReference: 'equity',
          trailingLockAtInitial: true,
          trailingCanMoveDown: false,
          minTradingDays: 5,
          maxTradingDays: '',
          consistencyEnabled: false,
          maxConsistencyPercent: 40,
          maxPositionSize: '',
          profitSplitPercent: 80,
          timezone: 'America/New_York',
          dailyResetTime: '17:00',
          allowOpenProfitsForTarget: false,
          startDate: new Date().toISOString().split('T')[0],
          endDate: '',
          status: 'Phase 1'
        });
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to add account:', err);
    }
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/prop-accounts/${editingAccountId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setEditingAccountId(null);
        setShowAddModal(false);
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to update account:', err);
    }
  };

  const handleEditAccount = (account) => {
    setEditingAccountId(account.id);
    setFormData({
      propFirmName: account.propFirmName,
      accountName: account.accountName,
      accountNumber: account.accountNumber || '',
      initialBalance: account.initialBalance,
      currency: account.currency,
      challengeType: account.challengeType,
      challengePhase: account.challengePhase,
      profitTargetPercent: account.profitTargetPercent,
      dailyLossType: account.dailyLossType,
      dailyLossValue: account.dailyLossValue,
      dailyLossBaseline: account.dailyLossBaseline,
      includeFloatingInDailyLoss: account.includeFloatingInDailyLoss,
      maxDrawdownType: account.maxDrawdownType,
      maxDrawdownValue: account.maxDrawdownValue,
      drawdownCalcType: account.drawdownCalcType,
      trailingReference: account.trailingReference,
      trailingLockAtInitial: account.trailingLockAtInitial,
      trailingCanMoveDown: account.trailingCanMoveDown,
      minTradingDays: account.minTradingDays,
      maxTradingDays: account.maxTradingDays || '',
      consistencyEnabled: account.consistencyEnabled,
      maxConsistencyPercent: account.maxConsistencyPercent,
      maxPositionSize: account.maxPositionSize || '',
      profitSplitPercent: account.profitSplitPercent,
      timezone: account.timezone,
      dailyResetTime: account.dailyResetTime,
      allowOpenProfitsForTarget: account.allowOpenProfitsForTarget,
      startDate: account.startDate?.split('T')[0] || new Date().toISOString().split('T')[0],
      endDate: account.endDate?.split('T')[0] || '',
      status: account.status
    });
    setShowAddModal(true);
  };

  const handleDeleteAccount = async (id) => {
    if (!window.confirm('Are you sure you want to delete this account? This cannot be undone.')) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to delete account:', err);
    }
  };

  const handleResetAccount = async (id) => {
    if (!window.confirm('Reset this account? This will clear all transactions, payouts, and daily snapshots.')) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${id}/reset`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        fetchMetrics(id);
      }
    } catch (err) {
      console.error('Failed to reset account:', err);
    }
  };

  const handleArchiveAccount = async (id) => {
    if (!window.confirm('Archive this account?')) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${id}/archive`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to archive account:', err);
    }
  };

  const selectedAccount = accounts.find(a => a.id === selectedAccountId);
  const m = metrics;

  // Performance Summary data calculations
  const performanceSummary = useMemo(() => {
    if (!m || !m.account) return null;

    const allTrades = trades || [];
    const accountTrades = allTrades.filter(t => t.propAccountId === m.account.id);

    const closedTrades = accountTrades.filter(t => t.status === 'CLOSED');
    const openTrades = accountTrades.filter(t => t.status === 'OPEN');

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
    const breakEvenTrades = totalTrades - winningTrades - losingTrades;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    const profitFactor = grossLoss === 0 ? 0 : grossProfit / grossLoss;
    const avgWin = winningTrades > 0 ? grossProfit / winningTrades : 0;
    const avgLoss = losingTrades > 0 ? grossLoss / losingTrades : 0;
    const largestWin = Math.max(...closedTrades.map(t => parseFloat(t.profitLoss || 0)).filter(n => n > 0), 0);
    const largestLoss = Math.min(...closedTrades.map(t => parseFloat(t.profitLoss || 0)).filter(n => n < 0), 0);
    const totalCommissions = parseFloat(m.totalCommissions || 0) || closedTrades.reduce((sum, t) => sum + parseFloat(t.commission || 0), 0);
    const totalSwaps = parseFloat(m.totalSwaps || 0) || closedTrades.reduce((sum, t) => sum + parseFloat(t.swap || 0), 0);

    return {
      grossProfit,
      grossLoss,
      totalTrades,
      winningTrades,
      losingTrades,
      breakEvenTrades,
      winRate,
      profitFactor,
      avgWin,
      avgLoss,
      largestWin,
      largestLoss,
      totalCommissions,
      totalSwaps,
    };
  }, [m, trades]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #00FF88 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Prop Firm Overview
          </h1>
          <p style={{ margin: 0, color: '#9B9A97', fontSize: '0.9rem' }}>
            {selectedAccount ? `${selectedAccount.propFirmName} - ${selectedAccount.accountName}` : 'Select an account to view metrics'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => {
              console.log('Add Account button clicked!');
              setEditingAccountId(null);
              setShowAddModal(true);
            }}
            style={{
              background: 'linear-gradient(135deg, #00FF88 0%, #00CC6A 100%)',
              border: 'none',
              color: '#000',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>+</span> Add Account
          </button>
        </div>
      </div>

      {/* Account Selector */}
      {accounts.length > 1 && (
        <div style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Active Account:</span>
            {accounts.map(acc => (
              <motion.button
                key={acc.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedAccountId(acc.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  background: selectedAccountId === acc.id ? 'rgba(0,255,136,0.1)' : 'rgba(255,255,255,0.03)',
                  border: selectedAccountId === acc.id ? '1px solid rgba(0,255,136,0.3)' : '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '8px',
                  color: selectedAccountId === acc.id ? '#00FF88' : '#FFF',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: selectedAccountId === acc.id ? 600 : 500,
                  transition: 'all 0.2s'
                }}
              >
                <span>{getPhaseIcon(acc.challengePhase)}</span>
                <span>{acc.propFirmName} - {acc.accountName}</span>
                <span style={{
                  background: getStatusColor(acc.status),
                  color: '#000',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '0.65rem',
                  fontWeight: 700
                }}>
                  {acc.status}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State - No Account Selected or No Metrics */}
      {!m && !loading && accounts.length > 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏢</div>
          <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Select an Account</h2>
          <p style={{ margin: '0 0 24px 0' }}>Choose an account from the selector above to view metrics</p>
        </div>
      )}

      {!m && !loading && accounts.length === 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏢</div>
          <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>No Prop Firm Accounts</h2>
          <p style={{ margin: '0 0 24px 0' }}>Create your first prop firm challenge account to start tracking</p>
          <button
            onClick={() => { setEditingAccountId(null); setShowAddModal(true); }}
            style={{
              background: 'linear-gradient(135deg, #00FF88 0%, #00CC6A 100%)',
              border: 'none',
              color: '#000',
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + Add Prop Firm Account
          </button>
        </div>
      )}

      {/* Key Metrics Grid */}
      {m && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <MetricCard
              label="Account Balance"
              value={formatCurrency(m.currentBalance, m.account.currency).replace('$', '')}
              prefix="$"
              color={m.currentBalance >= m.account.initialBalance ? '#00FF88' : '#FF3333'}
              glow={m.currentBalance >= m.account.initialBalance ? 'rgba(0,255,136,0.4)' : 'rgba(255,51,51,0.4)'}
            />
            <MetricCard
              label="Equity (w/ Floating)"
              value={formatCurrency(m.currentEquity, m.account.currency).replace('$', '')}
              prefix="$"
              color='#3b82f6'
              glow='rgba(59,130,246,0.4)'
            />
            <MetricCard
              label="Net Profit"
              value={formatCurrency(m.totalRealizedPnl, m.account.currency).replace('$', '')}
              prefix={m.totalRealizedPnl >= 0 ? '+$' : '-$'}
              color={m.totalRealizedPnl >= 0 ? '#00FF88' : '#FF3333'}
              glow={m.totalRealizedPnl >= 0 ? 'rgba(0,255,136,0.4)' : 'rgba(255,51,51,0.4)'}
            />
            <MetricCard
              label="Today's P&L"
              value={formatCurrency(m.dailyLoss.netPnl, m.account.currency).replace('$', '')}
              prefix={m.dailyLoss.netPnl >= 0 ? '+$' : '-$'}
              color={m.dailyLoss.netPnl >= 0 ? '#00FF88' : '#FF3333'}
              glow={m.dailyLoss.netPnl >= 0 ? 'rgba(0,255,136,0.4)' : 'rgba(255,51,51,0.4)'}
              warning={m.dailyLoss.breached}
            />
          </div>

          {/* PERFORMANCE TRACKER SECTION */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'rgba(13,17,28,0.95)',
              border: '1px solid rgba(0,255,136,0.12)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
            }}
          >
            <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              PERFORMANCE SUMMARY
            </h3>

            {/* Performance Summary Metrics */}
            {performanceSummary && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '20px' }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Net Profit</div>
                  <div style={{ color: performanceSummary.grossProfit >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(m.totalRealizedPnl)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Gross Profit</div>
                  <div style={{ color: '#00FF88', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.grossProfit)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Gross Loss</div>
                  <div style={{ color: '#FF3333', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.grossLoss)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Trades</div>
                  <div style={{ color: '#FFF', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.totalTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Winning Trades</div>
                  <div style={{ color: '#00FF88', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.winningTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Losing Trades</div>
                  <div style={{ color: '#FF3333', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.losingTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Break-even</div>
                  <div style={{ color: '#9B9A97', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.breakEvenTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Win Rate</div>
                  <div style={{ color: '#FFF', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.winRate.toFixed(1)}%
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Profit Factor</div>
                  <div style={{ color: '#FFF', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.profitFactor.toFixed(2)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Avg Win</div>
                  <div style={{ color: '#00FF88', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.avgWin)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Avg Loss</div>
                  <div style={{ color: '#FF3333', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.avgLoss)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Commissions</div>
                  <div style={{ color: '#9B9A97', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.totalCommissions)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#9B9A97', fontSize: '0.6rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Swaps</div>
                  <div style={{ color: '#9B9A97', fontSize: '1.2rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {formatCurrency(performanceSummary.totalSwaps)}
                  </div>
                </div>
              </div>
            )}

            {/* PERFORMANCE CHARTS */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                PERFORMANCE CHARTS
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                <ChartCard title="Equity Curve" data={[]} />
                <ChartCard title="Cumulative P&L" data={[]} />
                <ChartCard title="Daily P&L" data={[]} />
                <ChartCard title="Weekly P&L" data={[]} />
                <ChartCard title="Monthly P&L" data={[]} />
              </div>
            </div>

            {/* TRADE ACTIVITY */}
            <div>
              <h4 style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                TRADE ACTIVITY
              </h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(0,0,0,0.3)', color: '#9B9A97', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>Symbol</th>
                      <th style={{ padding: '10px 12px' }}>Direction</th>
                      <th style={{ padding: '10px 12px' }}>Entry</th>
                      <th style={{ padding: '10px 12px' }}>Exit</th>
                      <th style={{ padding: '10px 12px' }}>Position Size</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Net P&L</th>
                      <th style={{ padding: '10px 12px' }}>Trade Result</th>
                      <th style={{ padding: '10px 12px' }}>Date</th>
                      <th style={{ padding: '10px 12px' }}>Strategy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(trades || []).filter(t => t.propAccountId === m.account.id).slice(0, 10).map((t, i) => (
                      <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '10px 12px', color: '#FFF', fontWeight: 600 }}>{t.symbol}</td>
                        <td style={{ padding: '10px 12px', color: t.direction === 'LONG' ? '#00FF88' : '#FF3333' }}>{t.direction}</td>
                        <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>{t.entryPrice || '-'}</td>
                        <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>{t.exitPrice || '-'}</td>
                        <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>-</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: (parseFloat(t.profitLoss) || 0) >= 0 ? '#00FF88' : '#FF3333' }}>
                          {(parseFloat(t.profitLoss) || 0) >= 0 ? '+' : ''}{formatCurrency(parseFloat(t.profitLoss) || 0)}
                        </td>
                        <td style={{ padding: '10px 12px', color: (parseFloat(t.profitLoss) || 0) >= 0 ? '#00FF88' : '#FF3333' }}>
                          {parseFloat(t.profitLoss || 0) > 0 ? 'WIN' : parseFloat(t.profitLoss || 0) < 0 ? 'LOSS' : 'BE'}
                        </td>
                        <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>{t.entryTime ? new Date(t.entryTime).toLocaleDateString() : '-'}</td>
                        <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>{t.model || t.strategy || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FILTERS */}
            <div style={{ marginTop: '20px' }}>
              <h4 style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                FILTERS
              </h4>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>Account: {selectedAccount ? `${selectedAccount.propFirmName} - ${selectedAccount.accountName}` : '-'}</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>Date Range: All</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>Symbol: All</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>Strategy: All</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>Result: All</span>
              </div>
            </div>
          </motion.div>

          {/* Main Content Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Left Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Profit Target */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  background: 'rgba(13,17,28,0.95)',
                  border: '1px solid rgba(0,255,136,0.12)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Profit Target Progress
                  </h3>
                  <span style={{
                    background: m.profitTarget.targetCompleted ? 'rgba(0,255,136,0.2)' : 'rgba(255,255,255,0.05)',
                    color: m.profitTarget.targetCompleted ? '#00FF88' : '#9CA3AF',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '0.7rem',
                    fontWeight: 600
                  }}>
                    {m.profitTarget.targetCompleted ? 'TARGET REACHED' : 'IN PROGRESS'}
                  </span>
                </div>

                <CircularProgress
                  value={m.profitTarget.targetProgress}
                  max={100}
                  size={140}
                  strokeWidth={10}
                  color={m.profitTarget.targetCompleted ? '#00FF88' : '#00FF88'}
                  bgColor='rgba(255,255,255,0.05)'
                >
                  <div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: '#FFF' }}>
                      {m.profitTarget.targetProgress.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: '4px' }}>
                      {formatCurrency(m.profitTarget.achievedProfit)} / {formatCurrency(m.profitTarget.targetAmount)}
                    </div>
                  </div>
                </CircularProgress>

                <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Target Amount</div>
                    <div style={{ color: '#FFF', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.profitTarget.targetAmount)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Achieved</div>
                    <div style={{ color: m.profitTarget.achievedProfit >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.profitTarget.achievedProfit)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Remaining</div>
                    <div style={{ color: '#FF3333', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.profitTarget.remainingTarget)}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Daily Drawdown */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                style={{
                  background: m.dailyLoss.breached ? 'rgba(13,17,28,0.95)' : 'rgba(13,17,28,0.95)',
                  border: m.dailyLoss.breached ? '1px solid rgba(255,51,51,0.3)' : '1px solid rgba(255,51,51,0.15)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: m.dailyLoss.breached ? '0 4px 24px rgba(255,51,51,0.1), inset 0 1px 0 rgba(255,255,255,0.04)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Daily Drawdown
                  </h3>
                  <span style={{
                    background: m.dailyLoss.breached ? 'rgba(255,51,51,0.2)' : 'rgba(255,255,255,0.05)',
                    color: m.dailyLoss.breached ? '#FF3333' : '#9CA3AF',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '0.7rem',
                    fontWeight: 600
                  }}>
                    {m.dailyLoss.breached ? 'BREACHED ⚠️' : `${m.dailyLoss.utilizationPercent.toFixed(1)}% Used`}
                  </span>
                </div>

                <ProgressBar
                  value={m.dailyLoss.used}
                  max={m.dailyLoss.limit}
                  color='#FF3333'
                  height={12}
                  label={`Daily Loss Limit: ${formatCurrency(m.dailyLoss.limit)}`}
                  warning={m.dailyLoss.breached || m.dailyLoss.utilizationPercent >= 80}
                />

                <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Realized P&L</span>
                    <span style={{ color: m.dailyLoss.realizedPnl >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss.realizedPnl >= 0 ? '+' : ''}{formatCurrency(m.dailyLoss.realizedPnl)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Floating P&L</span>
                    <span style={{ color: m.dailyLoss.floatingPnl >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss.floatingPnl >= 0 ? '+' : ''}{formatCurrency(m.dailyLoss.floatingPnl)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Fees (Comm+Swap)</span>
                    <span style={{ color: '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      -{formatCurrency(m.dailyLoss.commissions + m.dailyLoss.swaps)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Net P&L</span>
                    <span style={{ color: m.dailyLoss.netPnl >= 0 ? '#00FF88' : '#FF3333', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss.netPnl >= 0 ? '+' : ''}{formatCurrency(m.dailyLoss.netPnl)}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Max Drawdown */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                style={{
                  background: m.maxDrawdown.breached ? 'rgba(13,17,28,0.95)' : 'rgba(13,17,28,0.95)',
                  border: m.maxDrawdown.breached ? '1px solid rgba(255,51,51,0.3)' : '1px solid rgba(139,92,246,0.2)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: m.maxDrawdown.breached ? '0 4px 24px rgba(255,51,51,0.1), inset 0 1px 0 rgba(255,255,255,0.04)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Max Drawdown ({m.maxDrawdown.type.replace('_', ' ').toUpperCase()})
                  </h3>
                  <span style={{
                    background: m.maxDrawdown.breached ? 'rgba(255,51,51,0.2)' : 'rgba(139,92,246,0.1)',
                    color: m.maxDrawdown.breached ? '#FF3333' : '#8B5CF6',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '0.7rem',
                    fontWeight: 600
                  }}>
                    {m.maxDrawdown.breached ? 'BREACHED ⚠️' : 'SAFE'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Current Drawdown</div>
                    <div style={{ color: '#FF3333', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.maxDrawdown.currentDrawdown)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Remaining Allowance</div>
                    <div style={{ color: m.maxDrawdown.remainingAllowance >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.8rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.maxDrawdown.remainingAllowance)}
                    </div>
                  </div>
                </div>

                <ProgressBar
                  value={m.maxDrawdown.currentDrawdown}
                  max={m.maxDrawdown.limit}
                  color='#8B5CF6'
                  height={12}
                  label={`Max Drawdown Limit: ${formatCurrency(m.maxDrawdown.limit)} (High Watermark: ${formatCurrency(m.maxDrawdown.highWatermark)})`}
                  warning={m.maxDrawdown.breached || m.maxDrawdown.currentDrawdown >= m.maxDrawdown.limit * 0.8}
                />
              </motion.div>
            </div>

            {/* Right Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Challenge Status */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                style={{
                  background: 'rgba(13,17,28,0.95)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Challenge Status
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Current Phase</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '1.5rem' }}>{getPhaseIcon(m.account.challengePhase)}</span>
                      <span style={{ color: '#FFF', fontSize: '1.1rem', fontWeight: 700 }}>{m.account.challengePhase}</span>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Account Status</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        background: getStatusColor(m.account.status),
                        color: '#000',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        {m.account.status}
                      </span>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Profit Split</div>
                    <div style={{ color: '#FFF', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.account.profitSplitPercent}%
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Currency</div>
                    <div style={{ color: '#FFF', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.account.currency}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Trading Days */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                style={{
                  background: 'rgba(13,17,28,0.95)',
                  border: '1px solid rgba(45,156,219,0.15)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Trading Days Progress
                </h3>
                <div style={{ marginBottom: '16px' }}>
                  <ProgressBar
                    value={m.tradingDays.actual}
                    max={m.tradingDays.minimumRequired}
                    color='#2D9CDB'
                    height={10}
                    label={`Trading Days: ${m.tradingDays.actual} / ${m.tradingDays.minimumRequired} required`}
                    warning={m.tradingDays.actual < m.tradingDays.minimumRequired}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: '#00FF88', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays.profitable}</div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Profitable</div>
                  </div>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: '#FF3333', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays.losing}</div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Losing</div>
                  </div>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: '#9CA3AF', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays.breakeven}</div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Breakeven</div>
                  </div>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: '#2D9CDB', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays.actual}</div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', textTransform: 'uppercase' }}>Total Days</div>
                  </div>
                </div>
              </motion.div>

              {/* Consistency */}
              {m.consistency && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  style={{
                    background: m.consistency.consistencyPassed ? 'rgba(13,17,28,0.95)' : 'rgba(13,17,28,0.95)',
                    border: m.consistency.consistencyPassed ? '1px solid rgba(0,255,136,0.15)' : '1px solid rgba(255,51,51,0.2)',
                    borderRadius: '16px',
                    padding: '24px',
                    boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      Consistency Rule
                    </h3>
                    <span style={{
                      background: m.consistency.consistencyPassed ? 'rgba(0,255,136,0.2)' : 'rgba(255,51,51,0.2)',
                      color: m.consistency.consistencyPassed ? '#00FF88' : '#FF3333',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '0.7rem',
                      fontWeight: 600
                    }}>
                      {m.consistency.consistencyPassed ? 'PASSED ✓' : 'VIOLATION ⚠️'}
                    </span>
                  </div>
                  <ProgressBar
                    value={m.consistency.bestDayPercent}
                    max={m.consistency.maxAllowedPercent}
                    color={m.consistency.consistencyPassed ? '#00FF88' : '#FF3333'}
                    height={10}
                    label={`Best Day: ${m.consistency.bestDayPercent.toFixed(1)}% of Total Profit (Max: ${m.consistency.maxAllowedPercent}%)`}
                    warning={!m.consistency.consistencyPassed}
                  />
                  <div style={{ marginTop: '12px', fontSize: '0.8rem', color: '#9CA3AF' }}>
                    Best Day: <span style={{ color: '#FFF', fontWeight: 600 }}>{formatCurrency(m.consistency.bestProfitableDay)}</span> |
                    Total Profit: <span style={{ color: '#FFF', fontWeight: 600 }}>{formatCurrency(m.consistency.totalNetProfit)}</span>
                    {m.consistency.remainingProfitNeeded > 0 && (
                      <> | Need <span style={{ color: '#FF3333', fontWeight: 600 }}>{formatCurrency(m.consistency.remainingProfitNeeded)}</span> more profit to satisfy rule</>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Funded Account */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                style={{
                  background: 'rgba(13,17,28,0.95)',
                  border: '1px solid rgba(242,153,74,0.2)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Funded Account & Payouts
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Funded Profit</div>
                    <div style={{ color: m.fundedAccount.totalFundedProfit >= 0 ? '#00FF88' : '#FF3333', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.fundedAccount.totalFundedProfit)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Eligible for Payout</div>
                    <div style={{ color: '#F2994A', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.fundedAccount.eligibleProfit)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Your Share ({m.fundedAccount.profitSplitPercent}%)</div>
                    <div style={{ color: '#FFF', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(m.fundedAccount.potentialTraderPayout)}
                    </div>
                  </div>
                </div>

                {m.fundedAccount.payoutHistory.length > 0 && (
                  <div>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.08em' }}>Payout History</div>
                    <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#9B9A97', textAlign: 'left' }}>
                            <th style={{ padding: '10px 12px' }}>Date</th>
                            <th style={{ padding: '10px 12px' }}>Total Profit</th>
                            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Your Share</th>
                            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Firm Share</th>
                            <th style={{ padding: '10px 12px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.fundedAccount.payoutHistory.slice(0, 5).map((p, i) => (
                            <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                              <td style={{ padding: '10px 12px', color: '#D1D5DB' }}>{new Date(p.payoutDate).toLocaleDateString()}</td>
                              <td style={{ padding: '10px 12px', color: '#FFF', fontFamily: 'JetBrains Mono, monospace' }}>{formatCurrency(p.totalProfit)}</td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', color: '#00FF88', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                                +{formatCurrency(p.traderShare)}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', color: '#FF3333', fontFamily: 'JetBrains Mono, monospace' }}>
                                {formatCurrency(p.firmShare)}
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <span style={{
                                  background: p.status === 'Completed' ? 'rgba(0,255,136,0.2)' : 'rgba(255,255,255,0.1)',
                                  color: p.status === 'Completed' ? '#00FF88' : '#9CA3AF',
                                  padding: '2px 8px',
                                  borderRadius: '8px',
                                  fontSize: '0.65rem',
                                  fontWeight: 600
                                }}>
                                  {p.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </div>

          {/* Equity Curve Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            style={{
              background: 'rgba(13,17,28,0.95)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
            }}
          >
            <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Equity Curve
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={[]}> {/* Would need historical snapshot data */}
                <defs>
                  <linearGradient id="equityColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00FF88" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#00FF88" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0D111C', border: '1px solid rgba(0,255,136,0.2)', borderRadius: '8px', fontSize: '0.8rem' }} />
                <Area type="monotone" dataKey="equity" stroke="#00FF88" strokeWidth={2} fill="url(#equityColor)" />
              </AreaChart>
            </ResponsiveContainer>
            <p style={{ margin: '12px 0 0 0', color: '#6B7280', fontSize: '0.8rem', textAlign: 'center' }}>
              Historical equity data will appear here as you trade
            </p>
          </motion.div>
        </>
      )}

      {/* Add/Edit Account Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onEnter={() => console.log('Modal AnimatePresence entered - showAddModal:', showAddModal)}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex',
              justifyContent: 'center', alignItems: 'center', padding: '20px'
            }}
            onClick={(e) => { if(e.target === e.currentTarget) { setShowAddModal(false); setEditingAccountId(null); } }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              style={{
                background: 'rgba(13,17,28,0.98)', border: '1px solid rgba(0,255,136,0.2)',
                borderRadius: '20px', width: '100%', maxWidth: '700px', maxHeight: '90vh',
                display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
                overflow: 'hidden',
                zIndex: 10000
              }}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#FFF' }}>
                  {editingAccountId ? 'Edit Prop Firm Account' : 'Add Prop Firm Account'}
                </h2>
                <button
                  onClick={() => { setShowAddModal(false); setEditingAccountId(null); }}
                  style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#FFF', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >✕</button>
              </div>

              <form onSubmit={editingAccountId ? handleUpdateAccount : handleAddAccount} style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Prop Firm Name *</label>
                    <input
                      type="text"
                      name="propFirmName"
                      value={formData.propFirmName}
                      onChange={e => setFormData({...formData, propFirmName: e.target.value})}
                      required
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Account Name *</label>
                    <input
                      type="text"
                      name="accountName"
                      value={formData.accountName}
                      onChange={e => setFormData({...formData, accountName: e.target.value})}
                      required
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Account Number</label>
                    <input
                      type="text"
                      name="accountNumber"
                      value={formData.accountNumber}
                      onChange={e => setFormData({...formData, accountNumber: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Initial Balance *</label>
                    <input
                      type="number"
                      name="initialBalance"
                      value={formData.initialBalance}
                      onChange={e => setFormData({...formData, initialBalance: parseFloat(e.target.value) || 0})}
                      required
                      step="0.01"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Currency</label>
                    <select
                      name="currency"
                      value={formData.currency}
                      onChange={e => setFormData({...formData, currency: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="AUD">AUD</option>
                      <option value="CAD">CAD</option>
                      <option value="JPY">JPY</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Challenge Type</label>
                    <select
                      name="challengeType"
                      value={formData.challengeType}
                      onChange={e => setFormData({...formData, challengeType: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="1-Phase">1-Phase</option>
                      <option value="2-Phase">2-Phase</option>
                      <option value="3-Phase">3-Phase</option>
                      <option value="Instant Funded">Instant Funded</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Challenge Phase</label>
                    <select
                      name="challengePhase"
                      value={formData.challengePhase}
                      onChange={e => setFormData({...formData, challengePhase: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="Phase 1">Phase 1</option>
                      <option value="Phase 2 / Verification">Phase 2 / Verification</option>
                      <option value="Funded Account">Funded Account</option>
                      <option value="Passed">Passed</option>
                      <option value="Failed">Failed</option>
                      <option value="Breached">Breached</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Profit Target % *</label>
                    <input
                      type="number"
                      name="profitTargetPercent"
                      value={formData.profitTargetPercent}
                      onChange={e => setFormData({...formData, profitTargetPercent: parseFloat(e.target.value) || 0})}
                      required
                      step="0.1"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Daily Loss Type</label>
                    <select
                      name="dailyLossType"
                      value={formData.dailyLossType}
                      onChange={e => setFormData({...formData, dailyLossType: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="percent">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Daily Loss Value *</label>
                    <input
                      type="number"
                      name="dailyLossValue"
                      value={formData.dailyLossValue}
                      onChange={e => setFormData({...formData, dailyLossValue: parseFloat(e.target.value) || 0})}
                      required
                      step="0.1"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Daily Loss Baseline</label>
                    <select
                      name="dailyLossBaseline"
                      value={formData.dailyLossBaseline}
                      onChange={e => setFormData({...formData, dailyLossBaseline: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="start_of_day_equity">Start of Day Equity</option>
                      <option value="start_of_day_balance">Start of Day Balance</option>
                      <option value="initial_balance">Initial Balance</option>
                      <option value="fixed_threshold">Fixed Threshold</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        name="includeFloatingInDailyLoss"
                        checked={formData.includeFloatingInDailyLoss}
                        onChange={e => setFormData({...formData, includeFloatingInDailyLoss: e.target.checked})}
                        style={{ width: '16px', height: '16px', accentColor: '#00FF88' }}
                      />
                      <span style={{ fontSize: '0.8rem', color: '#D1D5DB' }}>Include Floating P&L in Daily Loss</span>
                    </label>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Max Drawdown Type</label>
                    <select
                      name="maxDrawdownType"
                      value={formData.maxDrawdownType}
                      onChange={e => setFormData({...formData, maxDrawdownType: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="percent">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Max Drawdown Value *</label>
                    <input
                      type="number"
                      name="maxDrawdownValue"
                      value={formData.maxDrawdownValue}
                      onChange={e => setFormData({...formData, maxDrawdownValue: parseFloat(e.target.value) || 0})}
                      required
                      step="0.1"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Drawdown Calculation</label>
                    <select
                      name="drawdownCalcType"
                      value={formData.drawdownCalcType}
                      onChange={e => setFormData({...formData, drawdownCalcType: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="static">Static</option>
                      <option value="eod_trailing">End-of-Day Trailing</option>
                      <option value="intraday_trailing">Intraday Trailing</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Trailing Reference</label>
                    <select
                      name="trailingReference"
                      value={formData.trailingReference}
                      onChange={e => setFormData({...formData, trailingReference: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="balance">Balance</option>
                      <option value="equity">Equity</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Min Trading Days *</label>
                    <input
                      type="number"
                      name="minTradingDays"
                      value={formData.minTradingDays}
                      onChange={e => setFormData({...formData, minTradingDays: parseInt(e.target.value) || 0})}
                      required
                      min="0"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Max Trading Days</label>
                    <input
                      type="number"
                      name="maxTradingDays"
                      value={formData.maxTradingDays}
                      onChange={e => setFormData({...formData, maxTradingDays: e.target.value})}
                      min="0"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Consistency Enabled</label>
                    <select
                      name="consistencyEnabled"
                      value={formData.consistencyEnabled.toString()}
                      onChange={e => setFormData({...formData, consistencyEnabled: e.target.value === 'true'})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Max Consistency %</label>
                    <input
                      type="number"
                      name="maxConsistencyPercent"
                      value={formData.maxConsistencyPercent}
                      onChange={e => setFormData({...formData, maxConsistencyPercent: parseFloat(e.target.value) || 0})}
                      step="0.1"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Profit Split %</label>
                    <input
                      type="number"
                      name="profitSplitPercent"
                      value={formData.profitSplitPercent}
                      onChange={e => setFormData({...formData, profitSplitPercent: parseFloat(e.target.value) || 0})}
                      required
                      step="0.1"
                      min="0"
                      max="100"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Timezone</label>
                    <select
                      name="timezone"
                      value={formData.timezone}
                      onChange={e => setFormData({...formData, timezone: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">America/New_York (EST/EDT)</option>
                      <option value="America/Chicago">America/Chicago (CST/CDT)</option>
                      <option value="America/Denver">America/Denver (MST/MDT)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                      <option value="Europe/London">Europe/London (GMT/BST)</option>
                      <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                      <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                      <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                      <option value="Australia/Sydney">Australia/Sydney (AEST/AEDT)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Daily Reset Time (HH:MM)</label>
                    <input
                      type="time"
                      name="dailyResetTime"
                      value={formData.dailyResetTime}
                      onChange={e => setFormData({...formData, dailyResetTime: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        name="allowOpenProfitsForTarget"
                        checked={formData.allowOpenProfitsForTarget}
                        onChange={e => setFormData({...formData, allowOpenProfitsForTarget: e.target.checked})}
                        style={{ width: '16px', height: '16px', accentColor: '#00FF88' }}
                      />
                      <span style={{ fontSize: '0.8rem', color: '#D1D5DB' }}>Allow Open Profits to Count Towards Target</span>
                    </label>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Start Date *</label>
                    <input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={e => setFormData({...formData, startDate: e.target.value})}
                      required
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>End Date (Optional)</label>
                    <input
                      type="date"
                      name="endDate"
                      value={formData.endDate}
                      onChange={e => setFormData({...formData, endDate: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <button
                    type="button"
                    onClick={() => { setShowAddModal(false); setEditingAccountId(null); }}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#9CA3AF', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ background: 'linear-gradient(135deg, #00FF88 0%, #00CC6A 100%)', border: 'none', color: '#000', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    {editingAccountId ? 'Update Account' : 'Create Account'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PropFirmOverview;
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

const MetricCard = ({ label, value, prefix = '', suffix = '', color = '#c9a84c', glow = 'rgba(201,168,76,0.4)', trend, subLabel, warning = false }) => (
  <motion.div
    whileHover={{ y: -4, boxShadow: `0 12px 40px ${glow}` }}
    style={{
      background: warning ? 'rgba(224,62,62,0.05)' : 'rgba(26,24,23,0.8)',
      border: warning ? '1px solid rgba(224,62,62,0.2)' : '1px solid rgba(255,255,255,0.05)',
      borderRadius: '16px',
      padding: '20px 16px',
      textAlign: 'center',
      cursor: 'pointer',
      transition: 'all 0.3s',
      boxShadow: warning ? '0 4px 20px rgba(224,62,62,0.2)' : '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)'
    }}
  >
    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '8px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
      {label}
    </div>
    <div style={{ color: warning ? '#e03e3e' : color, fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '-0.02em' }}>
      {prefix}{value}{suffix}
    </div>
    {trend !== undefined && (
      <div style={{ marginTop: '8px', fontSize: '0.75rem', color: trend >= 0 ? '#28c849' : '#e03e3e' }}>
        {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(2)}%
      </div>
    )}
    {subLabel && (
      <div style={{ marginTop: '4px', fontSize: '0.65rem', color: '#7a7a7a' }}>
        {subLabel}
      </div>
    )}
  </motion.div>
);

const ProgressBar = ({ value, max = 100, color = '#c9a84c', bgColor = 'rgba(255,255,255,0.05)', height = 8, showLabel = true, label = '', warning = false }) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const isWarning = warning || percentage >= 80;

  return (
    <div style={{ width: '100%' }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
          <span style={{ color: '#7a7a7a' }}>{label}</span>
          <span style={{ color: isWarning ? '#e03e3e' : color, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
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
            background: isWarning ? 'linear-gradient(90deg, #e03e3e, #e03e3eCC)' : `linear-gradient(90deg, ${color}, ${color}CC)`,
            borderRadius: height / 2,
            boxShadow: isWarning ? `0 0 10px rgba(224,62,62,0.5)` : `0 0 10px ${color}80`
          }}
        />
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

  // Helper: format number with currency
  const fmt = (v) => formatCurrency(v, m?.account?.currency);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 700, background: 'linear-gradient(135deg, #ffffff 0%, #c9a84c 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Prop Firm Overview
          </h1>
          <p style={{ margin: 0, color: '#7a7a7a', fontSize: '0.9rem' }}>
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
              background: 'linear-gradient(135deg, #c9a84c 0%, #a88a3e 100%)',
              border: 'none',
              color: '#0d0d0d',
              padding: '12px 24px',
              borderRadius: '12px',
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
        <div style={{ background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <span style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Active Account:</span>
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
                  padding: '10px 20px',
                  background: selectedAccountId === acc.id ? 'rgba(201,168,76,0.1)' : 'rgba(255,255,255,0.03)',
                  border: selectedAccountId === acc.id ? '1px solid rgba(201,168,76,0.3)' : '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '12px',
                  color: selectedAccountId === acc.id ? '#c9a84c' : '#f0f0f0',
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
        <div style={{ padding: '40px', textAlign: 'center', color: '#7a7a7a' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏢</div>
          <h2 style={{ margin: '0 0 8px 0', color: '#f0f0f0' }}>Select an Account</h2>
          <p style={{ margin: '0 0 24px 0' }}>Choose an account from the selector above to view metrics</p>
        </div>
      )}

      {!m && !loading && accounts.length === 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7a7a7a' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏢</div>
          <h2 style={{ margin: '0 0 8px 0', color: '#f0f0f0' }}>No Prop Firm Accounts</h2>
          <p style={{ margin: '0 0 24px 0' }}>Create your first prop firm challenge account to start tracking</p>
          <button
            onClick={() => { setEditingAccountId(null); setShowAddModal(true); }}
            style={{
              background: 'linear-gradient(135deg, #c9a84c 0%, #a88a3e 100%)',
              border: 'none',
              color: '#0d0d0d',
              padding: '14px 28px',
              borderRadius: '12px',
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
            <MetricCard
              label="Account Balance"
              value={fmt(m.currentBalance)}
              prefix="$"
              color={m.currentBalance >= m.account.initialBalance ? '#28c849' : '#e03e3e'}
              glow={m.currentBalance >= m.account.initialBalance ? 'rgba(40,200,73,0.4)' : 'rgba(224,62,62,0.4)'}
            />
            <MetricCard
              label="Equity (w/ Floating)"
              value={fmt(m.currentEquity)}
              prefix="$"
              color='#3a9b9f'
              glow='rgba(58,155,159,0.4)'
            />
            <MetricCard
              label="Net Profit"
              value={fmt(m.totalRealizedPnl)}
              prefix={m.totalRealizedPnl >= 0 ? '+$' : '-$'}
              color={m.totalRealizedPnl >= 0 ? '#28c849' : '#e03e3e'}
              glow={m.totalRealizedPnl >= 0 ? 'rgba(40,200,73,0.4)' : 'rgba(224,62,62,0.4)'}
            />
            <MetricCard
              label="Today's P&L"
              value={fmt(m.dailyLoss?.netPnl)}
              prefix={m.dailyLoss?.netPnl >= 0 ? '+$' : '-$'}
              color={m.dailyLoss?.netPnl >= 0 ? '#28c849' : '#e03e3e'}
              warning={m.dailyLoss?.breached}
            />
          </div>

          {/* PERFORMANCE TRACKER SECTION */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: '#1a1817',
              border: '1px solid rgba(201,168,76,0.1)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
            }}
          >
            <h3 style={{ margin: '0 0 20px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              PERFORMANCE SUMMARY
            </h3>

            {/* Performance Summary Metrics */}
            {performanceSummary && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Total Net Profit</div>
                  <div style={{ color: performanceSummary.grossProfit >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.grossProfit)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Gross Profit</div>
                  <div style={{ color: '#28c849', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.grossProfit)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Gross Loss</div>
                  <div style={{ color: '#e03e3e', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.grossLoss)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Total Trades</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.totalTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Winning Trades</div>
                  <div style={{ color: '#28c849', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.winningTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Losing Trades</div>
                  <div style={{ color: '#e03e3e', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.losingTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Break-even</div>
                  <div style={{ color: '#7a7a7a', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.breakEvenTrades}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Win Rate</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.winRate.toFixed(1)}%
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Profit Factor</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {performanceSummary.profitFactor.toFixed(2)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Avg Win</div>
                  <div style={{ color: '#28c849', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.avgWin)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Avg Loss</div>
                  <div style={{ color: '#e03e3e', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.avgLoss)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Total Commissions</div>
                  <div style={{ color: '#7a7a7a', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.totalCommissions)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px' }}>Total Swaps</div>
                  <div style={{ color: '#7a7a7a', fontSize: '1.3rem', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(performanceSummary.totalSwaps)}
                  </div>
                </div>
              </div>
            )}

            {/* PERFORMANCE CHARTS */}
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ margin: '0 0 12px 0', color: '#7a7a7a', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                PERFORMANCE CHARTS
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <h5 style={{ margin: '0 0 8px 0', color: '#7a7a7a', fontSize: '0.65rem', letterSpacing: '0.08em' }}>Equity Curve</h5>
                  <p style={{ color: '#7a7a7a', fontSize: '0.8rem' }}>Historical equity data will appear here as you trade</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <h5 style={{ margin: '0 0 8px 0', color: '#7a7a7a', fontSize: '0.65rem', letterSpacing: '0.08em' }}>Cumulative P&L</h5>
                  <p style={{ color: '#7a7a7a', fontSize: '0.8rem' }}</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <h5 style={{ margin: '0 0 8px 0', color: '#7a7a7a', fontSize: '0.65rem', letterSpacing: '0.08em' }}>Daily P&L</h5>
                  <p style={{ color: '#7a7a7a', fontSize: '0.8rem' }}</p>
                </div>
              </div>
            </div>

            {/* TRADE ACTIVITY */}
            <div>
              <h4 style={{ margin: '0 0 12px 0', color: '#7a7a7a', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                TRADE ACTIVITY
              </h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                      <th style={{ padding: '12px 16px' }}>Symbol</th>
                      <th style={{ padding: '12px 16px' }}>Direction</th>
                      <th style={{ padding: '12px 16x' }}>Entry</th>
                      <th style={{ padding: '12px 16x' }}>Exit</th>
                      <th style={{ padding: '12px 16x', textAlign: 'right' }}>Net P&L</th>
                      <th style={{ padding: '12px 16x' }}>Trade Result</th>
                      <th style={{ padding: '12px 16x' }}>Date</th>
                      <th style={{ padding: '12px 16x' }}>Strategy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(trades || []).filter(t => t.propAccountId === m.account.id).slice(0, 10).map((t, i) => (
                      <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '12px 16px', color: '#f0f0f0', fontWeight: 600 }}>{t.symbol}</td>
                        <td style={{ padding: '12px 16px', color: t.direction === 'LONG' ? '#28c849' : '#e03e3e' }}>{t.direction}</td>
                        <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{t.entryPrice || '-'}</td>
                        <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{t.exitPrice || '-'}</td>
                        <td style={{ padding: '12px 16x', textAlign: 'right', fontWeight: 700, color: (parseFloat(t.profitLoss) || 0) >= 0 ? '#28c849' : '#e03e3e' }}>
                          {(parseFloat(t.profitLoss) || 0) >= 0 ? '+' : ''}{formatCurrency(parseFloat(t.profitLoss) || 0)}
                        </td>
                        <td style={{ padding: '12px 16x', color: (parseFloat(t.profitLoss) || 0) >= 0 ? '#28c849' : '#e03e3e' }}>
                          {parseFloat(t.profitLoss || 0) > 0 ? 'WIN' : parseFloat(t.profitLoss || 0) < 0 ? 'LOSS' : 'BE'}
                        </td>
                        <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{t.entryTime ? new Date(t.entryTime).toLocaleDateString() : '-'}</td>
                        <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{t.model || t.strategy || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FILTERS */}
            <div style={{ marginTop: '24px' }}>
              <h4 style={{ margin: '0 0 12px 0', color: '#7a7a7a', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                FILTERS
              </h4>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <span style={{ color: '#7a7a7a', fontSize: '0.75rem' }}>Account: {selectedAccount ? `${selectedAccount.propFirmName} - ${selectedAccount.accountName}` : '-'}</span>
                <span style={{ color: '#7a7a7a', fontSize: '0.75rem' }}>Date Range: All</span>
                <span style={{ color: '#7a7a7a', fontSize: '0.75rem' }}>Symbol: All</span>
                <span style={{ color: '#7a7a7a', fontSize: '0.75rem' }}>Strategy: All</span>
                <span style={{ color: '#7a7a7a', fontSize: '0.75rem' }}>Result: All</span>
              </div>
            </div>
          </motion.div>

          {/* Main Content Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
            {/* Left Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Profit Target */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  background: '#1a1817',
                  border: '1px solid rgba(201,168,76,0.1)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Profit Target Progress
                  </h3>
                  <span style={{
                    background: m.profitTarget.targetCompleted ? 'rgba(40,200,73,0.1)' : 'rgba(255,255,255,0.05)',
                    color: m.profitTarget.targetCompleted ? '#28c849' : '#7a7a7a',
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '0.65rem',
                    fontWeight: 600
                  }}>
                    {m.profitTarget.targetCompleted ? 'TARGET REACHED' : 'IN PROGRESS'}
                  </span>
                </div>

                <ProgressBar
                  value={m.profitTarget.targetProgress}
                  max={100}
                  color='#28c849'
                  height={12}
                  label={`Target Progress: ${m.profitTarget.targetProgress.toFixed(1)}%`}
                  warning={m.profitTarget.targetProgress >= 80}
                />

                <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Target Amount</div>
                    <div style={{ color: '#f0f0f0', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {fmt(m.profitTarget.targetAmount)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Achieved</div>
                    <div style={{ color: m.profitTarget.achievedProfit >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {fmt(m.profitTarget.achievedProfit)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Remaining</div>
                    <div style={{ color: '#e03e3e', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                      {fmt(m.profitTarget.remainingTarget)}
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
                  background: '#1a1817',
                  border: m.dailyLoss?.breached ? '1px solid rgba(224,62,62,0.2)' : '1px solid rgba(201,168,76,0.1)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: m.dailyLoss?.breached ? '0 4px 24px rgba(224,62,62,0.1), inset 0 1px 0 rgba(255,255,255,0.04)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Daily Drawdown
                  </h3>
                  <span style={{
                    background: m.dailyLoss?.breached ? 'rgba(224,62,62,0.1)' : 'rgba(201,168,76,0.05)',
                    color: m.dailyLoss?.breached ? '#e03e3e' : '#c9a84c',
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '0.65rem',
                    fontWeight: 600
                  }}>
                    {m.dailyLoss?.breached ? 'BREACHED ⚠️' : `${m.dailyLoss?.utilizationPercent?.toFixed(1) || 0}% Used`}
                  </span>
                </div>

                <ProgressBar
                  value={m.dailyLoss?.used}
                  max={m.dailyLoss?.limit}
                  color='#e03e3e'
                  height={12}
                  label={`Daily Loss Limit: ${fmt(m.dailyLoss?.limit)}`}
                  warning={m.dailyLoss?.breached || m.dailyLoss?.utilizationPercent >= 80}
                />

                <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Realized P&L</span>
                    <span style={{ color: m.dailyLoss?.realizedPnl >= 0 ? '#28c849' : '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss?.realizedPnl >= 0 ? '+' : ''}{fmt(m.dailyLoss?.realizedPnl)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Floating P&L</span>
                    <span style={{ color: m.dailyLoss?.floatingPnl >= 0 ? '#28c849' : '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss?.floatingPnl >= 0 ? '+' : ''}{fmt(m.dailyLoss?.floatingPnl)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Fees (Comm+Swap)</span>
                    <span style={{ color: '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      -{fmt(m.dailyLoss?.commissions + m.dailyLoss?.swaps)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Net P&L</span>
                    <span style={{ color: m.dailyLoss?.netPnl >= 0 ? '#28c849' : '#e03e3e', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                      {m.dailyLoss?.netPnl >= 0 ? '+' : ''}{fmt(m.dailyLoss?.netPnl)}
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Max Drawdown */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              style={{
                background: '#1a1817',
                border: m.maxDrawdown?.breached ? '1px solid rgba(224,62,62,0.2)' : '1px solid rgba(201,168,76,0.1)',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: m.maxDrawdown?.breached ? '0 4px 24px rgba(224,62,62,0.1), inset 0 1px 0 rgba(255,255,255,0.04)' : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Max Drawdown ({m.maxDrawdown?.type.replace('_', ' ').toUpperCase()})
                </h3>
                <span style={{
                  background: m.maxDrawdown?.breached ? 'rgba(224,62,62,0.1)' : 'rgba(201,168,76,0.1)',
                  color: m.maxDrawdown?.breached ? '#e03e3e' : '#7a7a7c',
                  padding: '6px 12px',
                  borderRadius: '12px',
                  fontSize: '0.65rem',
                  fontWeight: 600
                }}>
                  {m.maxDrawdown?.breached ? 'BREACHED ⚠️' : 'SAFE'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Current Drawdown</div>
                  <div style={{ color: '#e03e3e', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(m.maxDrawdown?.currentDrawdown)}
                  </div>
                </div>
                <div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Remaining Allowance</div>
                  <div style={{ color: m.maxDrawdown?.remainingAllowance >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(m.maxDrawdown?.remainingAllowance)}
                  </div>
                </div>
              </div>

              <ProgressBar
                value={m.maxDrawdown?.currentDrawdown}
                max={m.maxDrawdown?.limit}
                color='#7a7a7c'
                height={12}
                label={`Max Drawdown Limit: ${fmt(m.maxDrawdown?.limit)} (High Watermark: ${fmt(m.maxDrawdown?.highWatermark)})`}
                warning={m.maxDrawdown?.breached || m.maxDrawdown?.currentDrawdown >= m.maxDrawdown?.limit * 0.8}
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
                background: '#1a1817',
                border: '1px solid rgba(201,168,76,0.1)',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
              }}
            >
              <h3 style={{ margin: '0 0 20px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Challenge Status
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Current Phase</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.2rem' }}>{getPhaseIcon(m.account.challengePhase)}</span>
                    <span style={{ color: '#f0f0f0', fontSize: '1rem', fontWeight: 700 }}>{m.account.challengePhase}</span>
                  </div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Account Status</div>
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
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Profit Split</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {m.account.profitSplitPercent}%
                  </div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Currency</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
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
                background: '#1a1817',
                border: '1px solid rgba(201,168,76,0.1)',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
              }}
            >
              <h3 style={{ margin: '0 0 20px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Trading Days Progress
              </h3>
              <div style={{ marginBottom: '16px' }}>
                <ProgressBar
                  value={m.tradingDays?.actual}
                  max={m.tradingDays?.minimumRequired}
                  color='#c9a84c'
                  height={10}
                  label={`Trading Days: ${m.tradingDays?.actual} / ${m.tradingDays?.minimumRequired} required`}
                  warning={m.tradingDays?.actual < m.tradingDays?.minimumRequired}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03' }}>
                  <div style={{ color: '#28c849', fontSize: '1.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays?.profitable}</div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Profitable</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03' }}>
                  <div style={{ color: '#e03e3e', fontSize: '1.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays?.losing}</div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Losing</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03' }}>
                  <div style={{ color: '#f2994a', fontSize: '1.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays?.breakeven}</div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Breakeven</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03' }}>
                  <div style={{ color: '#c9a84c', fontSize: '1.2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{m.tradingDays?.actual}</div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.6rem', textTransform: 'uppercase' }}>Total Days</div>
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
                  background: '#1a1817',
                  border: m.consistency?.consistencyPassed ? '1px solid rgba(40,200,73,0.15)' : '1px solid rgba(224,62,62,0.2)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Consistency Rule
                  </h3>
                  <span style={{
                    background: m.consistency?.consistencyPassed ? 'rgba(40,200,73,0.1)' : 'rgba(224,62,62,0.1)',
                    color: m.consistency?.consistencyPassed ? '#28c849' : '#e03e3e',
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '0.65rem',
                    fontWeight: 600
                  }}>
                    {m.consistency?.consistencyPassed ? 'PASSED ✓' : 'VIOLATION ⚠️'}
                  </span>
                </div>
                <ProgressBar
                  value={m.consistency?.bestDayPercent}
                  max={m.consistency?.maxAllowedPercent}
                  color={m.consistency?.consistencyPassed ? '#28c849' : '#e03e3e'}
                  height={10}
                  label={`Best Day: ${m.consistency?.bestDayPercent.toFixed(1)}% of Total Profit (Max: ${m.consistency?.maxAllowedPercent}%)`}
                  warning={!m.consistency?.consistencyPassed}
                />
                <div style={{ marginTop: '12px', fontSize: '0.75rem', color: '#7a7a7a' }}>
                  Best Day: <span style={{ color: '#f0f0f0', fontWeight: 600 }}>{fmt(m.consistency?.bestProfitableDay)}</span> |
                  Total Profit: <span style={{ color: '#f0f0f0', fontWeight: 600 }}>{fmt(m.consistency?.totalNetProfit)}</span>
                  {m.consistency?.remainingProfitNeeded > 0 && (
                    <> | Need <span style={{ color: '#e03e3e', fontWeight: 600 }}>{fmt(m.consistency?.remainingProfitNeeded)}</span> more profit to satisfy rule</>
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
                background: '#1a1817',
                border: '1px solid rgba(224,153,74,0.1)',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
              }}
            >
              <h3 style={{ margin: '0 0 20px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Funded Account & Payouts
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Funded Profit</div>
                  <div style={{ color: m.fundedAccount?.totalFundedProfit >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.1rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(m.fundedAccount?.totalFundedProfit)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Eligible for Payout</div>
                  <div style={{ color: '#f2994a', fontSize: '1.1rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(m.fundedAccount?.eligibleProfit)}
                  </div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '4px' }}>Your Share ({m.fundedAccount?.profitSplitPercent || 80}%)</div>
                  <div style={{ color: '#f0f0f0', fontSize: '1.1rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                    {fmt(m.fundedAccount?.potentialTraderPayout)}
                  </div>
                </div>
              </div>

              {m.fundedAccount?.payoutHistory?.length > 0 && (
                <div>
                  <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.08em' }}>Payout History</div>
                  <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '10px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                      <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                          <th style={{ padding: '10px 12x' }}>Date</th>
                          <th style={{ padding: '10px 12x' }}>Total Profit</th>
                          <th style={{ padding: '10px 12x', textAlign: 'right' }}>Your Share</th>
                          <th style={{ padding: '10px 12x', textAlign: 'right' }}>Firm Share</th>
                          <th style={{ padding: '10px 12x' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.fundedAccount?.payoutHistory?.slice(0, 5).map((p, i) => (
                          <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                            <td style={{ padding: '10px 12x', color: '#7a7a7a' }}>{new Date(p.payoutDate).toLocaleDateString()}</td>
                            <td style={{ padding: '10px 12x', color: '#f0f0f0', fontFamily: 'JetBrains Mono, monospace' }}>{fmt(p.totalProfit)}</td>
                            <td style={{ padding: '10px 12x', textAlign: 'right', color: '#28c849', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                              +{fmt(p.traderShare)}
                            </td>
                            <td style={{ padding: '10px 12x', textAlign: 'right', color: '#e03e3e', fontFamily: 'JetBrains Mono, monospace' }}>
                              {fmt(p.firmShare)}
                            </td>
                            <td style={{ padding: '10px 12x' }}>
                              <span style={{
                                background: p.status === 'Completed' ? 'rgba(40,200,73,0.1)' : 'rgba(255,255,255,0.1)',
                                color: p.status === 'Completed' ? '#28c849' : '#7a7a7a',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '0.6rem',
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
            background: '#1a1817',
            border: '1px solid rgba(255,255,255,0.04)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Equity Curve
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={[]}> {/* Would need historical snapshot data */}
              <defs>
                <linearGradient id="equityColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor='#28c849' stopOpacity={0.4} />
                  <stop offset="100%" stopColor='#28c849' stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <XAxis dataKey="date" stroke="#7a7a7a" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis stroke="#7a7a7a" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0d111c', border: '1px solid rgba(40,200,73,0.2)', borderRadius: '8px', fontSize: '0.8rem' }} />
              <Area type="monotone" dataKey="equity" stroke="#28c849" strokeWidth={2} fill="url(#equityColor)" />
            </ResponsiveContainer>
            <p style={{ margin: '12px 0 0 0', color: '#7a7a7a', fontSize: '0.75rem', textAlign: 'center' }}>
              Historical equity data will appear here as you trade
            </p>
          </motion.div>
        </>
      </>
    </div>
  );
};

export default PropFirmOverview;
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (value, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value || 0);
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const PayoutTracker = ({ trades = [], selectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localAccountId, setLocalAccountId] = useState(selectedAccountId);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    totalProfit: '',
    payoutDate: new Date().toISOString().split('T')[0],
    status: 'Completed',
    notes: ''
  });
  const [payouts, setPayouts] = useState([]);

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
        if (data.fundedAccount?.payoutHistory) {
          setPayouts(data.fundedAccount.payoutHistory);
        }
      }
    } catch (err) {
      console.error('Failed to fetch metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayouts = async (accountId) => {
    try {
      const res = await fetch(`${API}/prop-accounts/${accountId}/payouts`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPayouts(data);
      }
    } catch (err) {
      console.error('Failed to fetch payouts:', err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (localAccountId) {
      fetchMetrics(localAccountId);
      fetchPayouts(localAccountId);
    }
  }, [localAccountId]);

  useEffect(() => {
    if (selectedAccountId && selectedAccountId !== localAccountId) {
      setLocalAccountId(selectedAccountId);
    }
  }, [selectedAccountId]);

  const handleAddPayout = async (e) => {
    e.preventDefault();
    if (!payoutForm.totalProfit) return;

    try {
      const res = await fetch(`${API}/prop-accounts/${localAccountId}/payouts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          totalProfit: parseFloat(payoutForm.totalProfit),
          payoutDate: payoutForm.payoutDate,
          status: payoutForm.status,
          notes: payoutForm.notes
        })
      });
      if (res.ok) {
        setShowPayoutModal(false);
        setPayoutForm({ totalProfit: '', payoutDate: new Date().toISOString().split('T')[0], status: 'Completed', notes: '' });
        fetchMetrics(localAccountId);
        fetchPayouts(localAccountId);
      }
    } catch (err) {
      console.error('Failed to add payout:', err);
    }
  };

  if (!metrics && !loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>💰</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Payout Tracker</h2>
        <p style={{ margin: '0 0 24px 0' }}>Select a prop firm account to track payouts and withdrawals</p>
      </div>
    );
  }

  const m = metrics;
  const funded = m?.fundedAccount;
  const account = m?.account;

  const totalWithdrawn = payouts.reduce((sum, p) => sum + parseFloat(p.totalProfit || 0), 0);
  const totalTraderReceived = payouts.reduce((sum, p) => sum + parseFloat(p.traderShare || 0), 0);
  const totalFirmReceived = payouts.reduce((sum, p) => sum + parseFloat(p.firmShare || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #F2994A 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Payout Tracker
          </h1>
          <p style={{ margin: 0, color: '#9B9A97', fontSize: '0.9rem' }}>
            Track funded account profits, payouts, and profit splits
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
          <button
            onClick={() => setShowPayoutModal(true)}
            style={{
              background: 'linear-gradient(135deg, #F2994A 0%, #E67E22 100%)',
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
            <span>+</span> Record Payout
          </button>
        </div>
      </div>

      {/* Funded Account Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(242,153,74,0.2)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(242,153,74,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Total Funded Profit
          </h3>
          <div style={{ color: funded?.totalFundedProfit >= 0 ? '#00FF88' : '#FF3333', fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(funded?.totalFundedProfit || 0, account?.currency).replace('$', '')}
          </div>
          <div style={{ marginTop: '8px', color: '#9CA3AF', fontSize: '0.8rem' }}>
            Initial Balance: {formatCurrency(account?.initialBalance || 0, account?.currency)} → Current: {formatCurrency(m?.currentEquity || 0, account?.currency)}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(0,255,136,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,255,136,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Eligible for Payout
          </h3>
          <div style={{ color: '#F2994A', fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(funded?.eligibleProfit || 0, account?.currency).replace('$', '')}
          </div>
          <div style={{ marginTop: '8px', color: '#9CA3AF', fontSize: '0.8rem' }}>
            Profit not yet withdrawn
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(0,255,136,0.12)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,255,136,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Your Potential Share ({funded?.profitSplitPercent || 80}%)
          </h3>
          <div style={{ color: '#00FF88', fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(funded?.potentialTraderPayout || 0, account?.currency).replace('$', '')}
          </div>
          <div style={{ marginTop: '8px', color: '#9CA3AF', fontSize: '0.8rem' }}>
            Firm's Share: {formatCurrency(funded?.potentialFirmShare || 0, account?.currency)}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(45,156,219,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(45,156,219,0.1), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Total Withdrawn
          </h3>
          <div style={{ color: '#3b82f6', fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
            {formatCurrency(totalWithdrawn, account?.currency).replace('$', '')}
          </div>
          <div style={{ marginTop: '8px', color: '#9CA3AF', fontSize: '0.8rem', display: 'flex', gap: '16px', fontSize: '0.75rem' }}>
            <span>Your: <strong style={{ color: '#00FF88' }}>{formatCurrency(totalTraderReceived, account?.currency)}</strong></span>
            <span>Firm: <strong style={{ color: '#FF3333' }}>{formatCurrency(totalFirmReceived, account?.currency)}</strong></span>
          </div>
        </motion.div>
      </div>

      {/* Payout History */}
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Payout History
          </h3>
          <span style={{ color: '#9CA3AF', fontSize: '0.8rem' }}>
            {payouts.length} payout(s) recorded
          </span>
        </div>

        {payouts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6B7280' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>💸</div>
            <h4 style={{ margin: '0 0 8px 0', color: '#9B9A97' }}>No Payouts Recorded</h4>
            <p style={{ margin: 0 }}>Click "Record Payout" to log your first withdrawal</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#9B9A97', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px' }}>Date</th>
                  <th style={{ padding: '14px 16px' }}>Total Profit</th>
                  <th style={{ padding: '14px 16px', textAlign: 'right' }}>Your Share ({funded?.profitSplitPercent || 80}%)</th>
                  <th style={{ padding: '14px 16px', textAlign: 'right' }}>Firm Share ({100 - (funded?.profitSplitPercent || 80)}%)</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                  <th style={{ padding: '14px 16px' }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p, i) => (
                  <motion.tr
                    key={p.id || i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}
                  >
                    <td style={{ padding: '14px 16px', color: '#D1D5DB', fontWeight: 500 }}>
                      {formatDate(p.payoutDate)}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#FFF', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                      {formatCurrency(p.totalProfit, account?.currency)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#00FF88', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700 }}>
                      +{formatCurrency(p.traderShare, account?.currency)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#FF3333', fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatCurrency(p.firmShare, account?.currency)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        background: p.status === 'Completed' ? 'rgba(0,255,136,0.2)' : p.status === 'Approved' ? 'rgba(45,156,219,0.2)' : p.status === 'Requested' ? 'rgba(242,153,74,0.2)' : 'rgba(255,51,51,0.2)',
                        color: p.status === 'Completed' ? '#00FF88' : p.status === 'Approved' ? '#2D9CDB' : p.status === 'Requested' ? '#F2994A' : '#FF3333',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#9CA3AF', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.notes || '—'}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Payout Eligibility & Rules */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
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
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Payout Eligibility Check
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <EligibilityCheck
              label="Profit Target Reached"
              passed={m?.profitTarget?.targetCompleted}
              detail={m?.profitTarget?.targetCompleted ? 'Target achieved' : `${m?.profitTarget?.targetProgress?.toFixed(1) || 0}% complete`}
            />
            <EligibilityCheck
              label="Minimum Trading Days"
              passed={(m?.tradingDays?.actual || 0) >= (m?.account?.minTradingDays || 5)}
              detail={`${m?.tradingDays?.actual || 0} / ${m?.account?.minTradingDays || 5} days`}
            />
            <EligibilityCheck
              label="No Daily Drawdown Breach"
              passed={!m?.dailyLoss?.breached}
              detail={m?.dailyLoss?.breached ? 'Daily loss limit breached' : `${m?.dailyLoss?.utilizationPercent?.toFixed(1) || 0}% used`}
            />
            <EligibilityCheck
              label="No Max Drawdown Breach"
              passed={!m?.maxDrawdown?.breached}
              detail={m?.maxDrawdown?.breached ? 'Max drawdown breached' : 'Within limits'}
            />
            <EligibilityCheck
              label="Consistency Rule"
              passed={!m?.account?.consistencyEnabled || m?.consistency?.consistencyPassed}
              detail={m?.account?.consistencyEnabled ? (m?.consistency?.consistencyPassed ? 'Passed' : `Best day: ${m?.consistency?.bestDayPercent?.toFixed(1) || 0}%`) : 'Not required'}
            />
            <EligibilityCheck
              label="Challenge Phase Complete"
              passed={m?.account?.status === 'Funded Account' || m?.account?.status === 'Passed'}
              detail={`Current: ${m?.account?.status || 'Phase 1'}`}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(13,17,28,0.95)',
            border: '1px solid rgba(242,153,74,0.15)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)'
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Profit Split Configuration
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>Your Share</span>
                <span style={{ color: '#00FF88', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                  {funded?.profitSplitPercent || 80}%
                </span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  width: `${funded?.profitSplitPercent || 80}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #00FF88, #00CC6A)',
                  borderRadius: '4px'
                }} />
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>Firm Share</span>
                <span style={{ color: '#FF3333', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                  {100 - (funded?.profitSplitPercent || 80)}%
                </span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  width: `${100 - (funded?.profitSplitPercent || 80)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #FF3333, #FF6B6B)',
                  borderRadius: '4px'
                }} />
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)', fontSize: '0.8rem' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.65rem' }}>Example Calculation</div>
              <div style={{ color: '#D1D5DB', lineHeight: 1.8 }}>
                On a ${(funded?.eligibleProfit || 0).toLocaleString()} eligible profit:<br/>
                <span style={{ color: '#00FF88' }}>You receive: {formatCurrency(funded?.potentialTraderPayout || 0, account?.currency)}</span><br/>
                <span style={{ color: '#FF3333' }}>Firm receives: {formatCurrency(funded?.potentialFirmShare || 0, account?.currency)}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Challenge Progression */}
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
          Challenge Progression
        </h3>
        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '8px' }}>
          {[
            { phase: 'Phase 1', label: 'Challenge Start', status: 'completed', icon: '1️⃣' },
            { phase: 'Phase 2 / Verification', label: 'Verification', status: m?.account?.challengePhase === 'Phase 2 / Verification' || m?.account?.status === 'Funded Account' ? 'active' : m?.account?.status === 'Passed' || m?.account?.status === 'Funded Account' ? 'completed' : 'pending', icon: '2️⃣' },
            { phase: 'Funded Account', label: 'Funded', status: m?.account?.status === 'Funded Account' || m?.account?.status === 'Passed' ? 'active' : m?.account?.status === 'Passed' ? 'completed' : 'pending', icon: '💰' },
            { phase: 'Passed', label: 'Challenge Passed', status: m?.account?.status === 'Passed' ? 'active' : 'pending', icon: '✅' }
          ].map((step, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '140px', position: 'relative' }}>
              {i > 0 && (
                <div style={{ position: 'absolute', top: '24px', left: '-80px', width: '80px', height: '2px', background: i <= 1 ? 'linear-gradient(90deg, #00FF88, #00CC6A)' : i <= 2 ? 'linear-gradient(90deg, #F2994A, #E67E22)' : 'linear-gradient(90deg, #3b82f6, #2563eb)' }} />
              )}
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                background: step.status === 'completed' ? 'rgba(0,255,136,0.2)' : step.status === 'active' ? 'rgba(242,153,74,0.2)' : 'rgba(255,255,255,0.05)',
                border: step.status === 'completed' ? '2px solid #00FF88' : step.status === 'active' ? '2px solid #F2994A' : '2px solid rgba(255,255,255,0.1)',
                boxShadow: step.status === 'active' ? '0 0 20px rgba(242,153,74,0.4)' : step.status === 'completed' ? '0 0 20px rgba(0,255,136,0.3)' : 'none',
                zIndex: 1,
                transition: 'all 0.3s'
              }}>
                {step.icon}
              </div>
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <div style={{ color: step.status === 'completed' ? '#00FF88' : step.status === 'active' ? '#F2994A' : '#6B7280', fontWeight: 600, fontSize: '0.85rem' }}>
                  {step.label}
                </div>
                <div style={{ color: '#9CA3AF', fontSize: '0.65rem', marginTop: '2px' }}>
                  {step.phase}
                </div>
              </div>
              {step.status === 'completed' && (
                <div style={{ position: 'absolute', top: '24px', left: '50%', transform: 'translateX(-50%)', color: '#00FF88', fontSize: '1rem' }}>✓</div>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Add Payout Modal */}
      <AnimatePresence>
        {showPayoutModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex',
              justifyContent: 'center', alignItems: 'center', padding: '20px'
            }}
            onClick={(e) => { if(e.target === e.currentTarget) setShowPayoutModal(false); }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              style={{
                background: 'rgba(13,17,28,0.98)', border: '1px solid rgba(242,153,74,0.2)',
                borderRadius: '20px', width: '100%', maxWidth: '500px', maxHeight: '90vh',
                display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
                overflow: 'hidden',
                zIndex: 10000
              }}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#FFF' }}>Record New Payout</h2>
                <button
                  onClick={() => setShowPayoutModal(false)}
                  style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#FFF', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >✕</button>
              </div>

              <form onSubmit={handleAddPayout} style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Total Profit Amount *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={payoutForm.totalProfit}
                      onChange={e => setPayoutForm({...payoutForm, totalProfit: e.target.value})}
                      required
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                      placeholder={`Max eligible: ${formatCurrency(funded?.eligibleProfit || 0, account?.currency)}`}
                    />
                    <div style={{ marginTop: '4px', fontSize: '0.7rem', color: '#9CA3AF' }}>
                      Eligible profit: <strong style={{ color: '#F2994A' }}>{formatCurrency(funded?.eligibleProfit || 0, account?.currency)}</strong>
                      {payoutForm.totalProfit && parseFloat(payoutForm.totalProfit) > (funded?.eligibleProfit || 0) && (
                        <span style={{ color: '#FF3333', marginLeft: '8px' }}>⚠️ Exceeds eligible amount</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Payout Date *</label>
                    <input
                      type="date"
                      value={payoutForm.payoutDate}
                      onChange={e => setPayoutForm({...payoutForm, payoutDate: e.target.value})}
                      required
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Status</label>
                    <select
                      value={payoutForm.status}
                      onChange={e => setPayoutForm({...payoutForm, status: e.target.value})}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem' }}
                    >
                      <option value="Requested">Requested</option>
                      <option value="Approved">Approved</option>
                      <option value="Completed">Completed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.08em' }}>Notes</label>
                    <textarea
                      value={payoutForm.notes}
                      onChange={e => setPayoutForm({...payoutForm, notes: e.target.value})}
                      rows={3}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', padding: '10px 12px', borderRadius: '8px', fontSize: '0.9rem', resize: 'vertical', fontFamily: 'inherit' }}
                      placeholder="Optional notes about this payout..."
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button
                      type="button"
                      onClick={() => setShowPayoutModal(false)}
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#9CA3AF', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!payoutForm.totalProfit || parseFloat(payoutForm.totalProfit) > (funded?.eligibleProfit || 0)}
                      style={{ background: 'linear-gradient(135deg, #F2994A 0%, #E67E22 100%)', border: 'none', color: '#000', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, opacity: !payoutForm.totalProfit || parseFloat(payoutForm.totalProfit) > (funded?.eligibleProfit || 0) ? 0.5 : 1 }}
                    >
                      Record Payout
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const EligibilityCheck = ({ label, passed, detail }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', border: `1px solid ${passed ? 'rgba(0,255,136,0.15)' : 'rgba(255,51,51,0.15)'}` }}>
    <div style={{
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: passed ? 'rgba(0,255,136,0.2)' : 'rgba(255,51,51,0.2)',
      color: passed ? '#00FF88' : '#FF3333',
      fontSize: '1.2rem'
    }}>
      {passed ? '✓' : '✕'}
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ color: '#FFF', fontWeight: 600, fontSize: '0.9rem' }}>{label}</div>
      <div style={{ color: passed ? '#00FF88' : '#FF3333', fontSize: '0.75rem', marginTop: '2px' }}>
        {detail}
      </div>
    </div>
    <div style={{
      width: '10px',
      height: '10px',
      borderRadius: '50%',
      background: passed ? '#00FF88' : '#FF3333',
      boxShadow: passed ? '0 0 8px #00FF88' : '0 0 8px #FF3333'
    }} />
  </div>
);

export default PayoutTracker;
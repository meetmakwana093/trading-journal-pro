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

const ChallengeSettings = ({ trades = [], selectedAccountId, onAccountChange }) => {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localAccountId, setLocalAccountId] = useState(selectedAccountId);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(null);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(null);
  const [activeTab, setActiveTab] = useState('general');

  const fetchAccounts = async () => {
    try {
      const res = await fetch(`${API}/prop-accounts`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
        if (data.length > 0) {
          if (!localAccountId) {
            setLocalAccountId(data[0].id);
          }
          const account = data.find(a => a.id === localAccountId) || data[0];
          setSelectedAccount(account);
        }
      }
    } catch (err) {
      console.error('Failed to fetch prop accounts:', err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccountId && selectedAccountId !== localAccountId) {
      setLocalAccountId(selectedAccountId);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    const account = accounts.find(a => a.id === localAccountId);
    if (account) {
      setSelectedAccount(account);
    }
  }, [localAccountId, accounts]);

  const handleUpdateAccount = async (field, value) => {
    if (!selectedAccount) return;

    const updatedData = { ...selectedAccount, [field]: value };
    try {
      const res = await fetch(`${API}/prop-accounts/${selectedAccount.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updatedData)
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedAccount(updated);
        setAccounts(accounts.map(a => a.id === selectedAccount.id ? updated : a));
      }
    } catch (err) {
      console.error('Failed to update account:', err);
    }
  };

  const handleDeleteAccount = async () => {
    if (!selectedAccount) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${selectedAccount.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setShowDeleteConfirm(null);
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to delete account:', err);
    }
  };

  const handleResetAccount = async () => {
    if (!selectedAccount) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${selectedAccount.id}/reset`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setShowResetConfirm(null);
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to reset account:', err);
    }
  };

  const handleArchiveAccount = async () => {
    if (!selectedAccount) return;
    try {
      const res = await fetch(`${API}/prop-accounts/${selectedAccount.id}/archive`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setShowArchiveConfirm(null);
        fetchAccounts();
      }
    } catch (err) {
      console.error('Failed to archive account:', err);
    }
  };

  if (!selectedAccount && accounts.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚙️</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Challenge Settings</h2>
        <p style={{ margin: '0 0 24px 0' }}>Create a prop firm account to configure challenge settings</p>
      </div>
    );
  }

  if (!selectedAccount) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9B9A97' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚙️</div>
        <h2 style={{ margin: '0 0 8px 0', color: '#FFF' }}>Loading...</h2>
      </div>
    );
  }

  const a = selectedAccount;

  const tabs = [
    { id: 'general', label: 'General', icon: '📋' },
    { id: 'risk', label: 'Risk Rules', icon: '🛡️' },
    { id: 'target', label: 'Profit Target', icon: '🎯' },
    { id: 'advanced', label: 'Advanced', icon: '⚙️' },
    { id: 'actions', label: 'Actions', icon: '⚡' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '1.8rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #8B5CF6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Challenge Settings
          </h1>
          <p style={{ margin: 0, color: '#9B9A97', fontSize: '0.9rem' }}>
            Configure prop firm challenge parameters and risk rules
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

      {/* Account Status Badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '16px 20px',
          background: 'rgba(13,17,28,0.95)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(0,255,136,0.2), rgba(45,156,219,0.2))',
            border: '1px solid rgba(0,255,136,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem'
          }}>
            {a.challengePhase === 'Phase 1' && '1️⃣'}
            {a.challengePhase === 'Phase 2 / Verification' && '2️⃣'}
            {a.challengePhase === 'Funded Account' && '💰'}
            {a.challengePhase === 'Passed' && '✅'}
            {a.challengePhase === 'Failed' && '❌'}
            {a.challengePhase === 'Breached' && '🚫'}
            {a.challengePhase === 'Archived' && '📦'}
          </div>
          <div>
            <div style={{ color: '#FFF', fontSize: '1.1rem', fontWeight: 700 }}>
              {a.propFirmName} - {a.accountName}
            </div>
            <div style={{ color: '#9CA3AF', fontSize: '0.8rem' }}>
              {a.accountNumber ? `Account: ${a.accountNumber}` : 'No account number'}
            </div>
          </div>
        </div>
        <span style={{
          background: a.status === 'Phase 1' ? 'rgba(45,156,219,0.2)' :
            a.status === 'Phase 2 / Verification' ? 'rgba(242,153,74,0.2)' :
            a.status === 'Funded Account' ? 'rgba(0,255,136,0.2)' :
            a.status === 'Passed' ? 'rgba(0,255,136,0.2)' :
            a.status === 'Failed' ? 'rgba(255,51,51,0.2)' :
            a.status === 'Breached' ? 'rgba(255,51,51,0.2)' :
            'rgba(155,154,151,0.2)',
          color: a.status === 'Phase 1' ? '#2D9CDB' :
            a.status === 'Phase 2 / Verification' ? '#F2994A' :
            a.status === 'Funded Account' ? '#00FF88' :
            a.status === 'Passed' ? '#00FF88' :
            a.status === 'Failed' ? '#FF3333' :
            a.status === 'Breached' ? '#FF3333' :
            '#9B9A97',
          padding: '6px 16px',
          borderRadius: '20px',
          fontSize: '0.75rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginLeft: 'auto'
        }}>
          {a.status}
        </span>
      </motion.div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '4px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', padding: '4px', border: '1px solid rgba(255,255,255,0.03)' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 16px',
              background: activeTab === tab.id ? 'rgba(0,255,136,0.1)' : 'transparent',
              border: 'none',
              borderRadius: '8px',
              color: activeTab === tab.id ? '#00FF88' : '#9CA3AF',
              fontSize: '0.85rem',
              fontWeight: activeTab === tab.id ? 600 : 500,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'general' && (
          <motion.div
            key="general"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px' }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              General Settings
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <SettingField
                label="Prop Firm Name"
                type="text"
                value={a.propFirmName}
                onChange={(e) => handleUpdateAccount('propFirmName', e.target.value)}
                required
              />
              <SettingField
                label="Account Name"
                type="text"
                value={a.accountName}
                onChange={(e) => handleUpdateAccount('accountName', e.target.value)}
                required
              />
              <SettingField
                label="Account Number"
                type="text"
                value={a.accountNumber || ''}
                onChange={(e) => handleUpdateAccount('accountNumber', e.target.value)}
              />
              <SettingField
                label="Initial Balance"
                type="number"
                value={a.initialBalance}
                onChange={(e) => handleUpdateAccount('initialBalance', parseFloat(e.target.value) || 0)}
                step="0.01"
                required
              />
              <SettingField
                label="Currency"
                type="select"
                value={a.currency}
                onChange={(e) => handleUpdateAccount('currency', e.target.value)}
                options={['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'CHF', 'NZD']}
              />
              <SettingField
                label="Challenge Type"
                type="select"
                value={a.challengeType}
                onChange={(e) => handleUpdateAccount('challengeType', e.target.value)}
                options={['1-Phase', '2-Phase', '3-Phase', 'Instant Funded']}
              />
              <SettingField
                label="Challenge Phase"
                type="select"
                value={a.challengePhase}
                onChange={(e) => handleUpdateAccount('challengePhase', e.target.value)}
                options={['Phase 1', 'Phase 2 / Verification', 'Funded Account', 'Passed', 'Failed', 'Breached', 'Archived']}
              />
              <SettingField
                label="Account Status"
                type="select"
                value={a.status}
                onChange={(e) => handleUpdateAccount('status', e.target.value)}
                options={['Phase 1', 'Phase 2 / Verification', 'Funded Account', 'Passed', 'Failed', 'Breached', 'Archived']}
              />
              <SettingField
                label="Timezone"
                type="select"
                value={a.timezone}
                onChange={(e) => handleUpdateAccount('timezone', e.target.value)}
                options={['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney']}
              />
              <SettingField
                label="Daily Reset Time"
                type="time"
                value={a.dailyResetTime}
                onChange={(e) => handleUpdateAccount('dailyResetTime', e.target.value)}
              />
              <SettingField
                label="Start Date"
                type="date"
                value={a.startDate?.split('T')[0] || ''}
                onChange={(e) => handleUpdateAccount('startDate', e.target.value)}
              />
              <SettingField
                label="End Date (Optional)"
                type="date"
                value={a.endDate?.split('T')[0] || ''}
                onChange={(e) => handleUpdateAccount('endDate', e.target.value)}
              />
            </div>
          </motion.div>
        )}

        {activeTab === 'risk' && (
          <motion.div
            key="risk"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px' }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Daily Loss Rules
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <SettingField
                label="Daily Loss Type"
                type="select"
                value={a.dailyLossType}
                onChange={(e) => handleUpdateAccount('dailyLossType', e.target.value)}
                options={['percent', 'fixed']}
                helper="Percentage of baseline or fixed monetary amount"
              />
              <SettingField
                label="Daily Loss Value"
                type="number"
                value={a.dailyLossValue}
                onChange={(e) => handleUpdateAccount('dailyLossValue', parseFloat(e.target.value) || 0)}
                step="0.1"
                required
                helper={a.dailyLossType === 'percent' ? 'Percentage (e.g., 5 for 5%)' : 'Fixed amount in account currency'}
              />
              <SettingField
                label="Daily Loss Baseline"
                type="select"
                value={a.dailyLossBaseline}
                onChange={(e) => handleUpdateAccount('dailyLossBaseline', e.target.value)}
                options={['start_of_day_equity', 'start_of_day_balance', 'initial_balance', 'fixed_threshold']}
                helper="Reference point for calculating daily loss limit"
              />
              <SettingField
                label="Include Floating P&L in Daily Loss"
                type="checkbox"
                checked={a.includeFloatingInDailyLoss}
                onChange={(e) => handleUpdateAccount('includeFloatingInDailyLoss', e.target.checked)}
                helper="Count open position P&L towards daily loss limit"
              />
              <SettingField
                label="Max Position Size (Optional)"
                type="number"
                value={a.maxPositionSize || ''}
                onChange={(e) => handleUpdateAccount('maxPositionSize', e.target.value ? parseFloat(e.target.value) : null)}
                step="0.01"
                helper="Maximum position size allowed (in account currency)"
              />
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '24px' }}>
              <h4 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Maximum Overall Drawdown Rules
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                <SettingField
                  label="Max Drawdown Type"
                  type="select"
                  value={a.maxDrawdownType}
                  onChange={(e) => handleUpdateAccount('maxDrawdownType', e.target.value)}
                  options={['percent', 'fixed']}
                  helper="Percentage of initial balance or fixed amount"
                />
                <SettingField
                  label="Max Drawdown Value"
                  type="number"
                  value={a.maxDrawdownValue}
                  onChange={(e) => handleUpdateAccount('maxDrawdownValue', parseFloat(e.target.value) || 0)}
                  step="0.1"
                  required
                  helper={a.maxDrawdownType === 'percent' ? 'Percentage (e.g., 10 for 10%)' : 'Fixed amount in account currency'}
                />
                <SettingField
                  label="Drawdown Calculation Method"
                  type="select"
                  value={a.drawdownCalcType}
                  onChange={(e) => handleUpdateAccount('drawdownCalcType', e.target.value)}
                  options={['static', 'eod_trailing', 'intraday_trailing']}
                  helper="Static = fixed from initial balance. Trailing = moves with equity peaks"
                />
                <SettingField
                  label="Trailing Reference"
                  type="select"
                  value={a.trailingReference}
                  onChange={(e) => handleUpdateAccount('trailingReference', e.target.value)}
                  options={['balance', 'equity']}
                  helper="Use account balance or equity for trailing peaks"
                />
                <SettingField
                  label="Lock Threshold at Initial Balance"
                  type="checkbox"
                  checked={a.trailingLockAtInitial}
                  onChange={(e) => handleUpdateAccount('trailingLockAtInitial', e.target.checked)}
                  helper="Prevent trailing threshold from going below initial balance"
                />
                <SettingField
                  label="Allow Threshold to Move Down"
                  type="checkbox"
                  checked={a.trailingCanMoveDown}
                  onChange={(e) => handleUpdateAccount('trailingCanMoveDown', e.target.checked)}
                  helper="Allow trailing threshold to decrease if equity drops (usually disabled)"
                />
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'target' && (
          <motion.div
            key="target"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px' }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Profit Target Settings
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <SettingField
                label="Profit Target Percentage"
                type="number"
                value={a.profitTargetPercent}
                onChange={(e) => handleUpdateAccount('profitTargetPercent', parseFloat(e.target.value) || 0)}
                step="0.1"
                required
                helper="Percentage of initial balance required to pass"
              />
              <SettingField
                label="Allow Open Profits to Count"
                type="checkbox"
                checked={a.allowOpenProfitsForTarget}
                onChange={(e) => handleUpdateAccount('allowOpenProfitsForTarget', e.target.checked)}
                helper="Count floating P&L from open positions towards profit target"
              />
              <SettingField
                label="Profit Split Percentage"
                type="number"
                value={a.profitSplitPercent}
                onChange={(e) => handleUpdateAccount('profitSplitPercent', parseFloat(e.target.value) || 0)}
                step="0.1"
                min="0"
                max="100"
                required
                helper="Your percentage of profits (e.g., 80 for 80/20 split)"
              />
              <SettingField
                label="Min Trading Days"
                type="number"
                value={a.minTradingDays}
                onChange={(e) => handleUpdateAccount('minTradingDays', parseInt(e.target.value) || 0)}
                min="0"
                required
                helper="Minimum unique trading days required to pass"
              />
              <SettingField
                label="Max Trading Days (Optional)"
                type="number"
                value={a.maxTradingDays || ''}
                onChange={(e) => handleUpdateAccount('maxTradingDays', e.target.value ? parseInt(e.target.value) : null)}
                min="0"
                helper="Maximum allowed trading days (leave empty for unlimited)"
              />
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '24px' }}>
              <h4 style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Consistency Rule
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                <SettingField
                  label="Enable Consistency Rule"
                  type="checkbox"
                  checked={a.consistencyEnabled}
                  onChange={(e) => handleUpdateAccount('consistencyEnabled', e.target.checked)}
                  helper="Best day must not exceed X% of total net profit"
                />
                <SettingField
                  label="Max Consistency Percentage"
                  type="number"
                  value={a.maxConsistencyPercent}
                  onChange={(e) => handleUpdateAccount('maxConsistencyPercent', parseFloat(e.target.value) || 0)}
                  step="0.1"
                  min="0"
                  max="100"
                  helper="Maximum percentage that single best day can represent of total profit"
                />
              </div>

              {a.consistencyEnabled && (
                <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>
                    How It Works
                  </div>
                  <div style={{ color: '#D1D5DB', fontSize: '0.85rem', lineHeight: 1.7 }}>
                    If your total net profit is $10,000 and max consistency is 40%, no single day can exceed $4,000 profit.
                    If you have a $5,000 day, you need $12,500 total profit to pass (5,000 / 0.40 = 12,500).
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'advanced' && (
          <motion.div
            key="advanced"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px' }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Advanced Configuration
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <h4 style={{ margin: '0 0 16px 0', color: '#8B5CF6', fontSize: '0.85rem', fontWeight: 600 }}>
                  Drawdown Configuration Details
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                  <InfoBox
                    label="Static Drawdown"
                    value="Fixed threshold from initial balance"
                    description="Max loss = Initial Balance × Max DD%. Threshold never changes."
                    color="#8B5CF6"
                  />
                  <InfoBox
                    label="EOD Trailing"
                    value="End-of-day peak tracking"
                    description="Threshold trails highest end-of-day equity/balance. Updates once daily."
                    color="#F2994A"
                  />
                  <InfoBox
                    label="Intraday Trailing"
                    value="Continuous peak tracking"
                    description="Threshold trails highest intraday equity/balance. Updates in real-time."
                    color="#00FF88"
                  />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <h4 style={{ margin: '0 0 16px 0', color: '#FF5555', fontSize: '0.85rem', fontWeight: 600 }}>
                  Daily Loss Baseline Options
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                  <InfoBox
                    label="Start of Day Equity"
                    value="Equity at daily reset"
                    description="Includes open position floating P&L at reset time. Most conservative."
                    color="#FF3333"
                  />
                  <InfoBox
                    label="Start of Day Balance"
                    value="Closed P&L only at reset"
                    description="Excludes floating P&L. Only realized positions count."
                    color="#F2994A"
                  />
                  <InfoBox
                    label="Initial Balance"
                    value="Fixed from challenge start"
                    description="Daily limit = Initial Balance × Daily Loss%. Never changes."
                    color="#8B5CF6"
                  />
                  <InfoBox
                    label="Fixed Threshold"
                    value="Manual amount"
                    description="Daily loss limit is a fixed dollar amount regardless of account size."
                    color="#3b82f6"
                  />
                </div>
              </div>

              <SettingField
                label="Min Trading Days"
                type="number"
                value={a.minTradingDays}
                onChange={(e) => handleUpdateAccount('minTradingDays', parseInt(e.target.value) || 0)}
                min="0"
                helper="Minimum unique trading days required"
              />
              <SettingField
                label="Max Trading Days"
                type="number"
                value={a.maxTradingDays || ''}
                onChange={(e) => handleUpdateAccount('maxTradingDays', e.target.value ? parseInt(e.target.value) : null)}
                min="0"
                helper="Maximum trading days allowed (optional)"
              />
            </div>
          </motion.div>
        )}

        {activeTab === 'actions' && (
          <motion.div
            key="actions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px' }}
          >
            <h3 style={{ margin: '0 0 24px 0', color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Account Actions
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <ActionCard
                title="Reset Account"
                description="Reset challenge to initial state. Clears all trades, transactions, payouts, and daily snapshots. Account returns to Phase 1."
                icon="🔄"
                color="#F2994A"
                onClick={() => setShowResetConfirm(true)}
                warning="This action cannot be undone. All historical data will be permanently deleted."
              />
              <ActionCard
                title="Archive Account"
                description="Mark account as archived. Preserves all data but removes from active challenge list. Can be viewed in archives."
                icon="📦"
                color="#8B5CF6"
                onClick={() => setShowArchiveConfirm(true)}
                warning="Account will be moved to archived status. Data is preserved."
              />
              <ActionCard
                title="Delete Account"
                description="Permanently delete this account and all associated data. This cannot be undone."
                icon="🗑️"
                color="#FF3333"
                onClick={() => setShowDeleteConfirm(true)}
                warning="ALL DATA WILL BE PERMANENTLY LOST. This includes trades, transactions, payouts, and snapshots."
              />
            </div>

            <div style={{ marginTop: '32px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
              <h4 style={{ margin: '0 0 16px 0', color: '#FFF', fontSize: '0.9rem' }}>Account Summary</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Created</span>
                  <span style={{ color: '#FFF', fontWeight: 500 }}>{new Date(a.createdAt).toLocaleDateString()}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Last Updated</span>
                  <span style={{ color: '#FFF', fontWeight: 500 }}>{new Date(a.updatedAt).toLocaleDateString()}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Challenge Started</span>
                  <span style={{ color: '#FFF', fontWeight: 500 }}>{a.startDate ? new Date(a.startDate).toLocaleDateString() : 'Not set'}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Challenge Ends</span>
                  <span style={{ color: '#FFF', fontWeight: 500 }}>{a.endDate ? new Date(a.endDate).toLocaleDateString() : 'No end date'}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account"
        message={`Are you sure you want to permanently delete "${a.propFirmName} - ${a.accountName}"? This action cannot be undone.`}
        confirmText="Delete Permanently"
        confirmColor="#FF3333"
        danger
      />
      <ConfirmModal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleResetAccount}
        title="Reset Account"
        message={`Reset "${a.propFirmName} - ${a.accountName}" to initial state? This will clear all trades, transactions, payouts, and daily snapshots.`}
        confirmText="Reset Account"
        confirmColor="#F2994A"
      />
      <ConfirmModal
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={handleArchiveAccount}
        title="Archive Account"
        message={`Archive "${a.propFirmName} - ${a.accountName}"? Data will be preserved but account will be moved to archived status.`}
        confirmText="Archive"
        confirmColor="#8B5CF6"
      />
    </div>
  );
};

const SettingField = ({ label, type, value, onChange, options, step, min, max, required, helper, checked }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: type === 'checkbox' ? 'pointer' : 'default' }}>
      <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, minWidth: '200px' }}>
        {label} {required && <span style={{ color: '#FF3333' }}>*</span>}
      </span>
      {type === 'checkbox' && (
        <input
          type="checkbox"
          checked={checked ?? value}
          onChange={onChange}
          style={{ width: '18px', height: '18px', accentColor: '#00FF88' }}
        />
      )}
      {type === 'select' && (
        <select
          value={value}
          onChange={onChange}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#FFF',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.9rem',
            cursor: 'pointer',
            minWidth: '200px'
          }}
        >
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )}
      {type === 'text' && (
        <input
          type="text"
          value={value}
          onChange={onChange}
          required={required}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#FFF',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.9rem',
            minWidth: '200px'
          }}
        />
      )}
      {type === 'number' && (
        <input
          type="number"
          value={value}
          onChange={onChange}
          step={step}
          min={min}
          max={max}
          required={required}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#FFF',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.9rem',
            minWidth: '200px',
            width: '150px'
          }}
        />
      )}
      {type === 'date' && (
        <input
          type="date"
          value={value}
          onChange={onChange}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#FFF',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.9rem',
            minWidth: '200px',
            width: '180px'
          }}
        />
      )}
      {type === 'time' && (
        <input
          type="time"
          value={value}
          onChange={onChange}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#FFF',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.9rem',
            minWidth: '200px',
            width: '150px'
          }}
        />
      )}
    </label>
    {helper && (
      <span style={{ color: '#6B7280', fontSize: '0.7rem', marginLeft: 'calc(200px + 8px)' }}>{helper}</span>
    )}
  </div>
);

const InfoBox = ({ label, value, description, color }) => (
  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '10px', border: `1px solid ${color}33` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
      <span style={{ color: color, fontWeight: 600, fontSize: '0.85rem' }}>{label}</span>
    </div>
    <div style={{ color: '#FFF', fontSize: '0.9rem', fontWeight: 500, marginBottom: '4px' }}>{value}</div>
    <div style={{ color: '#9CA3AF', fontSize: '0.75rem', lineHeight: 1.5 }}>{description}</div>
  </div>
);

const ActionCard = ({ title, description, icon, color, onClick, warning }) => (
  <motion.div
    whileHover={{ y: -4, boxShadow: `0 12px 40px ${color}33` }}
    style={{
      background: 'rgba(255,255,255,0.02)',
      border: `1px solid ${color}33`,
      borderRadius: '16px',
      padding: '24px',
      cursor: 'pointer',
      transition: 'all 0.3s'
    }}
    onClick={onClick}
  >
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
      <div style={{
        width: '48px',
        height: '48px',
        borderRadius: '12px',
        background: `${color}20`,
        border: `1px solid ${color}40`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.5rem',
        flexShrink: 0
      }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <h4 style={{ margin: '0 0 8px 0', color: '#FFF', fontSize: '1rem', fontWeight: 700 }}>{title}</h4>
        <p style={{ margin: 0, color: '#D1D5DB', fontSize: '0.85rem', lineHeight: 1.6 }}>{description}</p>
        {warning && (
          <p style={{ margin: '12px 0 0 0', color: '#FF8800', fontSize: '0.75rem', fontWeight: 600 }}>
            ⚠️ {warning}
          </p>
        )}
      </div>
    </div>
  </motion.div>
);

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText, confirmColor, danger }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex',
          justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}
        onClick={(e) => { if(e.target === e.currentTarget) onClose(); }}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          style={{
            background: 'rgba(13,17,28,0.98)', border: `1px solid ${confirmColor}40`,
            borderRadius: '20px', width: '100%', maxWidth: '450px',
            display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
            overflow: 'hidden',
            zIndex: 10000
          }}
        >
          <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#FFF' }}>{title}</h2>
            <button
              onClick={onClose}
              style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#FFF', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >✕</button>
          </div>
          <div style={{ padding: '24px' }}>
            <p style={{ margin: '0 0 24px 0', color: '#D1D5DB', fontSize: '0.9rem', lineHeight: 1.6 }}>{message}</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={onClose}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#9CA3AF', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                style={{ background: confirmColor, border: 'none', color: danger ? '#FFF' : '#000', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}
              >
                {confirmText}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export default ChallengeSettings;
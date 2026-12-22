import React, { useState, useMemo, useEffect } from 'react';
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

const MissedTradeDB = ({ onAddMissedTrade, onDeleteMissedTrade }) => {
  const [missedTrades, setMissedTrades] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMissedId, setEditingMissedId] = useState(null);

  const defaultFormState = {
    symbol: 'EURUSD',
    date: new Date().toISOString().split('T')[0],
    session: 'New York',
    direction: 'LONG',
    entryPrice: '',
    exitPrice: '',
    predictedPnl: 0,
    reason: ''
  };

  const [formData, setFormData] = useState(defaultFormState);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleEditClick = (missedTrade) => {
    setEditingMissedId(missedTrade.id);
    setFormData({
      symbol: missedTrade.symbol,
      date: missedTrade.date || '',
      session: missedTrade.session || 'New York',
      direction: missedTrade.direction || 'LONG',
      entryPrice: missedTrade.entryPrice || '',
      exitPrice: missedTrade.exitPrice || '',
      predictedPnl: missedTrade.predictedPnl || 0,
      reason: missedTrade.reason || ''
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const tradePayload = {
      id: editingMissedId || Date.now(),
      symbol: formData.symbol.toUpperCase(),
      entryPrice: parseFloat(formData.entryPrice) || 0,
      exitPrice: parseFloat(formData.exitPrice) || 0,
      predictedPnl: parseFloat(formData.predictedPnl),
      reason: formData.reason,
      date: formData.date,
      session: formData.session,
      direction: formData.direction
    };

    if (editingMissedId) {
      // Update logic would go here if needed
      setEditingMissedId(null);
    } else {
      onAddMissedTrade(tradePayload);
    }

    setShowForm(false);
    setFormData(defaultFormState);
  };

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 600, color: '#f0f0f0' }}>📋 MISSED TRADES DB</h1>
        <p style={{ color: '#7a7a7a', fontSize: '0.9rem' }}>
          Log trades you meant to take but missed the opportunity
        </p>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <button
          style={{
            background: '#c9a84c',
            color: '#0d0d0d',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.2s'
          }}
          onClick={() => setShowForm(true)}
        >
          ➕ Log Missed Trade
        </button>
      </div>

      {showForm && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px'
          }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate{{ scale: 1, y: 0 }}
            exit{{ scale: 0.95, y: 20 }}
            style={{
              background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '20px',
              width: '90%', maxWidth: '600px', maxHeight: '80vh',
              display: 'flex', flexDirection: 'column', boxShadow: '0 32px 64px rgba(0,0,0,0.8)', overflow: 'hidden'
            }}
          >
            <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#f0f0f0' }}>
                {editingMissedId ? 'Edit Missed Trade' : 'Log Missed Trade'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                style={{ background: 'rgba(255,255,255,0.03)', border: 'none', color: '#7a7a7a', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >✕</button>
            </div>

            <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Symbol / Pair</label>
                  <input
                    type="text"
                    name="symbol"
                    value={formData.symbol}
                    onChange={handleChange}
                    required
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Date</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Session</label>
                  <select
                    name="session"
                    value={formData.session}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  >
                    <option>London</option>
                    <option>New York</option>
                    <option>Asian</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Direction</label>
                  <select
                    name="direction"
                    value={formData.direction}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                  >
                    <option>LONG</option>
                    <option>SHORT</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Entry Price</label>
                  <input
                    type="number"
                    step="any"
                    name="entryPrice"
                    value={formData.entryPrice}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Exit Price</label>
                  <input
                    type="number"
                    step="any"
                    name="exitPrice"
                    value={formData.exitPrice}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Predicted P&L ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="predictedPnl"
                    value={formData.predictedPnl}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Reason</label>
                  <textarea
                    name="reason"
                    rows={3}
                    value={formData.reason}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical', outline: 'none' }}
                    placeholder="Why was this trade missed?"
                  /></div>
              </div>

              <div style={{ marginTop: '32px', display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  style={{
                    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', color: '#7a7a7a', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontWeight: 600
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    background: '#c9a84c', color: '#0d0d0d', border: 'none', padding: '14px 28px', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, transition: 'background 0.2s'
                  }}
                >
                  {editingMissedId ? 'Update Missed Trade' : 'Log Missed Trade'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </div>

      <div style={{ marginTop: '32px' }}>
        <h2 style={{ fontSize: '14px', color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Missed Trade History</h2>

        {missedTrades.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#7a7a7a' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
            <p>No missed trades logged yet</p>
          </div>
        ) : (
          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px' }}>#</th>
                  <th style={{ padding: '12px 16px' }}>Symbol</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                  <th style={{ padding: '12px 16px' }}>Session</th>
                  <th style={{ padding: '12px 16x' }}>Direction</th>
                  <th style={{ padding: '12px 16x', textAlign: 'right' }}>Entry</th>
                  <th style={{ padding: '12px 16x', textAlign: 'right' }}>Exit</th>
                  <th style={{ padding: '12px 16x' }}>Predicted P&L</th>
                  <th style={{ padding: '12px 16x' }}>Reason</th>
                </tr>
              </thead>
              <tbody>
                {missedTrades.map((t, i) => (
                  <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '12px 16x' }}>{missedTrades.length - i}</td>
                    <td style={{ padding: '12px 16x', color: '#f0f0f0' }}>{t.symbol}</td>
                    <td style={{ padding: '12px 16x' }}>{t.date || '—'}</td>
                    <td style={{ padding: '12px 16x' }}>{t.session || '—'}</td>
                    <td style={{ padding: '12px 16x', color: t.direction === 'LONG' ? '#28c849' : '#e03e3e' }}>{t.direction}</td>
                    <td style={{ padding: '12px 16x', fontFamily: 'JetBrains Mono, monospace' }}>{t.entryPrice || '—'}</td>
                    <td style={{ padding: '12px 16x', textAlign: 'right', fontFamily: 'JetBrains Mono, monospace' }}>{t.exitPrice || '—'}</td>
                    <td style={{ padding: '12px 16x', textAlign: 'right', color: '#7a7a7a' }}>{formatCurrency(t.predictedPnl)}</td>
                    <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{t.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default MissedTradeDB;
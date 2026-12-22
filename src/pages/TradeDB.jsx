import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { getToken } from '../auth/authService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TradesDB = ({ trades = [], playbooks = [], onAddTrade, onDeleteTrade, onUpdateTrade, autoOpenForm, onAutoOpenHandled, propAccounts = [] }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState(null);

  const defaultFormState = {
    symbol: 'EURUSD',
    date: new Date().toISOString().split('T')[0],
    session: 'New York',
    direction: 'LONG',
    entryPrice: '',
    stopLoss: '',
    exitPrice: '',
    playbookId: '',
    model: '',
    profitLoss: 0,
    followedPlan: true,
    be: false,
    entryWindow: '9-10am',
    positiveTags: '',
    negativeTags: '',
    account: 'Account1',
    rating: 5,
    propAccountId: '',
    commission: 0,
    swap: 0,
    status: 'CLOSED',
    floatingPnl: 0,
    closeTime: ''
  };

  const [formData, setFormData] = useState(defaultFormState);

  const personalAccountOptions = useMemo(() => {
    if (!trades || trades.length === 0) return [];
    const accounts = trades.map(t => t.account).filter(a => a && a !== 'Account1' && a !== 'Account2');
    return [...new Set(accounts)];
  }, [trades]);

  const [propAccountOptions, setPropAccountOptions] = useState([]);
  useEffect(() => {
    if (propAccounts && propAccounts.length > 0) {
      setPropAccountOptions(propAccounts);
      return;
    }
    fetch(`${API}/prop-accounts`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setPropAccountOptions(data); })
      .catch(err => console.error('Failed to fetch prop accounts:', err));
  }, [propAccounts]);

  useEffect(() => {
    if (autoOpenForm) {
      setEditingTradeId(null);
      setFormData(defaultFormState);
      setShowForm(true);
      if (onAutoOpenHandled) onAutoOpenHandled();
    }
  }, [autoOpenForm]);

  const calculatedRR = useMemo(() => {
    const entry = parseFloat(formData.entryPrice);
    const exit = parseFloat(formData.exitPrice);
    const sl = parseFloat(formData.stopLoss);
    if (!entry || !exit || !sl || entry === sl) return 0;
    const risk = Math.abs(entry - sl);
    const reward = formData.direction === 'LONG' ? (exit - entry) : (entry - exit);
    return parseFloat((reward / risk).toFixed(2));
  }, [formData.entryPrice, formData.exitPrice, formData.stopLoss, formData.direction]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleEditClick = (trade) => {
    setEditingTradeId(trade.id);
    setFormData({
      symbol: trade.symbol,
      date: trade.date || trade.entryTime.split(' ')[0],
      session: trade.session || 'New York',
      direction: trade.direction || 'LONG',
      entryPrice: trade.entryPrice === 0 ? '' : trade.entryPrice,
      stopLoss: trade.stopLoss === 0 ? '' : trade.stopLoss,
      exitPrice: trade.exitPrice === 0 ? '' : trade.exitPrice,
      playbookId: trade.playbookId || '',
      model: trade.playbookId ? '' : trade.model,
      profitLoss: trade.profitLoss,
      followedPlan: trade.followedPlan !== false,
      be: trade.be || false,
      entryWindow: trade.entryWindow || '',
      positiveTags: trade.positiveTags ? trade.positiveTags.join(', ') : '',
      negativeTags: trade.negativeTags ? trade.negativeTags.join(', ') : '',
      account: trade.account || 'Account1',
      rating: trade.rating || 5,
      propAccountId: trade.propAccountId || '',
      commission: trade.commission || 0,
      swap: trade.swap || 0,
      status: trade.status || 'CLOSED',
      floatingPnl: trade.floatingPnl || 0,
      closeTime: trade.closeTime || ''
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const dateObj = new Date(formData.date);
    const selectedPb = playbooks.find(p => p.id === parseInt(formData.playbookId));
    const finalModelName = selectedPb ? selectedPb.name : formData.model;

    const tradePayload = {
      id: editingTradeId || Date.now(),
      symbol: formData.symbol.toUpperCase(),
      entryPrice: parseFloat(formData.entryPrice) || 0,
      stopLoss: parseFloat(formData.stopLoss) || 0,
      exitPrice: parseFloat(formData.exitPrice) || 0,
      profitLoss: parseFloat(formData.profitLoss),
      riskReward: calculatedRR,
      entryTime: dateObj.toISOString().slice(0, 19).replace('T', ' '),
      date: formData.date,
      formattedDate: dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      session: formData.session,
      direction: formData.direction,
      followedPlan: formData.followedPlan,
      be: formData.be,
      entryWindow: formData.entryWindow,
      model: finalModelName,
      playbookId: formData.playbookId ? parseInt(formData.playbookId) : null,
      positiveTags: formData.positiveTags.split(',').map(t => t.trim()).filter(t => t),
      negativeTags: formData.negativeTags.split(',').map(t => t.trim()).filter(t => t),
      account: formData.account,
      rating: parseInt(formData.rating),
      win: parseFloat(formData.profitLoss) > 0,
      dow: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      month: dateObj.toLocaleDateString('en-US', { month: 'long' }),
      year: dateObj.getFullYear(),
      propAccountId: formData.propAccountId ? parseInt(formData.propAccountId) : null,
      commission: parseFloat(formData.commission) || 0,
      swap: parseFloat(formData.swap) || 0,
      status: formData.status || 'CLOSED',
      floatingPnl: parseFloat(formData.floatingPnl) || 0,
      closeTime: formData.closeTime || null
    };

    if (editingTradeId) {
      onUpdateTrade(tradePayload);
      setEditingTradeId(null);
    } else {
      onAddTrade(tradePayload);
    }
    setShowForm(false);
    setFormData(defaultFormState);
  };

  const summary = useMemo(() => {
    if (!trades || trades.length === 0) return { totalPnL: 0, planPercent: 0, avgRating: 0, winRate: 0, avgRR: 0 };
    const totalPnL = trades.reduce((sum, t) => sum + t.profitLoss, 0);
    const planFollowed = trades.filter(t => t.followedPlan).length;
    const totalWins = trades.filter(t => (t.win || t.profitLoss > 0)).length;
    const totalRating = trades.reduce((sum, t) => sum + (t.rating || 5), 0);
    const totalRR = trades.reduce((sum, t) => sum + (t.riskReward || 0), 0);
    return {
      totalPnL: totalPnL.toFixed(2),
      planPercent: ((planFollowed / trades.length) * 100).toFixed(0),
      avgRating: (totalRating / trades.length).toFixed(2),
      winRate: ((totalWins / trades.length) * 100).toFixed(2),
      avgRR: (totalRR / trades.length).toFixed(2)
    };
  }, [trades]);

  const renderStars = (rating) => '★'.repeat(rating || 5) + '☆'.repeat(5 - (rating || 5));

  const getAccountLabel = (trade) => {
    if (trade.propAccountId) {
      const propAcc = propAccountOptions.find(p => p.id === trade.propAccountId);
      if (propAcc) return `${propAcc.propFirmName} - ${propAcc.accountName}`;
    }
    return trade.account || 'Account1';
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)' }}>Trades Database</h2>
        <button className="btn btn-primary" onClick={() => { setEditingTradeId(null); setFormData(defaultFormState); setShowForm(!showForm); }}>
          {showForm ? <><X size={16} /> Close form</> : <><Plus size={16} /> Add trade</>}
        </button>
      </div>

      {showForm && (
        <form className="card" style={{ padding: '24px', marginBottom: '24px' }} onSubmit={handleSubmit}>
          <h3 className="card-title" style={{ marginBottom: '20px', color: 'var(--accent-strong)' }}>
            {editingTradeId ? 'Edit execution record' : 'Log new execution'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Symbol</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} name="symbol" value={formData.symbol} onChange={handleChange} required />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Date</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} type="date" name="date" value={formData.date} onChange={handleChange} required />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Session</label>
              <select className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} name="session" value={formData.session} onChange={handleChange}>
                <option>London</option>
                <option>New York</option>
                <option>Asian</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Direction</label>
              <select className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} name="direction" value={formData.direction} onChange={handleChange}>
                <option>LONG</option>
                <option>SHORT</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Entry Price</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} type="number" step="any" name="entryPrice" value={formData.entryPrice} onChange={handleChange} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Stop Loss</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} type="number" step="any" name="stopLoss" value={formData.stopLoss} onChange={handleChange} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Exit Price</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px' }} type="number" step="any" name="exitPrice" value={formData.exitPrice} onChange={handleChange} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 500 }}>Profit / Loss ($)</label>
              <input className="btn btn-secondary" style={{ background: 'var(--bg-deep)', textAlign: 'left', height: '38px', padding: '0 12px', color: formData.profitLoss >= 0 ? 'var(--positive)' : 'var(--negative)' }} type="number" step="any" name="profitLoss" value={formData.profitLoss} onChange={handleChange} required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '24px', height: '44px', width: '100%' }}>
            {editingTradeId ? 'Update execution record' : 'Log execution to database'}
          </button>
        </form>
      )}

      <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '1200px' }}>
          <thead>
            <tr style={{ background: 'rgba(239,233,222,0.03)', color: 'var(--text-muted)', textAlign: 'left' }}>
              <th style={{ padding: '12px 16px' }}>Date</th>
              <th style={{ padding: '12px 16px' }}>Symbol</th>
              <th style={{ padding: '12px 16px' }}>Side</th>
              <th style={{ padding: '12px 16px' }}>Entry</th>
              <th style={{ padding: '12px 16px' }}>Exit</th>
              <th style={{ padding: '12px 16px' }}>R:R</th>
              <th style={{ padding: '12px 16px' }}>Net P&L</th>
              <th style={{ padding: '12px 16px' }}>Model</th>
              <th style={{ padding: '12px 16px' }}>Plan</th>
              <th style={{ padding: '12px 16px' }}>Account</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 ? (
              <tr><td colSpan={11} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No executions logged yet.</td></tr>
            ) : (
              trades.map((trade) => (
                <tr key={trade.id} style={{ borderTop: '1px solid var(--border-hair)' }} className="trade-row-full">
                  <td style={{ padding: '12px 16px' }}>{trade.formattedDate || (trade.entryTime ? new Date(trade.entryTime).toLocaleDateString() : '')}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{trade.symbol}</td>
                  <td style={{ padding: '12px 16px', color: trade.direction === 'LONG' ? 'var(--positive)' : 'var(--negative)' }}>{trade.direction}</td>
                  <td style={{ padding: '12px 16px' }} className="tabular">{trade.entryPrice || '—'}</td>
                  <td style={{ padding: '12px 16px' }} className="tabular">{trade.exitPrice || '—'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }} className="tabular">{trade.riskReward ? `${trade.riskReward}R` : '—'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: trade.profitLoss >= 0 ? 'var(--positive)' : 'var(--negative)' }} className="tabular">
                    {trade.profitLoss >= 0 ? '+' : ''}${Math.abs(trade.profitLoss).toFixed(2)}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '11px', background: 'var(--bg-raised)', padding: '2px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                      {trade.model || 'Manual'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {trade.followedPlan !== false ? <Check size={14} color="var(--positive)" /> : <X size={14} color="var(--negative)" />}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text-secondary)' }}>{getAccountLabel(trade)}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button className="btn btn-ghost btn-icon" style={{ width: '32px', height: '32px' }} onClick={() => handleEditClick(trade)} title="Edit">
                        <Edit2 size={14} />
                      </button>
                      <button className="btn btn-ghost btn-icon" style={{ width: '32px', height: '32px' }} onClick={() => onDeleteTrade(trade.id)} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {trades.length > 0 && (
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border-hair)', background: 'rgba(239,233,222,0.01)', fontWeight: 600 }}>
                <td style={{ padding: '16px' }} colSpan={5}>Averages / Totals</td>
                <td style={{ padding: '16px' }} className="tabular">{summary.avgRR}R</td>
                <td style={{ padding: '16px', color: summary.totalPnL >= 0 ? 'var(--positive)' : 'var(--negative)' }} className="tabular">${summary.totalPnL}</td>
                <td style={{ padding: '16px' }} colSpan={4}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

export default TradesDB;

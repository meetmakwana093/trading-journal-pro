import React, { useState, useEffect } from 'react';
import { getToken } from '../auth/authService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const Settings = () => {
  const [settings, setSettings] = useState({
    starting_balance: 10000,
    max_daily_loss: 500,
    risk_per_trade_percent: 1.0,
    default_session: 'New York',
    default_currency: 'USD'
  });
  const [savedStatus, setSavedStatus] = useState('');

  useEffect(() => {
    fetch(`${API}/settings`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (data) setSettings(data); })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    fetch(`${API}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(settings)
    })
      .then(res => res.json())
      .then(() => {
        setSavedStatus('Settings saved successfully');
        setTimeout(() => setSavedStatus(''), 3000);
      })
      .catch(() => alert('Failed to save settings.'));
  };

  return (
    <div style={{ maxWidth: '800px' }}>
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 500, margin: '0 0 4px 0', color: 'var(--text-primary)' }}>
            Risk & Account Settings
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '13px' }}>
            Configure risk guardrails, baseline capital, and default parameters.
          </p>
        </div>
        {savedStatus && (
          <span style={{ color: 'var(--positive)', fontWeight: 500, fontSize: '13px' }}>{savedStatus}</span>
        )}
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Capital & Drawdown Limits */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 className="card-title" style={{ color: 'var(--accent-strong)', marginBottom: '16px' }}>
            Account Capital & Drawdown Limits
          </h3>
          <div className="grid-2">
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.06em' }}>
                Starting Account Capital ($)
              </label>
              <input
                type="number"
                name="starting_balance"
                value={settings.starting_balance}
                onChange={handleChange}
                style={{ width: '100%', background: 'var(--bg-deep)', border: '1px solid var(--border-hair)', color: 'var(--text-primary)', padding: '10px 14px', borderRadius: 'var(--r-control)', outline: 'none', fontFamily: 'JetBrains Mono, monospace' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.06em' }}>
                Max Daily Loss Limit ($)
              </label>
              <input
                type="number"
                name="max_daily_loss"
                value={settings.max_daily_loss}
                onChange={handleChange}
                style={{ width: '100%', background: 'var(--bg-deep)', border: '1px solid rgba(229,72,77,0.3)', color: 'var(--negative)', padding: '10px 14px', borderRadius: 'var(--r-control)', outline: 'none', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}
                required
              />
            </div>
          </div>
        </div>

        {/* Execution Defaults */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 className="card-title" style={{ color: 'var(--text-primary)', marginBottom: '16px' }}>
            Execution Defaults
          </h3>
          <div className="grid-2">
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.06em' }}>
                Target Risk Per Trade (%)
              </label>
              <input
                type="number"
                step="0.1"
                name="risk_per_trade_percent"
                value={settings.risk_per_trade_percent}
                onChange={handleChange}
                style={{ width: '100%', background: 'var(--bg-deep)', border: '1px solid var(--border-hair)', color: 'var(--text-primary)', padding: '10px 14px', borderRadius: 'var(--r-control)', outline: 'none', fontFamily: 'JetBrains Mono, monospace' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.06em' }}>
                Primary Trading Session
              </label>
              <select
                name="default_session"
                value={settings.default_session}
                onChange={handleChange}
                style={{ width: '100%', background: 'var(--bg-deep)', border: '1px solid var(--border-hair)', color: 'var(--text-primary)', padding: '10px 14px', borderRadius: 'var(--r-control)', outline: 'none' }}
              >
                <option value="New York">New York</option>
                <option value="London">London</option>
                <option value="Asian">Asian</option>
              </select>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', height: '44px', padding: '0 28px' }}>
          Save Configuration
        </button>
      </form>
    </div>
  );
};

export default Settings;

import React, { useState, useEffect } from 'react';
import { getToken } from '../auth/authService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (value, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(value || 0);
};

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
    <div style={{ maxWidth: '800px', padding: '32px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f0f0f0', margin: '0 0 8px 0' }}>
          Risk & Account Settings
        </h2>
        <p style={{ color: '#7a7a7a', margin: 0, fontSize: '13px' }}>
          Configure risk guardrails, baseline capital, and default parameters.
        </p>
      </div>
      {savedStatus && (
        <span style={{ color: '#28c849', fontWeight: 500, fontSize: '13px' }}>{savedStatus}</span>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Capital & Drawdown Limits */}
        <div style={{ background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '32px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
            Account Capital & Drawdown Limits
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 500, letterSpacing: '0.08em' }}>
                Starting Account Capital ($)
              </label>
              <input
                type="number"
                name="starting_balance"
                value={settings.starting_balance}
                onChange={handleChange}
                style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 500, letterSpacing: '0.08em' }}>
                Max Daily Loss Limit ($)
              </label>
              <input
                type="number"
                name="max_daily_loss"
                value={settings.max_daily_loss}
                onChange={handleChange}
                style={{ width: '100%', background: '#12110f', border: '1px solid rgba(224,62,62,0.1)', color: '#e03e3e', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                required
              />
            </div>
          </div>
        </div>

        {/* Execution Defaults */}
        <div style={{ background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '32px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
            Execution Defaults
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 500, letterSpacing: '0.08em' }}>
                Target Risk Per Trade (%)
              </label>
              <input
                type="number"
                step="0.1"
                name="risk_per_trade_percent"
                value={settings.risk_per_trade_percent}
                onChange={handleChange}
                style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 500, letterSpacing: '0.08em' }}>
                Primary Trading Session
              </label>
              <select
                name="default_session"
                value={settings.default_session}
                onChange={handleChange}
                style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
              >
                <option value="New York">New York</option>
                <option value="London">London</option>
                <option value="Asian">Asian</option>
              </select>
            </div>
          </div>
        </div>

        <button type="submit" style={{
          background: '#c9a84c',
          color: '#0d0d0d',
 border: 'none',
          padding: '16px 32px',
          borderRadius: '12px',
          fontSize: '14px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'background 0.2s'
        }}>
          Save Configuration
        </button>
      </form>
    </div>
  );

};

export default Settings;
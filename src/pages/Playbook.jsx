import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';

const Playbook = ({ playbooks = [], trades = [], onAddPlaybook, onDeletePlaybook }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPlaybookId, setEditingPlaybookId] = useState(null);

  const defaultPb = {
    name: '',
    description: '',
    setup: '',
    entryTrigger: '',
    exitStrategy: '',
    riskReward: '2:1',
    maxLoss: '',
    tags: []
  };

  const [formData, setFormData] = useState({ ...defaultPb });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const playbook = {
      id: editingPlaybookId || Date.now(),
      name: formData.name,
      description: formData.description,
      setup: formData.setup,
      entryTrigger: formData.entryTrigger,
      exitStrategy: formData.exitStrategy,
      riskReward: formData.riskReward,
      maxLoss: formData.maxLoss,
      tags: formData.tags
    };

    if (editingPlaybookId) {
      onUpdatePlaybook ? onUpdatePlaybook(playbook) : setPlaybooks(prev =>
        prev.map(p => p.id === editingPlaybookId ? playbook : p)
      );
      setEditingPlaybookId(null);
    } else {
      onAddPlaybook ? onAddPlaybook(playbook) : setPlaybooks(prev => [playbook, ...prev]);
    }

    setShowAddModal(false);
    setFormData({ ...defaultPb });
  };

  const handleDelete = (id) => {
    onDeletePlaybook ? onDeletePlaybook(id) : setPlaybooks(prev => prev.filter(p => p.id !== id));
  };

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0', margin: '0 0 24px 0' }}>
          📘 Playbook Manager
        </h1>

        {/* Add Playbook Modal */}
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate{{ opacity: 1, scale: 1 }}
            exit{{ opacity: 0, scale: 0.95 }}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 9999,
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px'
            }}
          >
            <motion.div
              initial{{ scale: 0.95, y: 20 }}
              animate{{ scale: 1, y: 0 }}
              exit{{ scale: 0.95, y: 20 }}
              style={{
                background: '#1a1817', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '20px',
                width: '90%', maxWidth: '680px', maxHeight: '85vh',
                display: 'flex', flexDirection: 'column', boxShadow: '0 32px 64px rgba(0,0,0,0.8)', overflow: 'hidden'
              }}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#f0f0f0' }}>
                  {editingPlaybookId ? 'Edit Playbook' : 'Add New Playbook'}
                </h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{ background: 'rgba(255,255,255,0.03)', border: 'none', color: '#7a7a7a', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >✕</button>
              </div>

              <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Playbook Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Description</label>
                    <input
                      type="text"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Setup Description</label>
                    <textarea
                      name="setup"
                      rows={3}
                      value={formData.setup}
                      onChange={handleChange}
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'outline: 'none', resize: 'vertical' }}
                      placeholder="Describe the entry setup and conditions..."
                    /></div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Entry Trigger</label>
                    <textarea
                      name="entryTrigger"
                      rows={3}
                      value={formData.entryTrigger}
                      onChange={handleChange}
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'outline: 'none', resize: 'vertical' }}
                      placeholder="What triggers the entry? (price level, pattern, indicator signal)..."
                    /></div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Exit Strategy</label>
                    <textarea
                      name="exitStrategy"
                      rows={3}
                      value={formData.exitStrategy}
                      onChange={handleChange}
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'outline: 'none', resize: 'vertical' }}
                      placeholder="How and when do you exit the trade?"
                    /></div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Risk:Reward</label>
                    <input
                      type="text"
                      name="riskReward"
                      value={formData.riskReward}
                      onChange={handleChange}
                      style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                      placeholder="e.g., 2:1, 3:1"
                    /></div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Max Loss</label>
                  <input
                    type="number"
                    name="maxLoss"
                    value={formData.maxLoss}
                    onChange={handleChange}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', outline: 'none' }}
                    placeholder="Maximum loss per trade ($)"
                  /></div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#7a7a7a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.08em' }}>Tags</label>
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags.join(', ')}
                    onChange={e => setFormData(prev => ({ ...prev, tags: e.target.value.split(',').map(t => t.trim()).filter(t => t) }))}
                    style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '14px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'outline: 'none', resize: 'vertical' }}
                    placeholder="e.g., breakout, reversal, trend..."
                  /></div>
                </div>

                <div style={{ marginTop: '32px', display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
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
                    {editingPlaybookId ? 'Update Playbook' : 'Add Playbook'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {/* Playbooks List */}
        <div style={{ marginTop: '32px' }}>
          <h2 style={{ fontSize: '14px', color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>My Playbooks</h2>

          {playbooks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: '#7a7a7a' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
              <p>No playbooks created yet</p>
              <p style={{ margin: '8px 0 0 0', color: '#7a7a7a' }}>Click "Add New Playbook" above to create your first one</p>
            </div>
          ) : (
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                    <th style={{ padding: '12px 16x' }}>#</th>
                    <th style={{ padding: '12px 16x' }}>Playbook Name</th>
                    <th style={{ padding: '12px 16x' }}>Setups</th>
                    <th style={{ padding: '12px 16x' }}>RR</th>
                    <th style={{ padding: '12px 16x' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {playbooks.map((pb, i) => (
                    <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '12px 16x' }}>{playbooks.length - i}</td>
                      <td style={{ padding: '12px 16x', color: '#f0f0f0' }}>{pb.name}</td>
                      <td style={{ padding: '12px 16x', color: '#7a7a7a' }}>{pb.setup ? '1 setup' : '—'}</td>
                      <td style={{ padding: '12px 16x', textAlign: 'center', color: '#c9a84c' }}>{pb.riskReward}</td>
                      <td style={{ padding: '12px 16x' }}>
                        <button
                          style={{
                            background: 'none', border: '1px solid rgba(255,255,255,0.05)', color: '#e03e3e',
                            padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.7rem', transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => e.target.style.background = 'rgba(224,62,62,0.1)'}
                          onMouseLeave={(e) => e.target.style.background = 'none'}
                          onClick={() => handleDelete(pb.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default Playbook;
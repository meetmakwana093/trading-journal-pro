import React, { useState } from 'react';
import { motion } from 'framer-motion';

const DataImport = ({ onBulkTradesImported }) => {
  const [showImportModal, setShowImportModal] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleImport = async () => {
    if (!file) return;

    setImportProgress(0);
    setShowImportModal(true);

    // Simulate import process
    const intervals = [
      { progress: 25, time: 500 },
      { progress: 50, time: 1000 },
      { progress: 75, time: 1500 },
      { progress: 100, time: 2000 }
    ];

    let i = 0;
    const interval = setInterval(() => {
      i++;
      setImportProgress(intervals[i].progress);
      if (i >= intervals.length - 1) {
        clearInterval(interval);
        setShowImportModal(false);
        setImportProgress(0);
        if (onBulkTradesImported) {
          // In real app, would parse and import the CSV/JSON file
          onBulkTradesImported([]);
        }
      }
    }, intervals[i].time - (intervals[i - 1]?.time || 0));
  };

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0', margin: '0 0 24px 0' }}>
          📥 Data Import
        </h1>

        <p style={{ color: '#7a7a7a', margin: '0 0 16px 0', fontSize: '0.9rem' }}>
          Import trades from CSV or JSON file
        </p>

        {/* File Upload */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
            Select File
          </label>
          <div style={{ border: '2px dashed rgba(255,255,255,0.1)', borderRadius: '12px', padding: '40px 24px', textAlign: 'center', transition: 'border-color 0.3s' }
            onMouseEnter={(e) => e.target.style.borderColor = '#c9a84c'}
            onMouseLeave={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}>
            <svg style={{ width: '32px', height: '32px', margin: '0 auto 8px', color: '#7a7a7a' }} viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 3H7c-2.76 0-5 2.24-5 5v4a2 2 0 0 0 2 2h4c2.76 0 5-2.24 5-5v-4c0-2.76-2.24-5-5-5zM7 3v4a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-4zm3 8H5l2-6h10l2 6z" />
            </svg>
            <p style={{ color: '#7a7a7a', margin: '0' }}>Drag & drop or browse files</p>
            <input
              type="file"
              accept=".csv,.json"
              style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', border: 0} }
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Import Progress */}
        {showImportModal && importProgress > 0 && (
          <div style={{ background: '#1a1817', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
            <div style={{ width: '100%', height: '4px', background: '#12110f', borderRadius: '2px', overflow: 'hidden', marginBottom: '16px' }}>
              <div style={{ width: `${importProgress}%`, height: '100%', background: '#c9a84c' }}></div>
            </div>
            <p style={{ color: '#7a7a7a', fontSize: '0.8rem' }}>Importing...</p>
            <p style={{ color: '#c9a84c', fontWeight: '600', marginTop: '8px' }}>{importProgress}%</p>
          </div>
        )}

        {/* Quick Import Example */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Example CSV Format</h3>
          <pre style={{ background: '#12110f', padding: '16px', borderRadius: '8px', color: '#7a7a7a', fontSize: '0.7rem', overflow: 'auto' }}>
symbol,date,session,direction,entryPrice,exitPrice,profitLoss,reason
EURUSD,2024-01-15,New York,LONG,1.0850,1.0870,200,fearly exit
GBPUSD,2024-01-16,London,SHORT,1.2650,1.2620,-300,following signal
XAUUSD,2024-01-17,Asian,LONG,2035,2050,1500,good riskReward
          </pre>
        </div>

        {/* Action Buttons */}
        <div style={{ marginTop: '32px', display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
          <button
            style={{
              background: 'none', border: '1px solid rgba(255,255,255,0.05)', color: '#7a7a7a',
              padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = 'rgba(201,168,76,0.1)'}
            onMouseLeave={(e) => e.target.style.background = 'none'}
            onClick={() => setFile(null)}
          >
            Cancel
          </button>
          <button
            style={{
              background: '#c9a84c', color: '#0d0d0d', border: 'none', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#a88a3e'}
            onMouseLeave={(e) => e.target.style.background = '#c9a84c'}
            onClick={handleImport}
            disabled={!file}
          >
            {file ? 'Import Trades' : 'Select File First'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default DataImport;
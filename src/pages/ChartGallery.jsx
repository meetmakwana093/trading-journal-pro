import React from 'react';

const ChartGallery = () => {
  const charts = [
    { id: 1, name: 'Equity Curve', type: 'area', description: 'Running equity balance over time' },
    { id: 2, name: 'Drawdown Chart', type: 'area', description: 'Maximum drawdown tracking' },
    { id: 3, name: 'Daily P&L', type: 'bar', description: 'Daily profit and loss breakdown' },
    { id: 4, name: 'Weekly R-Multiple', type: 'bar', description: 'R-multiple distribution histogram' },
    { id: 5, name: 'Symbol Performance', type: 'bar', description: 'Performance by trading instrument' },
    { id: 6, name: 'Session Performance', type: 'bar', description: 'Performance by trading session' },
    { id: 7, name: 'Win/Loss Streaks', type: 'custom', description: 'Consecutive win/loss tracking' },
    { id: 8, name: 'Profit Factor', type: 'gauge', description: 'Gross profit vs gross loss ratio' }
  ];

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0', margin: '0 0 24px 0' }}>
          📊 Chart Gallery
        </h1>

        <p style={{ color: '#7a7a7a', margin: '0 0 24px 0', fontSize: '0.9rem' }}>
          Select a chart type to visualize your trading data
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill', gap: '24px', marginBottom: '24px' }}>
          {charts.map((chart, i) => (
            <div key={chart.id} style={{
              background: '#1a1817', borderRadius: '16px', padding: '24px', textAlign: 'center',
              transition: 'background 0.2s', border: '1px solid rgba(255,255,255,0.03)'
            }}>
              <div style={{ width: '64px', height: '64px', margin: '0 auto 16px', background: '#12110f', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg style={{ width: '32px', height: '32px', color: '#c9a84c' }} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3 3v2h2v2h4v2h8v2h4v2H7v2H3zM3 9v2H1v2h2v2h4v2h8v2h4v2H7v2H3zM3 15v2H1v2h2v2h4v2h8v2h4v2H7v2H3zM3 21v2h2v2h4v2h8v2h4v2H7v2H3zM15 3h4v2h-4V3zM15 9h4v2h-4V9zM15 15h4v2h-4v-2h-2v2h-4v2zM15 21h4v2h-4v-2h-2v2h-4v2zM9 3h-2v2h2V3zM9 9h-2v2h2V9zM9 15h-2v2h2v-2zM9 21h-2v2h2v-2z" />
                </svg>
              </div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#c9a84c', marginBottom: '8px' }}>{chart.name}</h3>
              <p style={{ color: '#7a7a7a', fontSize: '0.85rem', margin: '0' }}>{chart.description}</p>
            </div>
          ))}
        </div>

        {/* Chart Preview Area */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '32px', minHeight: '300px' }}>
          <h3 style={{ color: '#7a7a7a', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Chart Preview</h3>
          <p style={{ color: '#7a7a7a', fontSize: '0.9rem', lineHeight: '1.6' }}>
            Click on any chart in the gallery above to see a live preview with your trading data.
            Charts are available for all application pages including:
          </p>
          <ul style={{ margin: '16px 0 0 0', padding: '0 0 0 16px', color: '#7a7a7a', fontSize: '0.8rem' }}>
            <li>Equity curve with gradient fills</li>
            <li>Drawdown tracking with high watermark</li>
            <li>Daily/weekly P&L breakdowns</li>
            <li>Symbol and session performance</li>
            <li>R-multiple distribution histograms</li>
            <li>Risk/ reward ratio gauges</li>
          </ul>
        </div>
      </div>
    </motion.div>
  );
};

export default ChartGallery;
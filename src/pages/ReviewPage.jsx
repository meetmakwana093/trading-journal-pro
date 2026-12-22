import React from 'react';

const ReviewPage = ({ trades = [], onUpdateTrade }) => {
  const [showQuickReview, setShowQuickReview] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState(null);

  // Calculate review metrics
  const totalTrades = trades.length;
  const winningTrades = trades.filter(t => t.profitLoss > 0).length;
  const losingTrades = trades.filter(t => t.profitLoss < 0).length;
  const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : 0;
  const totalPnL = trades.reduce((sum, t) => sum + t.profitLoss, 0);
  const avgWin = winningTrades > 0 ? (trades.filter(t => t.profitLoss > 0).reduce((sum, t) => sum + t.profitLoss, 0) / winningTrades) : 0;
  const avgLoss = losingTrades > 0 ? (trades.filter(t => t.profitLoss < 0).reduce((sum, t) => sum + Math.abs(t.profitLoss), 0) / losingTrades) : 0;

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0' }}>
            📝 Journal Review
          </h1>
          <p style={{ color: '#7a7a7a', margin: '8px 0 0 0', fontSize: '0.9rem' }}>
            Review your trading performance and journal entries
          </p>
        </div>

        {/* Key Metrics */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4', gap: '20px' }}>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Trades</div>
              <div style={{ color: '#f0f0f0', fontSize: '1.5rem', fontWeight: '600' }}>{totalTrades}</div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Win Rate</div>
              <div style={{ color: '#28c849', fontSize: '1.5rem', fontWeight: '600' }}>{winRate}%</div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>P&L</div>
              <div style={{ color: totalPnL >= 0 ? '#28c849' : '#e03e3e', fontSize: '1.5rem', fontWeight: '600' }}>
                {totalPnL >= 0 ? '+' : ''}{totalPnL}
              </div>
            </div>
            <div>
              <div style={{ color: '#7a7a7a', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Avg Win</div>
              <div style={{ color: '#28c849', fontSize: '1.5rem', fontWeight: '600' }}>{formatCurrency(avgWin)}</div>
            </div>
          </div>
        </div>

        {/* Trade List for Review */}
        <div style={{ marginTop: '24px' }}>
          <h2 style={{ fontSize: '14px', color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Trade Review</h2>

          {trades.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: '#7a7a7a' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
              <p>No trades to review</p>
            </div>
          ) : (
            <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#7a7a7a', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12x' }}>#</th>
                    <th style={{ padding: '10px 12x' }}>Symbol</th>
                    <th style={{ padding: '10px 12x' }}>Direction</th>
                    <th style={{ padding: '10px 12x' }}>Entry</th>
                    <th style={{ padding: '10px 12x' }}>Exit</th>
                    <th style={{ padding: '10px 12x', textAlign: 'right' }}>P&L</th>
                    <th style={{ padding: '10px 12x' }}>Result</th>
                    <th style={{ padding: '10px 12x' }}>Review Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t, i) => (
                    <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '10px 12x' }}>{trades.length - i}</td>
                      <td style={{ padding: '10px 12x', color: '#f0f0f0' }}>{t.symbol}</td>
                      <td style={{ padding: '10px 12x', color: t.direction === 'LONG' ? '#28c849' : '#e03e3e' }}>{t.direction}</td>
                      <td style={{ padding: '10px 12x', color: '#7a7a7a' }}>{t.entryPrice || '—'}</td>
                      <td style={{ padding: '10px 12x', color: '#7a7a7a' }}>{t.exitPrice || '—'}</td>
                      <td style={{ padding: '10px 12x', textAlign: 'right', color: t.profitLoss >= 0 ? '#28c849' : '#e03e3e', fontFamily: 'JetBrains Mono, monospace' }}>
                        {t.profitLoss}
                      </td>
                      <td style={{ padding: '10px 12x', color: t.profitLoss >= 0 ? '#28c849' : '#e03e3e' }}>
                        {t.profitLoss > 0 ? 'WIN' : t.profitLoss < 0 ? 'LOSS' : 'BE'}
                      </td>
                      <td style={{ padding: '10px 12x', color: '#7a7a7a' }}>
                        <textarea
                          rows={2}
                          style={{ width: '100%', background: '#12110f', border: '1px solid rgba(255,255,255,0.04)', color: '#f0f0f0', padding: '8px', borderRadius: '8px', fontSize: '0.75rem', outline: 'none', resize: 'vertical' }}
                        >Review notes...</textarea>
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

export default ReviewPage;
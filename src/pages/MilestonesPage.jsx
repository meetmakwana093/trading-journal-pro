import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';

const MilestonesPage = ({ trades = [] }) => {
  const milestones = useMemo(() => {
    const ms = [];
    const totalTrades = trades.length;
    const winningTrades = trades.filter(t => t.profitLoss > 0).length;
    const losingTrades = trades.filter(t => t.profitLoss < 0).length;
    const breakEvenTrades = totalTrades - winningTrades - losingTrades;
    const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : 0;
    const totalPnL = trades.reduce((sum, t) => sum + t.profitLoss, 0);

    // Milestone 1: First trade
    ms.push({
      id: 1,
      title: 'First Trade',
      description: 'Logged your first trade',
      achieved: totalTrades > 0,
      progress: totalTrades > 0 ? 100 : 0
    });

    // Milestone 2: 10 trades
    ms.push({
      id: 2,
      title: '10 Trades Club',
      description: 'Reached 10 total trades',
      achieved: totalTrades >= 10,
      progress: totalTrades >= 10 ? 100 : Math.round((totalTrades / 10) * 100)
    });

    // Milestone 3: 50 trades
    ms.push({
      id: 3,
      title: '50 Trades Milestone',
      description: 'Reached 50 total trades',
      achieved: totalTrades >= 50,
      progress: totalTrades >= 50 ? 100 : Math.round((totalTrades / 50) * 100)
    });

    // Milestone 4: First profit
    const firstProfitTrade = trades.find(t => t.profitLoss > 0);
    ms.push({
      id: 4,
      title: 'First Profitable Trade',
      description: 'First trade with positive P&L',
      achieved: !!firstProfitTrade,
      progress: !!firstProfitTrade ? 100 : 0
    });

    // Milestone 5: Positive P&L
    ms.push({
      id: 5,
      title: 'Positive P&L',
      description: 'Total P&L is positive',
      achieved: totalPnL > 0,
      progress: totalPnL > 0 ? 100 : 0
    });

    // Milestone 6: 50% win rate
    ms.push({
      id: 6,
      title: '50%+ Win Rate',
      description: 'Win rate of 50% or higher',
      achieved: winRate >= 50,
      progress: winRate >= 50 ? 100 : Math.round(winRate)
    });

    // Milestone 7: Consistent profitability
    ms.push({
      id: 7,
      title: '3-Month Consistency',
      description: '3 consecutive months with positive P&L',
      achieved: false, // Would need monthly data
      progress: 0
    });

    return ms;
  }, [trades]);

  const completedCount = milestones.filter(m => m.achieved).length;
  const totalCount = milestones.length;

  return (
    <motion.div style={{ background: '#0d0c0b', minHeight: '100vh', padding: '32px', color: '#f0f0f0', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#f0f0f0' }}>
            🏆 Milestones
          </h1>
          <p style={{ color: '#7a7a7a', margin: '8px 0 0 0', fontSize: '0.9rem' }}>
            Trading achievements and progress tracking
          </p>
        </div>

        {/* Milestones Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill', gap: '20px', marginBottom: '24px' }}>
          {milestones.map((milestone, i) => (
            <div key={milestone.id} style={{
              background: '#1a1817', borderRadius: '12px', padding: '24px', textAlign: 'center',
              border: milestone.achieved ? '2px solid #28c849' : '2px solid rgba(255,255,255,0.05)',
              transition: 'border 0.3s'
            }}>
              <div style={{ width: '48px', height: '48px', margin: '0 auto 16px', background: milestone.achieved ? 'rgba(40,200,73,0.1)' : 'rgba(255,255,255,0.03)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {milestone.achieved ? '✓' : '◻'}
              </div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: milestone.achieved ? '#28c849' : '#7a7a7a', marginBottom: '8px' }}>{milestone.title}</h3>
              <p style={{ color: '#7a7a7a', fontSize: '0.85rem', margin: '8px 0 0 0' }}>{milestone.description}</p>
              <div style={{ marginTop: '12px' }}>
                <div style={{ color: milestone.achieved ? '#28c849' : '#e03e3e', fontWeight: 'bold', fontSize: '1.2rem' }}>
                  {milestone.progress}%
                </div>
                <div style={{ color: '#7a7a7a', fontSize: '0.7rem', marginTop: '4px' }}>
                  {milestone.achieved ? 'Completed' : 'In Progress'}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Progress Summary */}
        <div style={{ background: '#1a1817', borderRadius: '16px', padding: '24px', marginTop: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#7a7a7a', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Progress: {completedCount} of {totalCount} milestones completed
            </span>
            <span style={{ color: completedCount === totalCount ? '#28c849' : '#f2994a', fontWeight: 'bold', fontSize: '0.8rem' }}>
              {completedCount === totalCount ? 'All Complete!' : 'Keep Going'}
            </span>
          </div>
          <div style={{ marginTop: '12px', height: '4px', background: '#12110f', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${(completedCount / totalCount) * 100}%`, height: '100%', background: '#28c849' }}></div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default MilestonesPage;
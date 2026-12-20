import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, AreaChart, Area, ResponsiveContainer, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';

// Pages
import ReviewPage from './pages/ReviewPage';
import MilestonesPage from './pages/MilestonesPage';
import Analytics from './pages/Analytics.jsx';
import MissedTradeDB from './pages/MissedTradeDB.jsx';
import TradesDB from './pages/TradeDB.jsx';
import Playbook from './pages/Playbook.jsx';
import ChartGallery from './pages/ChartGallery.jsx';
import DailyPrep from './pages/DailyPrep.jsx';
import EconomicCalendar from './pages/EconomicCalendar.jsx';
import AICoach from './pages/AICoach.jsx';
import DataImport from './pages/DataImport.jsx';
import Settings from './pages/Settings.jsx';
import LoginPage from './pages/LoginPage';

// Prop Firm Pages
import PropFirmOverview from './pages/PropFirmOverview.jsx';
import RiskDrawdown from './pages/RiskDrawdown.jsx';
import PerformanceAnalytics from './pages/PerformanceAnalytics.jsx';
import PayoutTracker from './pages/PayoutTracker.jsx';
import ChallengeSettings from './pages/ChallengeSettings.jsx';

import { getUser, getToken, saveAuth, logout } from './auth/authService';
import './App.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const AnimatedNumber = ({ value, prefix = '', suffix = '', decimals = 2 }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseFloat(value) || 0;
    if (start === end) {
      setDisplay(end);
      return;
    }
    const duration = 1000;
    const step = (end - start) / (duration / 16);
    let current = start;
    const timer = setInterval(() => {
      current += step;
      if ((step > 0 && current >= end) || (step < 0 && current <= end)) {
        setDisplay(end);
        clearInterval(timer);
      } else {
        setDisplay(parseFloat(current.toFixed(decimals)));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{prefix}{display.toFixed(decimals)}{suffix}</span>;
};

const MagneticCard = ({ children, style, className, ...props }) => {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 30 });
  const springY = useSpring(y, { stiffness: 300, damping: 30 });

  const handleMouseMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.08);
    y.set((e.clientY - centerY) * 0.08);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ ...style, x: springX, y: springY }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const val = payload[0].value;
    const isNegative = val < 0;
    const color = isNegative ? '#FF3333' : '#00FF88';
    return (
      <div style={{
        background: 'rgba(10, 14, 23, 0.95)', border: `1px solid ${color}`,
        padding: '12px 16px', borderRadius: '8px',
        boxShadow: `0 8px 24px rgba(0,0,0,0.4), 0 0 12px ${isNegative ? 'rgba(255,51,51,0.2)' : 'rgba(0,255,136,0.2)'}`,
        backdropFilter: 'blur(10px)'
      }}>
        <p style={{ color: 'rgba(255,255,255,0.6)', margin: '0 0 4px 0', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '1px' }}>
          {label}
        </p>
        <p style={{ color: color, margin: 0, fontWeight: 800, fontSize: '1.2rem', fontFamily: 'JetBrains Mono, monospace' }}>
          {val >= 0 ? '+' : '-'}${Math.abs(val).toFixed(2)}
        </p>
      </div>
    );
  }
  return null;
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [trades, setTrades] = useState([]);
  const [missedTrades, setMissedTrades] = useState([]);
  const [playbooks, setPlaybooks] = useState([]);
  const [charts, setCharts] = useState([]);
  const [user, setUser] = useState(getUser());

  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());

  // 🟢 NEW: Calendar Modal State
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);

  // ✅ QUICK ADD: tells TradesDB to open its form right after navigating
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // Prop Firm Challenge
  const [selectedPropAccountId, setSelectedPropAccountId] = useState(null);
const [propAccounts, setPropAccounts] = useState([]);

  const parseTags = (tags) => {
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string' && tags.trim() !== '') return tags.split(',').map(t => t.trim());
    return [];
  };

  const formatTradeData = (data) => ({
    id: data.id,
    symbol: data.symbol,
    entryPrice: parseFloat(data.entryPrice !== undefined ? data.entryPrice : data.entry_price) || 0,
    exitPrice: parseFloat(data.exitPrice !== undefined ? data.exitPrice : data.exit_price) || 0,
    stopLoss: parseFloat(data.stopLoss !== undefined ? data.stopLoss : data.stop_loss) || 0,
    profitLoss: parseFloat(data.profitLoss !== undefined ? data.profitLoss : data.profit_loss) || 0,
    riskReward: parseFloat(data.riskReward !== undefined ? data.riskReward : data.risk_reward) || 0,
    entryTime: data.entryTime || data.entry_time,
    session: data.session || '',
    direction: data.direction || '',
    followedPlan: data.followedPlan !== undefined ? data.followedPlan : data.followed_plan,
    rating: data.rating || 5,
    mistakes: data.mistakes || '',
    wentRight: data.wentRight || data.went_right || '',
    entryWindow: data.entryWindow || data.entry_window || '',
    model: data.model || '',
    playbookId: data.playbookId || data.playbook_id || null,
    positiveTags: parseTags(data.positiveTags || data.positive_tags),
    negativeTags: parseTags(data.negativeTags || data.negative_tags),
    account: data.account || '',
    be: data.be || false,
    win: (parseFloat(data.profitLoss !== undefined ? data.profitLoss : data.profit_loss) || 0) > 0,
    // Prop Firm fields
    propAccountId: data.propAccountId || data.prop_account_id || null,
    commission: parseFloat(data.commission) || 0,
    swap: parseFloat(data.swap) || 0,
    status: data.status || 'CLOSED',
    floatingPnl: parseFloat(data.floating_pnl) || 0,
    closeTime: data.close_time
  });

  const formatMissedTradeData = (data) => ({
    id: data.id,
    symbol: data.symbol,
    missedEntryPrice: parseFloat(data.missedEntryPrice !== undefined ? data.missedEntryPrice : data.missed_entry_price) || 0,
    missedExitPrice: parseFloat(data.missedExitPrice !== undefined ? data.missedExitPrice : data.missed_exit_price) || 0,
    predictedPnl: parseFloat(data.predictedPnl !== undefined ? data.predictedPnl : data.predicted_pnl) || 0,
    date: data.date || data.entry_time,
    reason: data.reason || ''
  });

  useEffect(() => {
    if (!user) return;

    fetch(`${API}/trades`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setTrades(data.map(formatTradeData)); })
      .catch(err => console.error('Failed to fetch trades:', err));

    fetch(`${API}/missed-trades`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setMissedTrades(data.map(formatMissedTradeData)); })
      .catch(err => console.error('Failed to fetch missed trades:', err));

    fetch(`${API}/playbooks`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setPlaybooks(data); })
      .catch(err => console.error('Failed to fetch playbooks:', err));

    fetch(`${API}/charts`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setCharts(data); })
      .catch(err => console.error('Failed to fetch charts:', err));

    // Fetch prop firm accounts
    fetch(`${API}/prop-accounts`, { headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0 && !selectedPropAccountId) {
          setSelectedPropAccountId(data[0].id);
        }
        setPropAccounts(data);
      })
      .catch(err => console.error('Failed to fetch prop accounts:', err));
  }, [user]);

  const handleAddTrade = (newTrade) => {
    const safeTrade = { entryPrice: 0, exitPrice: 0, stopLoss: 0, riskReward: 0, ...newTrade };
    fetch(`${API}/trades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(safeTrade)
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
        return res.json();
      })
      .then(saved => {
        if (!saved || !saved.symbol) return;
        setTrades((prev) => [formatTradeData(saved), ...prev]);
      })
      .catch(() => alert("⚠️ Connection Error: Could not reach the database backend."));
  };

  const handleDeleteTrade = (idToDelete) => {
    fetch(`${API}/trades/${idToDelete}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(() => setTrades((prev) => prev.filter(trade => trade.id !== idToDelete)))
      .catch(err => console.error('Failed to delete trade:', err));
  };

  const handleUpdateTrade = (updatedTrade) => {
    fetch(`${API}/trades/${updatedTrade.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(updatedTrade)
    })
      .then(res => res.json())
      .then(saved => {
        if (!saved || !saved.symbol) return;
        const mapped = formatTradeData(saved);
        setTrades((prev) => prev.map(trade => trade.id === mapped.id ? mapped : trade));
      })
      .catch(err => console.error('Failed to update trade:', err));
  };

  const handleAddMissedTrade = (newMissedTrade) => {
    fetch(`${API}/missed-trades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(newMissedTrade)
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
        return res.json();
      })
      .then(saved => {
        if (!saved || !saved.symbol) return;
        setMissedTrades((prev) => [formatMissedTradeData(saved), ...prev]);
      })
      .catch(() => alert("⚠️ Connection Error: Could not save missed trade."));
  };

  const handleDeleteMissedTrade = (idToDelete) => {
    fetch(`${API}/missed-trades/${idToDelete}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(() => setMissedTrades((prev) => prev.filter(trade => trade.id !== idToDelete)))
      .catch(err => console.error('Failed to delete missed trade:', err));
  };

  const handleAddPlaybook = (newPb) => {
    fetch(`${API}/playbooks`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` }, body: JSON.stringify(newPb) })
      .then(res => res.json())
      .then(saved => setPlaybooks(prev => [saved, ...prev]))
      .catch(err => console.error('Failed to save playbook:', err));
  };

  const handleDeletePlaybook = (id) => {
    fetch(`${API}/playbooks/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(() => setPlaybooks(prev => prev.filter(p => p.id !== id)))
      .catch(err => console.error('Failed to delete playbook:', err));
  };

  const handleAddChart = (newChart) => {
    fetch(`${API}/charts`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` }, body: JSON.stringify(newChart) })
      .then(res => res.json())
      .then(saved => setCharts(prev => [saved, ...prev]))
      .catch(err => console.error('Failed to save chart:', err));
  };

  const handleDeleteChart = (id) => {
    fetch(`${API}/charts/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${getToken()}` } })
      .then(() => setCharts(prev => prev.filter(c => c.id !== id)))
      .catch(err => console.error('Failed to delete chart:', err));
  };

  const handleLogin = (userData) => setUser(userData);

  const handleLogout = () => {
    logout();
    setUser(null);
    setTrades([]);
    setMissedTrades([]);
    setPlaybooks([]);
    setCharts([]);
  };

  // ✅ QUICK ADD: go to Trades DB and ask it to open the add-trade form
  const handleQuickAdd = () => {
    setQuickAddOpen(true);
    setActiveTab('tradesDb');
  };

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(y => y - 1);
    } else {
      setCalendarMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(y => y + 1);
    } else {
      setCalendarMonth(m => m + 1);
    }
  };

  const sidebarGroups = [
    {
      category: 'Overview',
      items: [
        { label: 'Dashboard', value: 'home', icon: '⚡' },
        { label: 'Milestones', value: 'milestones', icon: '🏆' },
      ]
    },
    {
      category: 'Prop Firm Challenge',
      items: [
        { label: 'Prop Firm Overview', value: 'propFirmOverview', icon: '🏢' },
        { label: 'Risk & Drawdown', value: 'riskDrawdown', icon: '📉' },
        { label: 'Performance Analytics', value: 'performanceAnalytics', icon: '📈' },
        { label: 'Payout Tracker', value: 'payoutTracker', icon: '💰' },
        { label: 'Challenge Settings', value: 'challengeSettings', icon: '⚙️' }
      ]
    },
    {
      category: 'Trading Vault',
      items: [
        { label: 'Trades DB', value: 'tradesDb', icon: '📗' },
        { label: 'Missed Trades', value: 'missedTradesDb', icon: '🎯' },
        { label: 'Broker Import', value: 'dataImport', icon: '☁️' }
      ]
    },
    {
      category: 'Strategy & Review',
      items: [
        { label: 'Playbook', value: 'playbook', icon: '📘' },
        { label: 'Chart Gallery', value: 'chartGallery', icon: '🖼️' },
        { label: 'Analytics', value: 'analytics', icon: '📊' },
        { label: 'Journal Review', value: 'review', icon: '📝' },
      ]
    },
    {
      category: 'Tools & Workflow',
      items: [
        { label: 'Pre-Market Prep', value: 'dailyPrep', icon: '📓' },
        { label: 'Economic Calendar', value: 'economicCalendar', icon: '📅' },
        { label: 'AI Trading Coach', value: 'aiCoach', icon: '🤖' }
      ]
    },
    {
      category: 'Configuration',
      items: [
        { label: 'Risk Settings', value: 'settings', icon: '⚙️' }
      ]
    }
  ];

  const currentStreak = trades.slice(0, 5).reduce(
    (acc, t) => (t.profitLoss > 0 && acc.active ? { count: acc.count + 1, active: true } : { ...acc, active: false }),
    { count: 0, active: true }
  ).count;

  const calculateMetrics = (tradesList) => {
    const total = tradesList.length;
    if (total === 0) {
      return { winRate: 0, totalPnL: 0, returns: 0, profitFactor: 0, maxDrawdown: 0, avgWin: 0, avgLoss: 0, expectancy: 0 };
    }
    const winningTrades = tradesList.filter(t => t.profitLoss > 0);
    const losingTrades = tradesList.filter(t => t.profitLoss < 0);
    const winning = winningTrades.length;
    const losing = losingTrades.length;
    const winRate = (winning / total) * 100;
    const totalPnL = tradesList.reduce((sum, t) => sum + t.profitLoss, 0);
    const expectancy = totalPnL / total;
    const returns = (totalPnL / 10000) * 100;
    const grossProfit = winningTrades.reduce((sum, t) => sum + t.profitLoss, 0);
    const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.profitLoss, 0));
    const profitFactor = grossLoss === 0 ? 0 : grossProfit / grossLoss;

    const sortedTrades = [...tradesList].sort((a, b) => new Date(a.entryTime) - new Date(b.entryTime));
    let cumulative = 0, peak = 0, maxDrawdown = 0;
    sortedTrades.forEach(t => {
      cumulative += t.profitLoss;
      if (cumulative > peak) peak = cumulative;
      const drawdown = peak === 0 ? 0 : ((peak - cumulative) / peak) * 100;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    });

    const avgWin = winning === 0 ? 0 : grossProfit / winning;
    const avgLoss = losing === 0 ? 0 : grossLoss / losing;

    return {
      winRate: parseFloat(winRate.toFixed(2)),
      totalPnL: parseFloat(totalPnL.toFixed(2)),
      returns: parseFloat(returns.toFixed(2)),
      profitFactor: parseFloat(profitFactor.toFixed(2)),
      maxDrawdown: parseFloat(maxDrawdown.toFixed(2)),
      avgWin: parseFloat(avgWin.toFixed(2)),
      avgLoss: parseFloat(avgLoss.toFixed(2)),
      expectancy: parseFloat(expectancy.toFixed(2))
    };
  };

  const calculateAccountGrowth = (trades) => {
    const sortedTrades = [...trades].sort((a, b) => new Date(a.entryTime) - new Date(b.entryTime));
    let cumulative = 0;
    return sortedTrades.map((t, index) => {
      cumulative += t.profitLoss;
      return { trade: `T${index + 1}`, cumulative: parseFloat(cumulative.toFixed(2)), date: t.entryTime };
    });
  };

  const accountGrowthData = calculateAccountGrowth(trades);
  
  const getGradientOffset = () => {
    if (accountGrowthData.length === 0) return 0;
    const dataMax = Math.max(...accountGrowthData.map(i => i.cumulative));
    const dataMin = Math.min(...accountGrowthData.map(i => i.cumulative));
    if (dataMax <= 0) return 0;
    if (dataMin >= 0) return 1;
    return dataMax / (dataMax - dataMin);
  };
  
  const off = getGradientOffset();

  const calculateRecoveryFactor = (trades) => {
    if (trades.length === 0) return 0;
    const totalPnL = trades.reduce((sum, t) => sum + t.profitLoss, 0);
    const sortedTrades = [...trades].sort((a, b) => new Date(a.entryTime) - new Date(b.entryTime));
    let cumulative = 0, peak = 0, maxDrawdown = 0;
    sortedTrades.forEach(t => {
      cumulative += t.profitLoss;
      if (cumulative > peak) peak = cumulative;
      const drawdown = peak === 0 ? 0 : ((peak - cumulative) / peak) * 100;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    });
    return maxDrawdown === 0 ? 0 : totalPnL / (maxDrawdown / 100 * Math.abs(peak));
  };

  const calculateConsistencyScore = (trades) => {
    if (trades.length === 0) return 0;
    const winningTrades = trades.filter(t => t.profitLoss > 0);
    const winRate = winningTrades.length / trades.length;
    const metrics = calculateMetrics(trades);
    const profitFactorScore = Math.min(metrics.profitFactor, 3) / 3;
    return parseFloat((winRate * 0.6 + profitFactorScore * 0.4) * 100).toFixed(2);
  };

  const formatCurrency = (number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD',
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(number);
  };

  // Fetch prop firm metrics for dashboard
  const [propMetrics, setPropMetrics] = useState(null);
  const [propMetricsLoading, setPropMetricsLoading] = useState(false);

  const fetchPropMetrics = async () => {
    if (!selectedPropAccountId) return;
    setPropMetricsLoading(true);
    try {
      const res = await fetch(`${API}/prop-accounts/${selectedPropAccountId}/metrics`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPropMetrics(data);
      }
    } catch (err) {
      console.error('Failed to fetch prop metrics:', err);
    } finally {
      setPropMetricsLoading(false);
    }
  };

  useEffect(() => {
    fetchPropMetrics();
  }, [selectedPropAccountId, trades.length]); // Refetch when trades change

  const getCalendarData = (trades) => {
    const grouped = {};
    trades.forEach(t => {
      if (!t.entryTime) return;
      const date = t.entryTime.split('T')[0];
      if (!grouped[date]) grouped[date] = 0;
      grouped[date] += t.profitLoss;
    });
    const calendarData = {};
    for (const [date, pnl] of Object.entries(grouped)) {
      let color = 'darkgray';
      if (pnl > 0) color = 'green';
      else if (pnl < 0) color = 'red';
      calendarData[date] = { color, pnl: parseFloat(pnl.toFixed(2)) };
    }
    return calendarData;
  };

  const calculateDOWPerformance = (trades) => {
    const dow = { 'Mon': 0, 'Tue': 0, 'Wed': 0, 'Thu': 0, 'Fri': 0, 'Sat': 0, 'Sun': 0 };
    trades.forEach(t => {
      if (t.entryTime) {
        const d = new Date(t.entryTime);
        const day = d.toLocaleDateString('en-US', { weekday: 'short' });
        if (dow[day] !== undefined) dow[day] += t.profitLoss;
      }
    });
    return Object.keys(dow).map(day => ({ day, pnl: parseFloat(dow[day].toFixed(2)) }));
  };

  const metrics = calculateMetrics(trades);
  const calendarData = getCalendarData(trades);
  const dowData = calculateDOWPerformance(trades);

  const currentMonth = calendarMonth;
  const currentYear = calendarYear;
  const currentMonthName = new Date(calendarYear, calendarMonth).toLocaleString('default', { month: 'long' });
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  const profileData = [
    { subject: 'Win Rate', A: metrics.winRate, fullMark: 100 },
    { subject: 'Plan Adherence', A: trades.length ? (trades.filter(t => t.followedPlan !== false).length / trades.length) * 100 : 0, fullMark: 100 },
    { subject: 'Consistency Score', A: parseFloat(calculateConsistencyScore(trades)), fullMark: 100 },
    { subject: 'Profit Factor', A: Math.min((metrics.profitFactor / 3) * 100, 100), fullMark: 100 },
    { subject: 'Recovery Factor', A: Math.min((calculateRecoveryFactor(trades) / 3) * 100, 100), fullMark: 100 },
  ];

  // ✅ FIXED: this line was missing the `if (!user)` check
  if (!user) return <LoginPage onLogin={handleLogin} />;

  const metricCards = [
    { label: 'Win Rate', value: metrics.winRate, suffix: '%', color: '#00FF88', glow: 'rgba(0,255,136,0.4)' },
    { label: 'Total P&L', value: metrics.totalPnL, prefix: '$', color: metrics.totalPnL >= 0 ? '#00FF88' : '#FF3333', glow: metrics.totalPnL >= 0 ? 'rgba(0,255,136,0.4)' : 'rgba(255,51,51,0.4)' },
    { label: 'Returns', value: metrics.returns, suffix: '%', color: metrics.returns >= 0 ? '#00FF88' : '#FF3333', glow: 'rgba(0,255,136,0.4)' },
    { label: 'Profit Factor', value: metrics.profitFactor, color: '#00FF88', glow: 'rgba(0,255,136,0.4)' },
  ];

  // Prop Firm Dashboard Metric Cards
  const propMetricCards = propMetrics ? [
    { label: 'Challenge Status', value: propMetrics.account?.status || '—', color: '#F2994A', glow: 'rgba(242,153,74,0.4)' },
    { label: 'Profit Target', value: `${propMetrics.profitTarget?.targetProgress?.toFixed(1) || 0}%`, suffix: '', color: propMetrics.profitTarget?.targetCompleted ? '#00FF88' : '#F2994A', glow: 'rgba(242,153,74,0.4)' },
    { label: 'Daily DD Used', value: `${propMetrics.dailyLoss?.utilizationPercent?.toFixed(1) || 0}%`, suffix: '', color: propMetrics.dailyLoss?.breached ? '#FF3333' : '#FF5555', glow: 'rgba(255,51,51,0.4)', warning: propMetrics.dailyLoss?.breached },
    { label: 'Max DD Used', value: `${propMetrics.maxDrawdown ? ((propMetrics.maxDrawdown.currentDrawdown / propMetrics.maxDrawdown.limit) * 100).toFixed(1) : 0}%`, suffix: '', color: propMetrics.maxDrawdown?.breached ? '#FF3333' : '#8B5CF6', glow: 'rgba(139,92,246,0.4)', warning: propMetrics.maxDrawdown?.breached },
    { label: 'Trading Days', value: `${propMetrics.tradingDays?.actual || 0} / ${propMetrics.tradingDays?.minimumRequired || 5}`, suffix: '', color: '#2D9CDB', glow: 'rgba(45,156,219,0.4)' },
    { label: 'Account Balance', value: propMetrics.currentBalance ? `$${propMetrics.currentBalance.toLocaleString()}` : '—', color: '#3b82f6', glow: 'rgba(59,130,246,0.4)' },
  ] : [];

  // 🟢 NEW: Calculation for the Calendar Day Modal
  const selectedDayTrades = selectedCalendarDate ? trades.filter(t => {
    const dateStr = (t.entryTime || t.date || '').split('T')[0].split(' ')[0];
    return dateStr === selectedCalendarDate;
  }) : [];
  const selectedDayMetrics = calculateMetrics(selectedDayTrades);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: '#080B14', color: '#FFF', overflow: 'hidden', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif' }}>

      {/* BACKGROUND EFFECTS */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 80% 50% at 20% -10%, rgba(0,255,136,0.06) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 110%, rgba(59,130,246,0.05) 0%, transparent 60%), radial-gradient(ellipse 40% 30% at 50% 50%, rgba(139,92,246,0.03) 0%, transparent 70%)' }} />
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.03, backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />

      {/* 🟢 NEW: Calendar Click Detailed Day Modal */}
      <AnimatePresence>
        {selectedCalendarDate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex',
              justifyContent: 'center', alignItems: 'center', padding: '20px'
            }}
            onClick={(e) => { if(e.target === e.currentTarget) setSelectedCalendarDate(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              style={{
                background: 'rgba(13,17,28,0.98)', border: '1px solid rgba(0,255,136,0.2)',
                borderRadius: '20px', width: '100%', maxWidth: '800px', maxHeight: '85vh',
                display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.8)'
              }}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '1.5rem', color: '#FFF' }}>Session Review</h2>
                  <div style={{ color: '#9B9A97', fontSize: '0.9rem' }}>
                    {new Date(selectedCalendarDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCalendarDate(null)}
                  style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#FFF', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >✕</button>
              </div>
              
              <div style={{ padding: '24px', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9B9A97', textTransform: 'uppercase', marginBottom: '6px' }}>Net P&L</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: selectedDayMetrics.totalPnL >= 0 ? '#00FF88' : '#FF3333', fontFamily: 'JetBrains Mono, monospace' }}>
                      {selectedDayMetrics.totalPnL >= 0 ? '+' : ''}${selectedDayMetrics.totalPnL}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9B9A97', textTransform: 'uppercase', marginBottom: '6px' }}>Win Rate</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF', fontFamily: 'JetBrains Mono, monospace' }}>{selectedDayMetrics.winRate}%</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9B9A97', textTransform: 'uppercase', marginBottom: '6px' }}>Executions</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#2D9CDB', fontFamily: 'JetBrains Mono, monospace' }}>{selectedDayTrades.length}</div>
                  </div>
                </div>

                <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', color: '#FFF' }}>Trade Breakdown</h3>
                <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#9B9A97', textAlign: 'left' }}>
                        <th style={{ padding: '12px 16px' }}>Symbol</th>
                        <th style={{ padding: '12px 16px' }}>Side</th>
                        <th style={{ padding: '12px 16px' }}>Entry</th>
                        <th style={{ padding: '12px 16px' }}>Exit</th>
                        <th style={{ padding: '12px 16px', textAlign: 'right' }}>P&L ($)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDayTrades.map((t, idx) => (
                        <tr key={idx} style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 700 }}>{t.symbol}</td>
                          <td style={{ padding: '12px 16px', color: t.direction === 'LONG' ? '#00FF88' : '#FF3333' }}>{t.direction}</td>
                          <td style={{ padding: '12px 16px', color: '#D1D5DB' }}>{t.entryPrice || '-'}</td>
                          <td style={{ padding: '12px 16px', color: '#D1D5DB' }}>{t.exitPrice || '-'}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: t.profitLoss >= 0 ? '#00FF88' : '#FF3333' }}>
                            {t.profitLoss >= 0 ? '+' : ''}${t.profitLoss}
                          </td>
                        </tr>
                      ))}
                      {selectedDayTrades.length === 0 && <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#6B7280' }}>No trades logged for this day.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SLIDING SIDEBAR & BACKDROP */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                zIndex: 40, cursor: 'pointer'
              }}
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              style={{
                position: 'fixed', top: 0, left: 0, bottom: 0, width: '280px',
                background: 'rgba(10, 14, 23, 0.98)', borderRight: '1px solid rgba(255,255,255,0.05)',
                zIndex: 50, display: 'flex', flexDirection: 'column',
                boxShadow: '20px 0 50px rgba(0,0,0,0.5)'
              }}
            >
              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <svg width="24" height="24" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '12px' }}>
                    <defs>
                      <linearGradient id="hboltG2" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#00FF88" />
                        <stop offset="100%" stopColor="#0088FF" />
                      </linearGradient>
                    </defs>
                    <polygon points="62,0 28,55 48,55 18,110 82,50 55,50 72,0" fill="url(#hboltG2)" />
                  </svg>
                  <span style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #ffffff 0%, #00FF88 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                    Journal Pro
                  </span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: '4px' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px' }}>
                {sidebarGroups.map(group => (
                  <div key={group.category} style={{ marginBottom: '32px' }}>
                    <div style={{ fontSize: '0.65rem', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, padding: '0 12px', marginBottom: '12px' }}>
                      {group.category}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {group.items.map(item => {
                        const isActive = activeTab === item.value;
                        return (
                          <motion.button
                            key={item.value}
                            onClick={() => { setActiveTab(item.value); setIsSidebarOpen(false); }}
                            whileHover={{ x: 4 }}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '12px',
                              padding: '10px 12px', background: isActive ? 'rgba(0, 255, 136, 0.08)' : 'transparent',
                              border: 'none', borderRadius: '8px', cursor: 'pointer',
                              color: isActive ? '#00FF88' : '#9CA3AF',
                              fontWeight: isActive ? 600 : 500, fontSize: '0.9rem',
                              transition: 'background 0.2s, color 0.2s', textAlign: 'left'
                            }}
                          >
                            <span style={{ fontSize: '1.1rem', opacity: isActive ? 1 : 0.6 }}>{item.icon}</span>
                            {item.label}
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* DYNAMIC SIDEBAR METRICS WIDGETS */}
              <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.15)', borderRadius: '10px', padding: '10px 14px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>Execution Streak</span>
                  <span style={{ color: '#00FF88', fontWeight: 800, fontSize: '0.85rem' }}>🔥 {currentStreak} Wins</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: '#6B7280', marginBottom: '4px' }}>Monthly Target Progress</div>
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(Math.max((metrics.totalPnL / 1000) * 100, 0), 100)}%`, height: '100%', background: '#00FF88' }} />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1, overflow: 'hidden' }}>
        <header style={{
          height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 24px', borderBottom: '1px solid rgba(255,255,255,0.03)', zIndex: 10,
          background: 'rgba(8,11,20,0.6)', backdropFilter: 'blur(10px)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button
              onClick={() => setIsSidebarOpen(true)}
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#FFF', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: '#FFF', margin: 0, textTransform: 'capitalize' }}>
                {activeTab.replace(/([A-Z])/g, ' $1').trim()}
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.15)', borderRadius: '8px', padding: '6px 12px' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#00FF88', boxShadow: '0 0 6px #00FF88' }} />
              <span style={{ color: '#00FF88', fontWeight: 600, fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace' }}>
                {user?.email || 'User'}
              </span>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              style={{
                background: 'rgba(255,51,51,0.08)', border: '1px solid rgba(255,51,51,0.25)',
                color: '#FF5555', padding: '6px 14px', borderRadius: '8px',
                cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
                transition: 'all 0.2s', fontFamily: 'Inter, sans-serif'
              }}
            >
              Logout
            </motion.button>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 40px' }}>
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{ display: 'flex', gap: '1.5rem', width: '100%' }}
              >
                <div className="left-column">
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
                  >
                    <MagneticCard style={{ background: 'rgba(13,17,28,0.9)', border: '1px solid rgba(0,255,136,0.12)', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                      <h3 style={{ color: 'rgba(255,255,255,0.7)', margin: '0 0 15px 0', fontSize: '0.8rem', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Performance Profile</h3>
                      <ResponsiveContainer width="100%" height={230}>
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={profileData}>
                          <PolarGrid stroke="rgba(255,255,255,0.06)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 9 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                          <Radar name="Performance" dataKey="A" stroke="#00FF88" fill="#00FF88" fillOpacity={0.15} strokeWidth={2} />
                          <Tooltip contentStyle={{ background: '#0D111C', border: '1px solid rgba(0,255,136,0.2)', borderRadius: '8px', fontSize: '0.8rem' }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </MagneticCard>

                    <MagneticCard style={{ background: 'rgba(13,17,28,0.9)', border: '1px solid rgba(0,255,136,0.12)', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                      <h3 style={{ color: 'rgba(255,255,255,0.7)', margin: '0 0 15px 0', fontSize: '0.8rem', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Day of Week</h3>
                      <ResponsiveContainer width="100%" height={230}>
                        <BarChart data={dowData} barSize={22}>
                          <defs>
                            <linearGradient id="dowGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00FF88" stopOpacity={1} /><stop offset="100%" stopColor="#00B35F" stopOpacity={0.8} /></linearGradient>
                            <linearGradient id="dowRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF3333" stopOpacity={1} /><stop offset="100%" stopColor="#B32424" stopOpacity={0.8} /></linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                          <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={<CustomTooltip />} />
                          <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                            {dowData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? 'url(#dowGreen)' : 'url(#dowRed)'} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </MagneticCard>

                    <MagneticCard style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,51,51,0.2)', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 24px rgba(255,51,51,0.05), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                      <h3 style={{ color: '#FF3333', margin: '0 0 15px 0', fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Psychology Bleed</span>
                        <span style={{ fontSize: '1rem' }}>🧠</span>
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '4px' }}>Cost of Broken Rules</div>
                          <div style={{ color: '#FF3333', fontSize: '1.6rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>
                            ${Math.abs(trades.filter(t => !t.followedPlan && t.profitLoss < 0).reduce((sum, t) => sum + t.profitLoss, 0)).toFixed(2)}
                          </div>
                        </div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)' }} />
                        <div>
                          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '4px' }}>Plan Adherence</div>
                          <div style={{ color: '#FFF', fontSize: '1.2rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                            {trades.length ? ((trades.filter(t => t.followedPlan).length / trades.length) * 100).toFixed(0) : 0}%
                          </div>
                        </div>
                      </div>
                    </MagneticCard>
                  </motion.div>
                </div>

                <div className="center-column">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                  >
                    <div style={{ textAlign: 'center', marginBottom: '24px', background: 'linear-gradient(135deg, rgba(0,255,136,0.04) 0%, rgba(59,130,246,0.03) 100%)', padding: '28px 24px', borderRadius: '20px', border: '1px solid rgba(0,255,136,0.1)', boxShadow: '0 0 60px rgba(0,255,136,0.04), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                      <motion.h1
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        style={{ fontSize: '2.2rem', fontWeight: 800, margin: '0 0 8px 0', background: 'linear-gradient(135deg, #ffffff 0%, #00FF88 60%, #3b82f6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', letterSpacing: '-0.03em', lineHeight: 1.1 }}
                      >
                        Trading Dashboard
                      </motion.h1>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '12px', flexWrap: 'wrap' }}>
                        {[
                          { label: 'Win Rate', value: `${metrics.winRate}%`, color: '#00FF88' },
                          { label: 'Total P&L', value: `$${metrics.totalPnL}`, color: metrics.totalPnL >= 0 ? '#00FF88' : '#FF3333' },
                          { label: 'Profit Factor', value: metrics.profitFactor, color: '#00FF88' },
                        ].map((stat, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.8rem' }}>{stat.label}</span>
                            <span style={{ color: stat.color, fontWeight: 700, fontSize: '0.95rem', fontFamily: 'JetBrains Mono, monospace' }}>{stat.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
                      {metricCards.map((card, i) => (
                        <motion.div
                          key={card.label}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 + i * 0.08 }}
                          whileHover={{ y: -4, boxShadow: `0 12px 40px ${card.glow}` }}
                          style={{ background: 'rgba(13,17,28,0.95)', border: `1px solid rgba(255,255,255,0.07)`, borderRadius: '16px', padding: '20px 16px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s', boxShadow: '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)' }}
                        >
                          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', marginBottom: '10px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{card.label}</div>
                          <div style={{ color: card.color, fontSize: '2rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '-0.02em' }}>
                            <AnimatedNumber value={card.value} prefix={card.prefix || ''} suffix={card.suffix || ''} />
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    {/* Prop Firm Challenge Metrics */}
                    {propMetrics && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        style={{ marginBottom: '20px' }}
                      >
                        <h3 style={{ margin: '0 0 12px 0', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                          Prop Firm Challenge
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
                          {propMetricCards.map((card, i) => (
                            <motion.div
                              key={card.label}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.3 + i * 0.06 }}
                              whileHover={{ y: -4, boxShadow: `0 12px 40px ${card.glow}` }}
                              style={{ background: card.warning ? 'rgba(255,51,51,0.05)' : 'rgba(13,17,28,0.95)', border: card.warning ? '1px solid rgba(255,51,51,0.2)' : `1px solid rgba(255,255,255,0.07)`, borderRadius: '16px', padding: '16px 12px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s', boxShadow: card.warning ? '0 4px 20px rgba(255,51,51,0.2)' : '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)' }}
                            >
                              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem', marginBottom: '6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{card.label}</div>
                              <div style={{ color: card.warning ? '#FF3333' : card.color, fontSize: '1.4rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '-0.02em' }}>
                                {card.value}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    <MagneticCard style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)', marginBottom: '24px' }}>
                      <h3 style={{ color: 'rgba(255,255,255,0.6)', margin: '0 0 14px 0', fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                        Account Growth Pipeline
                      </h3>
                      <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={accountGrowthData}>
                          <defs>
                            <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                              <stop offset={off} stopColor="#00FF88" stopOpacity={0.4} />
                              <stop offset={off} stopColor="#FF3333" stopOpacity={0.4} />
                            </linearGradient>
                            <linearGradient id="splitStroke" x1="0" y1="0" x2="0" y2="1">
                              <stop offset={off} stopColor="#00FF88" stopOpacity={1} />
                              <stop offset={off} stopColor="#FF3333" stopOpacity={1} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                          <XAxis dataKey="trade" stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                          <Area
                            type="monotone"
                            dataKey="cumulative"
                            stroke="url(#splitStroke)"
                            strokeWidth={3}
                            fill="url(#splitColor)"
                            activeDot={{ r: 6, fill: '#191919', stroke: 'url(#splitStroke)', strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </MagneticCard>

                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <motion.button whileHover={{ scale: 1.1, background: 'rgba(0,255,136,0.15)' }} whileTap={{ scale: 0.95 }} onClick={handlePrevMonth} style={{ background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.2)', color: '#00FF88', borderRadius: '8px', padding: '6px 14px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'all 0.2s' }}>←</motion.button>
                        <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{currentMonthName} {currentYear}</span>
                        <motion.button whileHover={{ scale: 1.1, background: 'rgba(0,255,136,0.15)' }} whileTap={{ scale: 0.95 }} onClick={handleNextMonth} style={{ background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.2)', color: '#00FF88', borderRadius: '8px', padding: '6px 14px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'all 0.2s' }}>→</motion.button>
                      </div>
                      <div className="calendar-header" style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem', letterSpacing: '0.08em' }}>
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => <div key={index} style={{ textAlign: 'center', textTransform: 'uppercase' }}>{day}</div>)}
                      </div>
                      <div className="calendar-days">
                        {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} className="calendar-day" style={{ visibility: 'hidden' }} />)}
                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                          const monthStr = (currentMonth + 1).toString().padStart(2, '0');
                          const dayStr = day.toString().padStart(2, '0');
                          const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
                          const data = calendarData[dateStr];
                          const isWeekend = [0, 6].includes(new Date(currentYear, currentMonth, day).getDay());
                          const dayClass = data ? (data.pnl > 0 ? 'positive' : data.pnl < 0 ? 'negative' : 'neutral') : isWeekend ? 'weekend' : '';
                          return (
                            <motion.div
                              key={dateStr}
                              onClick={() => setSelectedCalendarDate(dateStr)} // 🟢 Click handler added
                              whileHover={{ scale: 1.08, boxShadow: data ? (data.pnl > 0 ? '0 0 12px rgba(0,255,136,0.4)' : '0 0 12px rgba(255,51,51,0.4)') : 'none' }}
                              className={`calendar-day ${dayClass}`}
                              style={{ transition: 'all 0.2s', borderRadius: '8px', cursor: 'pointer' }} // 🟢 Cursor pointer added
                            >
                              <div className="calendar-day-number" style={{ fontSize: '0.8rem' }}>{day}</div>
                              {data && <div className="calendar-day-pnl" style={{ fontSize: '0.6rem' }}>{formatCurrency(data.pnl)}</div>}
                            </motion.div>
                          );
                        })}
                      </div>
                    </motion.div>
                  </motion.div>
                </div>

                <div className="right-column">
                  <motion.div
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                  >
                    <div style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(0,255,136,0.15)', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 0 30px rgba(0,255,136,0.06), inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px' }}>Expectancy</div>
                      <div style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: metrics.expectancy >= 0 ? '#00FF88' : '#FF3333', textShadow: metrics.expectancy >= 0 ? '0 0 30px rgba(0,255,136,0.4)' : '0 0 30px rgba(255,51,51,0.4)' }}>
                        <AnimatedNumber value={metrics.expectancy} prefix="$" />
                      </div>
                    </div>

                    {[
                      { title: 'Avg Win', value: formatCurrency(metrics.avgWin), color: '#00FF88', bg: 'rgba(0,255,136,0.04)' },
                      { title: 'Avg Loss', value: formatCurrency(metrics.avgLoss), color: '#FF3333', bg: 'rgba(255,51,51,0.04)' },
                      { title: 'Max Drawdown', value: `${metrics.maxDrawdown}%`, color: '#FF3333', bg: 'rgba(255,51,51,0.04)' },
                    ].map((card, i) => (
                      <motion.div key={card.title} whileHover={{ y: -2, boxShadow: '0 8px 30px rgba(0,0,0,0.3)' }} style={{ background: card.bg, border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', padding: '18px', boxShadow: '0 4px 16px rgba(0,0,0,0.3)', transition: 'all 0.2s' }}>
                        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>{card.title}</div>
                        <div style={{ color: card.color, fontSize: '1.6rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{card.value}</div>
                      </motion.div>
                    ))}

                    <motion.div whileHover={{ y: -2 }} style={{ background: 'rgba(59,130,246,0.04)', border: '1px solid rgba(59,130,246,0.12)', borderRadius: '14px', padding: '18px', textAlign: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.3)', transition: 'all 0.2s' }}>
                      <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>Total Trades</div>
                      <div style={{ color: '#3b82f6', fontSize: '2rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{trades.length}</div>
                    </motion.div>

                    {/* LIVE EXECUTION FEED */}
                    <MagneticCard style={{ background: 'rgba(13,17,28,0.95)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', padding: '18px', boxShadow: '0 4px 16px rgba(0,0,0,0.3)' }}>
                      <h3 style={{ color: 'rgba(255,255,255,0.6)', margin: '0 0 12px 0', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Recent Executions</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {trades.slice(0, 3).map((t, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: t.profitLoss >= 0 ? '#00FF88' : '#FF3333', boxShadow: `0 0 8px ${t.profitLoss >= 0 ? '#00FF88' : '#FF3333'}` }} />
                              <div>
                                <div style={{ color: '#FFF', fontSize: '0.85rem', fontWeight: 600 }}>{t.symbol}</div>
                                <div style={{ color: '#6B7280', fontSize: '0.65rem' }}>{t.model || 'Manual'}</div>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ color: t.profitLoss >= 0 ? '#00FF88' : '#FF3333', fontSize: '0.9rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                                {t.profitLoss >= 0 ? '+' : ''}{formatCurrency(t.profitLoss)}
                              </div>
                              <div style={{ color: '#6B7280', fontSize: '0.65rem', fontFamily: 'JetBrains Mono, monospace' }}>{t.riskReward ? `${t.riskReward}R` : '--'}</div>
                            </div>
                          </div>
                        ))}
                        {trades.length === 0 && <div style={{ color: '#6B7280', fontSize: '0.8rem', textAlign: 'center', padding: '10px 0' }}>No trades logged yet.</div>}
                      </div>
                    </MagneticCard>
                  </motion.div>
                </div>
              </motion.div>
            )} : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                style={{ flex: 1, width: '100%', maxWidth: '100%' }}
              >
                {activeTab === 'propFirmOverview' ? (
                  <PropFirmOverview trades={trades} selectedAccountId={selectedPropAccountId} onAccountChange={setSelectedPropAccountId} />
                ) : activeTab === 'riskDrawdown' ? (
                  <RiskDrawdown trades={trades} selectedAccountId={selectedPropAccountId} onAccountChange={setSelectedPropAccountId} />
                ) : activeTab === 'performanceAnalytics' ? (
                  <PerformanceAnalytics trades={trades} selectedAccountId={selectedPropAccountId} onAccountChange={setSelectedPropAccountId} />
                ) : activeTab === 'payoutTracker' ? (
                  <PayoutTracker trades={trades} selectedAccountId={selectedPropAccountId} onAccountChange={setSelectedPropAccountId} />
                ) : activeTab === 'challengeSettings' ? (
                  <ChallengeSettings trades={trades} selectedAccountId={selectedPropAccountId} onAccountChange={setSelectedPropAccountId} />
                ) : activeTab === 'playbook' ? (
                  <Playbook playbooks={playbooks} trades={trades} onAddPlaybook={handleAddPlaybook} onDeletePlaybook={handleDeletePlaybook} />
                ) : activeTab === 'chartGallery' ? (
                  <ChartGallery charts={charts} playbooks={playbooks} onAddChart={handleAddChart} onDeleteChart={handleDeleteChart} />
                ) : activeTab === 'analytics' ? (
                  <Analytics trades={trades} />
                ) : activeTab === 'review' ? (
                  <ReviewPage trades={trades} onUpdateTrade={handleUpdateTrade} />
                ) : activeTab === 'milestones' ? (
                  <MilestonesPage trades={trades} />
                ) : activeTab === 'missedTradesDb' ? (
                  <MissedTradeDB missedTrades={missedTrades} onAddMissedTrade={handleAddMissedTrade} onDeleteMissedTrade={handleDeleteMissedTrade} />
                ) : activeTab === 'tradesDb' ? (
                  // ✅ QUICK ADD: two new props passed to TradesDB
                  <TradesDB
                    trades={trades}
                    playbooks={playbooks}
                    onAddTrade={handleAddTrade}
                    onDeleteTrade={handleDeleteTrade}
                    onUpdateTrade={handleUpdateTrade}
                    autoOpenForm={quickAddOpen}
                    onAutoOpenHandled={() => setQuickAddOpen(false)}
                  />
                ) : activeTab === 'dailyPrep' ? (
                  <DailyPrep />
                ) : activeTab === 'economicCalendar' ? (
                  <EconomicCalendar />
                ) : activeTab === 'aiCoach' ? (
                  <AICoach trades={trades} playbooks={playbooks} />
                ) : activeTab === 'dataImport' ? (
                  <DataImport onBulkTradesImported={(newTrades) => setTrades(newTrades)} />
                ) : activeTab === 'settings' ? (
                  <Settings />
                ) : (
                  <div className="tab-content">Content for {activeTab}</div>
                )}
              </motion.div>
            )
          </AnimatePresence>
        </div>
      </div>

      {/* ✅ QUICK ADD: floating button, shown on the Dashboard only */}
      <AnimatePresence>
        {activeTab === 'home' && (
          <motion.button
            key="quick-add-btn"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            whileHover={{ scale: 1.05, boxShadow: '0 8px 30px rgba(0,255,136,0.35)' }}
            whileTap={{ scale: 0.97 }}
            onClick={handleQuickAdd}
            aria-label="Quick add a trade"
            style={{
              position: 'fixed', right: '28px', bottom: '28px', zIndex: 30,
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '12px 20px',
              background: 'linear-gradient(135deg, #00FF88 0%, #00CC6A 100%)',
              border: 'none', borderRadius: '12px',
              color: '#000000', fontWeight: 700, fontSize: '0.85rem',
              letterSpacing: '0.02em', fontFamily: 'Inter, sans-serif',
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(0,255,136,0.25)'
            }}
          >
            <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>+</span>
            Quick Add Trade
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
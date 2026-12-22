import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, AreaChart, Area, ResponsiveContainer, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import {
  Menu, X, ChevronLeft, ChevronRight, LogOut, User,
  Plus, TrendingUp, Target, AlertTriangle, Calendar,
  BookOpen, Database, Upload, BarChart2, LayoutDashboard,
  Trophy, Building, Shield, DollarSign, Settings as SettingsIcon,
  Clock, Brain, Zap, Activity, FileText, Search
} from 'lucide-react';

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
import PropFirmOverview from './pages/PropFirmOverview.jsx';
import RiskDrawdown from './pages/RiskDrawdown.jsx';
import PerformanceAnalytics from './pages/PerformanceAnalytics.jsx';
import PayoutTracker from './pages/PayoutTracker.jsx';
import ChallengeSettings from './pages/ChallengeSettings.jsx';

import { getUser, getToken, saveAuth, logout } from './auth/authService';
import './App.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const sidebarGroups = [
  {
    category: 'Overview',
    items: [
      { label: 'Dashboard', value: 'home', icon: LayoutDashboard },
      { label: 'Milestones', value: 'milestones', icon: Trophy },
    ]
  },
  {
    category: 'Prop Firm Challenge',
    items: [
      { label: 'Overview', value: 'propFirmOverview', icon: Building },
      { label: 'Risk & Drawdown', value: 'riskDrawdown', icon: Shield },
      { label: 'Performance', value: 'performanceAnalytics', icon: TrendingUp },
      { label: 'Payout Tracker', value: 'payoutTracker', icon: DollarSign },
      { label: 'Challenge Settings', value: 'challengeSettings', icon: SettingsIcon }
    ]
  },
  {
    category: 'Trading Vault',
    items: [
      { label: 'Trades Database', value: 'tradesDb', icon: Database },
      { label: 'Missed Trades', value: 'missedTradesDb', icon: Target },
      { label: 'Broker Import', value: 'dataImport', icon: Upload }
    ]
  },
  {
    category: 'Strategy & Review',
    items: [
      { label: 'Playbook', value: 'playbook', icon: BookOpen },
      { label: 'Chart Gallery', value: 'chartGallery', icon: BarChart2 },
      { label: 'Analytics', value: 'analytics', icon: Activity },
      { label: 'Journal Review', value: 'review', icon: FileText },
    ]
  },
  {
    category: 'Tools & Workflow',
    items: [
      { label: 'Pre-Market Prep', value: 'dailyPrep', icon: Clock },
      { label: 'Economic Calendar', value: 'economicCalendar', icon: Calendar },
      { label: 'AI Trading Coach', value: 'aiCoach', icon: Brain }
    ]
  },
  {
    category: 'Configuration',
    items: [
      { label: 'Risk Settings', value: 'settings', icon: SettingsIcon }
    ]
  }
];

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

const getGradientOffset = (accountGrowthData) => {
  if (accountGrowthData.length === 0) return 0;
  const dataMax = Math.max(...accountGrowthData.map(i => i.cumulative));
  const dataMin = Math.min(...accountGrowthData.map(i => i.cumulative));
  if (dataMax <= 0) return 0;
  if (dataMin >= 0) return 1;
  return dataMax / (dataMax - dataMin);
};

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

const formatCurrencySigned = (number) => {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(Math.abs(number));
  return `${number >= 0 ? '+' : '-'}${formatted}`;
};

const formatPnL = (number, showSign = true) => {
  const abs = Math.abs(number);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(abs);
  if (!showSign) return formatted;
  return `${number >= 0 ? '+' : '-'}${formatted}`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const val = payload[0].value;
    const isNegative = val < 0;
    const color = isNegative ? '#e5484d' : '#4cc38a';
    return (
      <div style={{
        background: '#1c1a18', border: `1px solid ${color}`,
        padding: '12px 16px', borderRadius: '10px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
      }}>
        <p style={{ color: '#aaa398', margin: '0 0 4px 0', fontSize: '11px', textTransform: 'uppercase', fontWeight: 500, letterSpacing: '0.06em' }}>
          {label}
        </p>
        <p style={{ color: color, margin: 0, fontWeight: 600, fontSize: '14px', fontFamily: 'JetBrains Mono, monospace' }}>
          {val >= 0 ? '+' : ''}${Math.abs(val).toFixed(2)}
        </p>
      </div>
    );
  }
  return null;
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [trades, setTrades] = useState([]);
  const [missedTrades, setMissedTrades] = useState([]);
  const [playbooks, setPlaybooks] = useState([]);
  const [charts, setCharts] = useState([]);
  const [user, setUser] = useState(getUser());

  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const [selectedPropAccountId, setSelectedPropAccountId] = useState(null);
  const [propAccounts, setPropAccounts] = useState([]);

  const [propMetrics, setPropMetrics] = useState(null);
  const [propMetricsLoading, setPropMetricsLoading] = useState(false);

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
  }, [selectedPropAccountId, trades.length]);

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
      .catch(() => alert("Connection Error: Could not reach the database backend."));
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
      .catch(() => alert("Connection Error: Could not save missed trade."));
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

  const handleQuickAdd = () => {
    setQuickAddOpen(true);
    setActiveTab('tradesDb');
  };

  const handlePrevMonth = () => {
    setCalendarMonth(m => m === 0 ? 11 : m - 1);
    setCalendarYear(y => m === 0 ? y - 1 : y);
  };

  const handleNextMonth = () => {
    setCalendarMonth(m => m === 11 ? 0 : m + 1);
    setCalendarYear(y => m === 11 ? y + 1 : y);
  };

  // Memoized computations
  const currentStreak = useMemo(() =>
    trades.slice(0, 5).reduce(
      (acc, t) => (t.profitLoss > 0 && acc.active ? { count: acc.count + 1, active: true } : { ...acc, active: false }),
      { count: 0, active: true }
    ).count, [trades]
  );

  const metrics = useMemo(() => calculateMetrics(trades), [trades]);
  const accountGrowthData = useMemo(() => calculateAccountGrowth(trades), [trades]);
  const gradientOffset = useMemo(() => getGradientOffset(accountGrowthData), [accountGrowthData]);
  const recoveryFactor = useMemo(() => calculateRecoveryFactor(trades), [trades]);
  const consistencyScore = useMemo(() => calculateConsistencyScore(trades), [trades]);

  const calendarData = useMemo(() => {
    const grouped = {};
    trades.forEach(t => {
      if (!t.entryTime) return;
      const date = t.entryTime.split('T')[0];
      if (!grouped[date]) grouped[date] = 0;
      grouped[date] += t.profitLoss;
    });
    const calendarData = {};
    for (const [date, pnl] of Object.entries(grouped)) {
      calendarData[date] = { color: pnl > 0 ? 'positive' : pnl < 0 ? 'negative' : 'neutral', pnl: parseFloat(pnl.toFixed(2)) };
    }
    return calendarData;
  }, [trades]);

  const dowData = useMemo(() => {
    const dow = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
    trades.forEach(t => {
      if (t.entryTime) {
        const d = new Date(t.entryTime);
        const day = d.toLocaleDateString('en-US', { weekday: 'short' });
        if (dow[day] !== undefined) dow[day] += t.profitLoss;
      }
    });
    return Object.keys(dow).map(day => ({ day, pnl: parseFloat(dow[day].toFixed(2)) }));
  }, [trades]);

  const selectedDayTrades = useMemo(() =>
    selectedCalendarDate ? trades.filter(t => {
      const dateStr = (t.entryTime || t.date || '').split('T')[0].split(' ')[0];
      return dateStr === selectedCalendarDate;
    }) : [], [trades, selectedCalendarDate]
  );

  const selectedDayMetrics = useMemo(() => calculateMetrics(selectedDayTrades), [selectedDayTrades]);

  const currentMonthName = new Date(calendarYear, calendarMonth).toLocaleString('default', { month: 'long' });
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1).getDay();

  const profileData = useMemo(() => [
    { subject: 'Win rate', A: metrics.winRate, fullMark: 100 },
    { subject: 'Plan adherence', A: trades.length ? (trades.filter(t => t.followedPlan !== false).length / trades.length) * 100 : 0, fullMark: 100 },
    { subject: 'Consistency', A: parseFloat(consistencyScore), fullMark: 100 },
    { subject: 'Profit factor', A: Math.min((metrics.profitFactor / 3) * 100, 100), fullMark: 100 },
    { subject: 'Recovery factor', A: Math.min((recoveryFactor / 3) * 100, 100), fullMark: 100 },
  ], [metrics, trades.length, consistencyScore, recoveryFactor]);

  if (!user) return <LoginPage onLogin={handleLogin} />;

  const metricCards = [
    { label: 'Win rate', value: `${metrics.winRate}%`, color: 'positive' },
    { label: 'Total P&L', value: formatPnL(metrics.totalPnL), color: metrics.totalPnL >= 0 ? 'positive' : 'negative' },
    { label: 'Returns', value: `${metrics.returns >= 0 ? '+' : ''}${metrics.returns}%`, color: metrics.returns >= 0 ? 'positive' : 'negative' },
    { label: 'Profit factor', value: metrics.profitFactor.toFixed(2), color: 'accent' },
  ];

  const propMetricCards = propMetrics ? [
    { label: 'Challenge status', value: propMetrics.account?.status || '—', color: 'accent' },
    { label: 'Profit target', value: `${propMetrics.profitTarget?.targetProgress?.toFixed(1) || 0}%`, color: propMetrics.profitTarget?.targetCompleted ? 'positive' : 'accent' },
    { label: 'Daily DD used', value: `${propMetrics.dailyLoss?.utilizationPercent?.toFixed(1) || 0}%`, color: propMetrics.dailyLoss?.breached ? 'negative' : 'accent', warning: propMetrics.dailyLoss?.breached },
    { label: 'Max DD used', value: `${propMetrics.maxDrawdown ? ((propMetrics.maxDrawdown.currentDrawdown / propMetrics.maxDrawdown.limit) * 100).toFixed(1) : 0}%`, color: propMetrics.maxDrawdown?.breached ? 'negative' : 'accent', warning: propMetrics.maxDrawdown?.breached },
    { label: 'Trading days', value: `${propMetrics.tradingDays?.actual || 0} / ${propMetrics.tradingDays?.minimumRequired || 5}`, color: 'accent' },
    { label: 'Account balance', value: propMetrics.currentBalance ? formatCurrency(propMetrics.currentBalance) : '—', color: 'accent' },
  ] : [];

  return (
    <div className="app-shell">
      {/* Background — subtle warm tone, no gradients or noise */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(212,168,67,0.03) 0%, transparent 70%)' }} />

      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? '' : 'collapsed'}`} role="navigation" aria-label="Main navigation">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-mark" aria-hidden="true">
              <Zap size={16} />
            </div>
            <span className="sidebar-brand-text">Journal Pro</span>
          </div>
          <button className="sidebar-close btn btn-icon" onClick={() => setIsSidebarOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {sidebarGroups.map(group => (
            <div key={group.category} className="nav-group">
              <div className="nav-group-label">{group.category}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {group.items.map(item => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.value;
                  return (
                    <button
                      key={item.value}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => { setActiveTab(item.value); }}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" />
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-streak">
            <span className="sidebar-streak-label">Execution streak</span>
            <span className="sidebar-streak-value tabular">{currentStreak} wins</span>
          </div>
          <div className="sidebar-progress-label">Monthly target progress</div>
          <div className="sidebar-progress-bar">
            <div className="sidebar-progress-fill" style={{ width: `${Math.min(Math.max((metrics.totalPnL / 1000) * 100, 0), 100)}%` }} />
          </div>
        </div>
      </aside>

      {/* Mobile sidebar backdrop */}
      {isSidebarOpen && window.innerWidth < 1100 && (
        <div
          className="modal-overlay"
          onClick={() => setIsSidebarOpen(false)}
          style={{ zIndex: 40 }}
        />
      )}

      {/* Main content */}
      <main className="main-content">
        {/* Header */}
        <header className="header" role="banner">
          <div className="header-left">
            <button className="header-menu-btn btn btn-icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Toggle menu">
              <Menu size={20} />
            </button>
            <h1 className="header-title">
              {activeTab === 'home' ? 'Dashboard' :
               sidebarGroups.flatMap(g => g.items).find(i => i.value === activeTab)?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="header-right">
            <div className="header-user">
              <span className="header-user-indicator" aria-hidden="true" />
              <span>{user?.email || 'User'}</span>
            </div>
            <button className="btn btn-secondary header-logout" onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="page" role="main">
          {activeTab === 'home' ? (
            <DashboardContent
              trades={trades}
              metrics={metrics}
              profileData={profileData}
              dowData={dowData}
              accountGrowthData={accountGrowthData}
              gradientOffset={gradientOffset}
              calendarMonth={calendarMonth}
              calendarYear={calendarYear}
              calendarData={calendarData}
              currentMonthName={currentMonthName}
              daysInMonth={daysInMonth}
              firstDayOfMonth={firstDayOfMonth}
              selectedCalendarDate={selectedCalendarDate}
              setSelectedCalendarDate={setSelectedCalendarDate}
              selectedDayTrades={selectedDayTrades}
              selectedDayMetrics={selectedDayMetrics}
              propMetrics={propMetrics}
              propMetricCards={propMetricCards}
              metricCards={metricCards}
              currentStreak={currentStreak}
              handlePrevMonth={handlePrevMonth}
              handleNextMonth={handleNextMonth}
              handleQuickAdd={handleQuickAdd}
              quickAddOpen={quickAddOpen}
              setQuickAddOpen={setQuickAddOpen}
            />
          ) : (
            <TabContent
              activeTab={activeTab}
              trades={trades}
              missedTrades={missedTrades}
              playbooks={playbooks}
              charts={charts}
              selectedPropAccountId={selectedPropAccountId}
              setSelectedPropAccountId={setSelectedPropAccountId}
              handleAddTrade={handleAddTrade}
              handleDeleteTrade={handleDeleteTrade}
              handleUpdateTrade={handleUpdateTrade}
              handleAddMissedTrade={handleAddMissedTrade}
              handleDeleteMissedTrade={handleDeleteMissedTrade}
              handleAddPlaybook={handleAddPlaybook}
              handleDeletePlaybook={handleDeletePlaybook}
              handleAddChart={handleAddChart}
              handleDeleteChart={handleDeleteChart}
              quickAddOpen={quickAddOpen}
              setQuickAddOpen={setQuickAddOpen}
            />
          )}
        </div>
      </main>

      {/* Quick add floating button — only on dashboard */}
      {activeTab === 'home' && (
        <button
          className="btn btn-primary"
          onClick={handleQuickAdd}
          aria-label="Quick add a trade"
          style={{
            position: 'fixed', right: '24px', bottom: '24px', zIndex: 30,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
          }}
        >
          <Plus size={16} /> Quick add trade
        </button>
      )}

      {/* Calendar day modal */}
      {selectedCalendarDate && (
        <DayModal
          date={selectedCalendarDate}
          trades={selectedDayTrades}
          metrics={selectedDayMetrics}
          onClose={() => setSelectedCalendarDate(null)}
        />
      )}
    </div>
  );
}

/* ==========================================================================
   Dashboard Content — split into components for clarity
   ========================================================================== */

function DashboardContent(props) {
  const {
    trades, metrics, profileData, dowData, accountGrowthData, gradientOffset,
    calendarMonth, calendarYear, calendarData, currentMonthName, daysInMonth,
    firstDayOfMonth, selectedCalendarDate, setSelectedCalendarDate,
    selectedDayTrades, selectedDayMetrics, propMetrics, propMetricCards,
    metricCards, currentStreak, handlePrevMonth, handleNextMonth,
    handleQuickAdd, quickAddOpen, setQuickAddOpen
  } = props;

  const planAdherence = trades.length
    ? ((trades.filter(t => t.followedPlan !== false).length / trades.length) * 100).toFixed(0)
    : 0;
  const ruleBreakCost = trades
    .filter(t => !t.followedPlan && t.profitLoss < 0)
    .reduce((sum, t) => sum + t.profitLoss, 0);

  return (
    <div style={{ display: 'flex', gap: '24px', width: '100%' }}>
      {/* Left column — profile radar + DOW + psychology */}
      <aside style={{ flex: '0 0 280px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section className="section entrance">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Performance profile</h3></div>
            <div className="card-body" style={{ padding: '16px' }}>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={profileData}>
                  <PolarGrid stroke="rgba(239,233,222,0.06)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#8a847a', fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Performance" dataKey="A" stroke="#d4a843" fill="#d4a843" fillOpacity={0.12} strokeWidth={2} />
                  <Tooltip contentStyle={{ background: '#1c1a18', border: '1px solid rgba(212,168,67,0.2)', borderRadius: '8px', fontSize: '12px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="section entrance">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Day of week</h3></div>
            <div className="card-body" style={{ padding: '16px' }}>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dowData} barSize={20} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,233,222,0.04)" horizontal={false} />
                  <XAxis type="number" stroke="rgba(239,233,222,0.2)" tick={{ fontSize: 10, fill: '#8a847a' }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="day" type="category" stroke="rgba(239,233,222,0.2)" tick={{ fontSize: 10, fill: '#8a847a' }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip cursor={{ fill: 'rgba(239,233,222,0.05)' }} content={<CustomTooltip />} />
                  <Bar dataKey="pnl" radius={[0, 4, 4, 0]}>
                    {dowData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#4cc38a' : '#e5484d'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="section entrance">
          <div className="card" style={{ borderColor: 'rgba(229,72,77,0.15)' }}>
            <div className="card-header" style={{ borderColor: 'rgba(229,72,77,0.1)' }}>
              <h3 className="card-title" style={{ color: '#e5484d', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={14} /> Rule breaks
              </h3>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <div style={{ color: '#8a847a', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px', fontWeight: 500 }}>Cost of broken rules</div>
                <div style={{ color: '#e5484d', fontSize: '24px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }} className="tabular">
                  {formatPnL(ruleBreakCost)}
                </div>
              </div>
              <div style={{ height: '1px', background: 'rgba(239,233,222,0.06)' }} />
              <div>
                <div style={{ color: '#8a847a', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px', fontWeight: 500 }}>Plan adherence</div>
                <div style={{ color: '#efe9de', fontSize: '20px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }} className="tabular">
                  {planAdherence}%
                </div>
              </div>
            </div>
          </div>
        </section>
      </aside>

      {/* Center column — headline, metrics, equity curve, calendar */}
      <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Headline + key stats */}
        <section className="section entrance">
          <div className="card" style={{ background: 'rgba(28,26,24,0.9)', borderColor: 'rgba(212,168,67,0.12)', padding: '28px 24px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '28px', fontWeight: 500, margin: '0 0 16px 0', color: '#efe9de', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
              Your prop firm challenge, tracked
            </h2>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', flexWrap: 'wrap' }}>
              {[
                { label: 'Win rate', value: `${metrics.winRate}%`, color: '#4cc38a' },
                { label: 'Total P&L', value: formatPnL(metrics.totalPnL), color: metrics.totalPnL >= 0 ? '#4cc38a' : '#e5484d' },
                { label: 'Profit factor', value: metrics.profitFactor.toFixed(2), color: '#d4a843' },
              ].map((stat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#8a847a', fontSize: '13px' }}>{stat.label}</span>
                  <span style={{ color: stat.color, fontWeight: 600, fontSize: '15px', fontFamily: 'JetBrains Mono, monospace' }} className="tabular">{stat.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Metric cards row */}
        <section className="section entrance">
          <div className="grid-4">
            {metricCards.map((card, i) => (
              <div key={card.label} className="card metric-card entrance" style={{ animationDelay: `${80 + i * 40}ms` }}>
                <div className="metric-label">{card.label}</div>
                <div className={`metric-value ${card.color} tabular`}>{card.value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Prop firm challenge metrics */}
        {propMetrics && (
          <section className="section entrance">
            <div className="section-header">
              <h3 className="section-title">Prop firm challenge</h3>
            </div>
            <div className="grid-6">
              {propMetricCards.map((card, i) => (
                <div key={card.label} className={`card metric-card ${card.warning ? 'entrance' : 'entrance'}`} style={{
                  background: card.warning ? 'rgba(229,72,77,0.04)' : 'var(--bg-card)',
                  borderColor: card.warning ? 'rgba(229,72,77,0.15)' : 'var(--border-hair)',
                  animationDelay: `${120 + i * 30}ms`
                }}>
                  <div className="metric-label">{card.label}</div>
                  <div className={`metric-value ${card.color} tabular`} style={{ fontSize: '20px' }}>{card.value}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Equity curve — the main moment */}
        <section className="section entrance">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Equity curve</h3></div>
            <div className="card-body" style={{ padding: '24px 16px' }}>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={accountGrowthData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="equityAbove" x1="0" y1="0" x2="0" y2="1">
                      <stop offset={gradientOffset} stopColor="#4cc38a" stopOpacity={0.35} />
                      <stop offset={gradientOffset} stopColor="#e5484d" stopOpacity={0.35} />
                    </linearGradient>
                    <linearGradient id="equityStroke" x1="0" y1="0" x2="0" y2="1">
                      <stop offset={gradientOffset} stopColor="#4cc38a" stopOpacity={1} />
                      <stop offset={gradientOffset} stopColor="#e5484d" stopOpacity={1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,233,222,0.04)" vertical={false} />
                  <XAxis dataKey="trade" stroke="rgba(239,233,222,0.2)" tick={{ fontSize: 10, fill: '#8a847a' }} axisLine={false} tickLine={false} />
                  <YAxis stroke="rgba(239,233,222,0.2)" tick={{ fontSize: 10, fill: '#8a847a' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ stroke: 'rgba(239,233,222,0.1)', strokeWidth: 1, strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    stroke="url(#equityStroke)"
                    strokeWidth={2.5}
                    fill="url(#equityAbove)"
                    activeDot={{ r: 5, fill: '#161513', stroke: 'url(#equityStroke)', strokeWidth: 2 }}
                  />
                  {/* Breakeven line */}
                  <Line type="monotone" dataKey="cumulative" stroke="transparent" />
                </AreaChart>
              </ResponsiveContainer>
              {/* Breakeven reference */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', padding: '0 8px', fontSize: '11px', color: '#8a847a' }}>
                <span>Breakeven</span>
                <span>{accountGrowthData.length ? formatCurrency(accountGrowthData[accountGrowthData.length - 1].cumulative) : '$0'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Calendar */}
        <section className="section entrance">
          <div className="card">
            <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px' }}>
              <h3 className="card-title" style={{ margin: 0 }}>Trading calendar</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button className="btn btn-ghost btn-icon" onClick={handlePrevMonth} aria-label="Previous month">
                  <ChevronLeft size={18} />
                </button>
                <span style={{ color: '#efe9de', fontSize: '13px', fontWeight: 500, letterSpacing: '0.02em', textTransform: 'uppercase', minWidth: '140px', textAlign: 'center' }}>
                  {currentMonthName} {calendarYear}
                </span>
                <button className="btn btn-ghost btn-icon" onClick={handleNextMonth} aria-label="Next month">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <div className="card-body" style={{ padding: '0 8px 8px' }}>
              <div className="calendar-header">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                  <div key={index}>{day}</div>
                ))}
              </div>
              <div className="calendar-grid">
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} className="calendar-day empty" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                  const monthStr = (calendarMonth + 1).toString().padStart(2, '0');
                  const dayStr = day.toString().padStart(2, '0');
                  const dateStr = `${calendarYear}-${monthStr}-${dayStr}`;
                  const data = calendarData[dateStr];
                  const isWeekend = [0, 6].includes(new Date(calendarYear, calendarMonth, day).getDay());
                  const isToday = dateStr === new Date().toISOString().split('T')[0];
                  let dayClass = 'calendar-day';
                  if (data) dayClass += ` ${data.color}`;
                  if (isWeekend) dayClass += ' weekend';
                  if (isToday) dayClass += ' today';
                  return (
                    <button
                      key={dateStr}
                      className={dayClass}
                      onClick={() => setSelectedCalendarDate(dateStr)}
                      aria-label={`${currentMonthName} ${day}, ${calendarYear}${data ? `, P&L ${formatPnL(data.pnl, false)}` : ''}`}
                    >
                      <div className="calendar-day-number">{day}</div>
                      {data && <div className="calendar-day-pnl tabular">{formatPnL(data.pnl, true)}</div>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </section>

      {/* Right column — expectancy, stats, recent trades */}
      <aside style={{ flex: '0 0 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section className="section entrance">
          <div className="card" style={{ textAlign: 'center', padding: '28px 20px' }}>
            <div style={{ color: '#8a847a', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px', fontWeight: 500 }}>Expectancy per trade</div>
            <div style={{ fontSize: '42px', fontWeight: 500, lineHeight: 1, color: metrics.expectancy >= 0 ? '#4cc38a' : '#e5484d', fontFamily: 'JetBrains Mono, monospace' }} className="tabular">
              {formatPnL(metrics.expectancy)}
            </div>
          </div>
        </section>

        <section className="section entrance">
          <div className="grid-2" style={{ gap: '12px' }}>
            {[
              { title: 'Avg win', value: formatCurrency(metrics.avgWin), color: 'positive' },
              { title: 'Avg loss', value: formatCurrency(metrics.avgLoss), color: 'negative' },
              { title: 'Max drawdown', value: `${metrics.maxDrawdown}%`, color: 'negative' },
              { title: 'Total trades', value: trades.length.toString(), color: 'accent' },
            ].map((card, i) => (
              <div key={card.title} className="card stat-card entrance" style={{ animationDelay: `${160 + i * 40}ms` }}>
                <div className="stat-label">{card.title}</div>
                <div className={`stat-value ${card.color} tabular`}>{card.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="section entrance">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Recent executions</h3></div>
            <div className="card-body" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {trades.length === 0 ? (
                <div style={{ color: '#8a847a', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>No trades logged yet</div>
              ) : (
                trades.slice(0, 5).map((t, i) => (
                  <div key={i} className="trade-row">
                    <div className="trade-main">
                      <div className={`trade-dot ${t.profitLoss >= 0 ? 'positive' : 'negative'}`} aria-hidden="true" />
                      <div className="trade-info">
                        <div className="trade-symbol">{t.symbol}</div>
                        <div className="trade-model">{t.model || 'Manual'} • {t.direction}</div>
                      </div>
                    </div>
                    <div className="trade-pnl">
                      <div className={`trade-pnl-value ${t.profitLoss >= 0 ? 'positive' : 'negative'} tabular`}>
                        {formatPnL(t.profitLoss)}
                      </div>
                      <div className="trade-pnl-rr tabular">{t.riskReward ? `${t.riskReward}R` : '—'}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}

/* ==========================================================================
   Other tabs content
   ========================================================================== */

function TabContent(props) {
  const {
    activeTab, trades, missedTrades, playbooks, charts,
    selectedPropAccountId, setSelectedPropAccountId,
    handleAddTrade, handleDeleteTrade, handleUpdateTrade,
    handleAddMissedTrade, handleDeleteMissedTrade,
    handleAddPlaybook, handleDeletePlaybook,
    handleAddChart, handleDeleteChart,
    quickAddOpen, setQuickAddOpen
  } = props;

  return (
    <div style={{ flex: 1, width: '100%', maxWidth: '100%' }}>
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
        <DataImport onBulkTradesImported={(newTrades) => {}} />
      ) : activeTab === 'settings' ? (
        <Settings />
      ) : (
        <div className="tab-content">Content for {activeTab}</div>
      )}
    </div>
  );
}

/* ==========================================================================
   Calendar day modal
   ========================================================================== */

function DayModal({ date, trades, metrics, onClose }) {
  const planAdherence = trades.length
    ? ((trades.filter(t => t.followedPlan !== false).length / trades.length) * 100).toFixed(0)
    : 0;

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Session review</h3>
            <div className="modal-subtitle">
              {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#8a847a', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', fontWeight: 500 }}>Net P&L</div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: metrics.totalPnL >= 0 ? '#4cc38a' : '#e5484d', fontFamily: 'JetBrains Mono, monospace' }} className="tabular">
                {formatPnL(metrics.totalPnL)}
              </div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#8a847a', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', fontWeight: 500 }}>Win rate</div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: '#efe9de', fontFamily: 'JetBrains Mono, monospace' }} className="tabular">{metrics.winRate}%</div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#8a847a', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', fontWeight: 500 }}>Executions</div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: '#d4a843', fontFamily: 'JetBrains Mono, monospace' }} className="tabular">{trades.length}</div>
            </div>
          </div>

          <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: 500, color: '#efe9de' }}>Trade breakdown</h4>
          <div className="card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'rgba(239,233,222,0.03)', color: '#8a847a', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px' }}>Symbol</th>
                  <th style={{ padding: '12px 16px' }}>Side</th>
                  <th style={{ padding: '12px 16px' }}>Entry</th>
                  <th style={{ padding: '12px 16px' }}>Exit</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>P&L</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t, idx) => (
                  <tr key={idx} style={{ borderTop: '1px solid rgba(239,233,222,0.04)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{t.symbol}</td>
                    <td style={{ padding: '12px 16px', color: t.direction === 'LONG' ? '#4cc38a' : '#e5484d' }}>{t.direction}</td>
                    <td style={{ padding: '12px 16px', color: '#aaa398' }}>{t.entryPrice || '—'}</td>
                    <td style={{ padding: '12px 16px', color: '#aaa398' }}>{t.exitPrice || '—'}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: t.profitLoss >= 0 ? '#4cc38a' : '#e5484d', fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatPnL(t.profitLoss)}
                    </td>
                  </tr>
                ))}
                {trades.length === 0 && <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#8a847a' }}>No trades logged for this day.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const JWT_SECRET = process.env.JWT_SECRET || 'TRADING_JWT_SECRET_2024';

// Database configuration from environment variables
const dbConfig = {
  host: process.env.DB_HOST || '103.212.121.69',
  user: process.env.DB_USER || 'trade_journal_user',
  password: process.env.DB_PASSWORD || 'MySql@122333',
  database: process.env.DB_NAME || 'trade_journal',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectionTimeout: 15000,
  idleTimeout: 12000,
  acquireTimeout: 15000,
  // Additional stability options
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  reconnect: true,
  maxRetries: 3
};

// Role-based access control middleware
const authorize = (requiredRole) => {
  // ✅ FIX 1: your routes call authorize('user') / authorize('admin') with STRINGS,
  // but the checks below compare NUMBERS (0 = user, 1 = admin). That made every
  // protected route return 403. Convert the string to its number once, here.
  const roleMap = { user: 0, admin: 1 };
  const needed = typeof requiredRole === 'string' ? roleMap[requiredRole] : requiredRole;

  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthenticated' });
      }
      // needed: 0 = user, 1 = admin
      if (needed === 1) {
        // Admin route: only users with role=1 (admin) can access
        if (req.user.role !== 1) {
          return res.status(403).json({ error: 'Access denied: admin role required' });
        }
      } else if (needed === 0) {
        // User route: allow if role=0 (user) OR role=1 (admin)
        // This lets admins manage users while regular users access their own data
        if (req.user.role !== 0 && req.user.role !== 1) {
          return res.status(403).json({ error: 'Access denied: user role required' });
        }
      } else {
        // Specific role check with integer comparison
        if (req.user.role !== needed) {
          return res.status(403).json({ error: `Access denied: requires role ${requiredRole}` });
        }
      }
      next();
    } catch (err) {
      res.status(500).json({ error: 'Authorization middleware error' });
    }
  };
};

const pool = mysql.createPool(dbConfig);

// Test database connection on startup with detailed logging
const testDbConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Successfully connected to MySQL database!');
    console.log(`   Host: ${dbConfig.host}`);
    console.log(`   Database: ${dbConfig.database}`);
    console.log(`   User: ${dbConfig.user}`);
    connection.release();
    return true;
  } catch (err) {
    console.error('❌ Database connection error:');
    console.error(`   Host: ${dbConfig.host}`);
    console.error(`   Database: ${dbConfig.database}`);
    console.error(`   Error: ${err.message}`);
    console.error(`   Code: ${err.code}`);
    console.error(`   Stack: ${err.stack}`);
    return false;
  }
};

testDbConnection();

// Handle pool errors gracefully
pool.on('error', (err) => {
  console.error('❌ MySQL pool error:', err.code, err.message);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.log('🔄 Connection lost, attempting to reconnect...');
  } else if (err.code === 'ER_CON_COUNT_ERROR') {
    console.log('⚠️ Too many connections');
  } else if (err.code === 'ECONNREFUSED') {
    console.log('❌ Connection refused - check if MySQL server is running');
  }
});

// Health check endpoint to test database connectivity
app.get('/api/health', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    res.json({
      status: 'ok',
      database: 'connected',
      host: dbConfig.host,
      database: dbConfig.database,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      error: err.message,
      code: err.code,
      timestamp: new Date().toISOString()
    });
  }
});

// Test database endpoint with simple query
app.get('/api/test-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 as test, NOW() as server_time');
    res.json({
      success: true,
      data: rows[0],
      message: 'Database query successful'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
      code: err.code
    });
  }
});

// Auto-create database tables
pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(() => {});

pool.query(`ALTER TABLE trades ADD COLUMN IF NOT EXISTS user_id INT`).catch(() => {});

// 🟢 NEW: Prop Firm Account Management tables
pool.query(`
  CREATE TABLE IF NOT EXISTS prop_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    prop_firm_name VARCHAR(100) NOT NULL,
    account_name VARCHAR(100) NOT NULL,
    account_number VARCHAR(50),
    initial_balance DECIMAL(15,2) NOT NULL DEFAULT 100000.00,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    challenge_type VARCHAR(50) DEFAULT '2-Phase',
    challenge_phase VARCHAR(50) DEFAULT 'Phase 1',
    profit_target_percent DECIMAL(5,2) DEFAULT 10.00,
    daily_loss_type VARCHAR(20) DEFAULT 'percent',
    daily_loss_value DECIMAL(15,2) DEFAULT 5.00,
    daily_loss_baseline VARCHAR(50) DEFAULT 'start_of_day_equity',
    include_floating_in_daily_loss TINYINT(1) DEFAULT 1,
    max_drawdown_type VARCHAR(20) DEFAULT 'percent',
    max_drawdown_value DECIMAL(15,2) DEFAULT 10.00,
    drawdown_calc_type VARCHAR(50) DEFAULT 'static',
    trailing_reference VARCHAR(20) DEFAULT 'equity',
    trailing_lock_at_initial TINYINT(1) DEFAULT 1,
    trailing_can_move_down TINYINT(1) DEFAULT 0,
    min_trading_days INT DEFAULT 5,
    max_trading_days INT DEFAULT NULL,
    consistency_enabled TINYINT(1) DEFAULT 0,
    max_consistency_percent DECIMAL(5,2) DEFAULT 40.00,
    max_position_size DECIMAL(15,2) DEFAULT NULL,
    profit_split_percent DECIMAL(5,2) DEFAULT 80.00,
    timezone VARCHAR(50) DEFAULT 'UTC',
    daily_reset_time VARCHAR(10) DEFAULT '17:00',
    allow_open_profits_for_target TINYINT(1) DEFAULT 0,
    start_date DATE,
    end_date DATE DEFAULT NULL,
    status VARCHAR(50) DEFAULT 'Phase 1',
    breach_reason VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status)
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS prop_account_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    user_id INT NOT NULL,
    type VARCHAR(20) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    description TEXT,
    transaction_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_account_id (account_id),
    INDEX idx_transaction_date (transaction_date)
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS prop_payouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    user_id INT NOT NULL,
    total_profit DECIMAL(15,2) NOT NULL,
    trader_share DECIMAL(15,2) NOT NULL,
    firm_share DECIMAL(15,2) NOT NULL,
    payout_date DATETIME NOT NULL,
    status VARCHAR(20) DEFAULT 'Completed',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_account_id (account_id)
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS prop_daily_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    snapshot_date DATE NOT NULL,
    start_balance DECIMAL(15,2) NOT NULL,
    start_equity DECIMAL(15,2) NOT NULL,
    peak_balance DECIMAL(15,2) NOT NULL,
    peak_equity DECIMAL(15,2) NOT NULL,
    high_watermark DECIMAL(15,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_account_date (account_id, snapshot_date),
    INDEX idx_account_id (account_id)
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS missed_trades (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    symbol VARCHAR(100) NOT NULL,
    missed_entry_price DECIMAL(15,4) DEFAULT 0,
    missed_exit_price DECIMAL(15,4) DEFAULT 0,
    predicted_pnl DECIMAL(15,4) NOT NULL,
    entry_time DATETIME NOT NULL,
    reason VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS playbooks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    timeframe VARCHAR(20) DEFAULT '15m',
    description TEXT,
    rules TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS chart_gallery (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    symbol VARCHAR(100) NOT NULL,
    setup_name VARCHAR(100) DEFAULT '',
    date DATETIME NOT NULL,
    image_url LONGTEXT NOT NULL, 
    pnl DECIMAL(15,4) DEFAULT 0,
    mistakes TEXT,
    lessons TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  pool.query(`ALTER TABLE chart_gallery MODIFY COLUMN image_url LONGTEXT NOT NULL`).catch(() => {});
}).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS premarket_prep (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    bias VARCHAR(20) DEFAULT 'NEUTRAL',
    readiness_score INT DEFAULT 8,
    checklist TEXT,
    key_levels TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_date (user_id, date)
  )
`).catch(() => {});

pool.query(`
  CREATE TABLE IF NOT EXISTS user_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    starting_balance DECIMAL(15,2) DEFAULT 10000.00,
    max_daily_loss DECIMAL(15,2) DEFAULT 500.00,
    risk_per_trade_percent DECIMAL(5,2) DEFAULT 1.00,
    default_session VARCHAR(50) DEFAULT 'New York',
    default_currency VARCHAR(10) DEFAULT 'USD',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )
`).catch(() => {});

// 🟢 FIXED: This will instantly expand your column limits to prevent crashes!
async function updateTradesTable() {
  const queries = [
    // ✅ FIX 2: your `users` table already existed WITHOUT a role column, so
    // CREATE TABLE IF NOT EXISTS above skipped it. Without this column, register
    // fails ("Unknown column 'role'") and login tokens carry no role.
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS role INT DEFAULT 0",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS user_id INT",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS stop_loss DECIMAL(15,4) DEFAULT 0",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS risk_reward DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS playbook_id INT DEFAULT NULL",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS prop_account_id INT DEFAULT NULL",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS commission DECIMAL(15,4) DEFAULT 0.0000",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS swap DECIMAL(15,4) DEFAULT 0.0000",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'CLOSED'",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS floating_pnl DECIMAL(15,4) DEFAULT 0.0000",
    "ALTER TABLE trades ADD COLUMN IF NOT EXISTS close_time DATETIME DEFAULT NULL",
    "ALTER TABLE trades MODIFY COLUMN symbol VARCHAR(100)",
    "ALTER TABLE missed_trades MODIFY COLUMN IF NOT EXISTS symbol VARCHAR(100)",
    "ALTER TABLE chart_gallery MODIFY COLUMN IF NOT EXISTS symbol VARCHAR(100)"
  ];
  for (let query of queries) {
    try { await pool.query(query); } catch (e) {}
  }
}
updateTradesTable();

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const mapDBToReact = (row) => ({
  id: row.id,
  symbol: row.symbol,
  entryPrice: parseFloat(row.entry_price) || 0,
  exitPrice: parseFloat(row.exit_price) || 0,
  stopLoss: parseFloat(row.stop_loss) || 0,
  profitLoss: parseFloat(row.profit_loss) || 0,
  riskReward: parseFloat(row.risk_reward) || 0,
  entryTime: row.entry_time,
  session: row.session || '',
  direction: row.direction || '',
  followedPlan: !!row.followed_plan,
  rating: row.rating || 5,
  mistakes: row.mistakes || '',
  wentRight: row.went_right || '',
  entryWindow: row.entry_window || '',
  model: row.model || '',
  playbookId: row.playbook_id || null,
  positiveTags: row.positive_tags ? row.positive_tags.split(',').filter(t => t) : [],
  negativeTags: row.negative_tags ? row.negative_tags.split(',').filter(t => t) : [],
  account: row.account || '',
  be: !!row.be,
  win: (parseFloat(row.profit_loss) || 0) > 0,
  // 🟢 NEW: Prop firm fields
  propAccountId: row.prop_account_id || null,
  commission: parseFloat(row.commission) || 0,
  swap: parseFloat(row.swap) || 0,
  status: row.status || 'CLOSED',
  floatingPnl: parseFloat(row.floating_pnl) || 0,
  closeTime: row.close_time
});

const mapChartDBToReact = (row) => ({
  id: row.id, symbol: row.symbol, setupName: row.setup_name || '', date: row.date,
  imageUrl: row.image_url, pnl: parseFloat(row.pnl) || 0, mistakes: row.mistakes || '', lessons: row.lessons || ''
});

// AUTH
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ error: 'Email already registered' });
    const hashedPassword = await bcrypt.hash(password, 10);
    // Special: meetmakwana093@gmail.com gets admin role (1), all others get regular user (0)
    const isAdminEmail = email === 'meetmakwana093@gmail.com';
    const roleValue = isAdminEmail ? 1 : 0;
    const [result] = await pool.query('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, hashedPassword, roleValue]);
    const token = jwt.sign({ id: result.insertId, email, role: roleValue }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: result.insertId, email, role: roleValue } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PLAYBOOKS
app.get('/api/playbooks', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM playbooks WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/playbooks', verifyToken, authorize('user'), async (req, res) => {
  const { name, timeframe, description, rules } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO playbooks (user_id, name, timeframe, description, rules) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, timeframe || '15m', description || '', rules || '']
    );
    const [rows] = await pool.query('SELECT * FROM playbooks WHERE id = ?', [result.insertId]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/playbooks/:id', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query('DELETE FROM playbooks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Admin: View all playbooks regardless of user
app.get('/api/admin/playbooks', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM playbooks ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// TRADES
app.get('/api/trades', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM trades WHERE user_id = ? ORDER BY entry_time DESC', [req.user.id]);
    res.json(rows.map(mapDBToReact));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/trades', verifyToken, authorize('user'), async (req, res) => {
  const { symbol, entryPrice, exitPrice, stopLoss, profitLoss, riskReward, playbookId, entryTime, session, direction, followedPlan, rating, mistakes, wentRight, entryWindow, model, positiveTags, negativeTags, account, be, propAccountId, commission, swap, status, floatingPnl, closeTime } = req.body;
  let mysqlEntryTime;
  try { mysqlEntryTime = new Date(entryTime).toISOString().slice(0, 19).replace('T', ' '); }
  catch (e) { mysqlEntryTime = new Date().toISOString().slice(0, 19).replace('T', ' '); }
  let mysqlCloseTime = null;
  if (closeTime) {
    try { mysqlCloseTime = new Date(closeTime).toISOString().slice(0, 19).replace('T', ' '); }
    catch (e) { mysqlCloseTime = null; }
  }

  // Resolve Prop Firm account: accept either internal prop_accounts.id or external account_number
  let resolvedPropAccountId = null;
  if (propAccountId) {
    // Try internal ID first
    const [propById] = await pool.query('SELECT id FROM prop_accounts WHERE id = ? AND user_id = ?', [propAccountId, req.user.id]);
    if (propById.length > 0) {
      resolvedPropAccountId = propById[0].id;
    } else {
      // Try external account number
      const [propByNumber] = await pool.query('SELECT id FROM prop_accounts WHERE account_number = ? AND user_id = ?', [String(propAccountId), req.user.id]);
      if (propByNumber.length > 0) {
        resolvedPropAccountId = propByNumber[0].id;
      } else {
        return res.status(400).json({ error: 'Invalid or inaccessible Prop Firm account. Verify the account number belongs to you.' });
      }
    }
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO trades (symbol, entry_price, exit_price, stop_loss, profit_loss, risk_reward, playbook_id, entry_time, session, direction, followed_plan, rating, mistakes, went_right, entry_window, model, positive_tags, negative_tags, account, be, user_id, prop_account_id, commission, swap, status, floating_pnl, close_time)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [symbol || 'UNKNOWN', entryPrice || 0, exitPrice || 0, stopLoss || 0, profitLoss || 0, riskReward || 0, playbookId || null, mysqlEntryTime, session || '', direction || '', followedPlan ? 1 : 0, rating || 5, mistakes || '', wentRight || '', entryWindow || '', model || '', Array.isArray(positiveTags) ? positiveTags.join(',') : (positiveTags || ''), Array.isArray(negativeTags) ? negativeTags.join(',') : (negativeTags || ''), account || '', be ? 1 : 0, req.user.id, resolvedPropAccountId, commission || 0, swap || 0, status || 'CLOSED', floatingPnl || 0, mysqlCloseTime]
    );
    const [rows] = await pool.query('SELECT * FROM trades WHERE id = ?', [result.insertId]);
    const savedTrade = mapDBToReact(rows[0]);

    // Trigger prop account recalculation if trade belongs to a prop account
    if (resolvedPropAccountId) {
      try {
        await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/prop-accounts/${resolvedPropAccountId}/recalculate`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${req.headers.authorization?.split(' ')[1]}` }
        });
      } catch (e) {
        console.warn('Prop account recalculation trigger failed:', e.message);
      }
    }

    res.json(savedTrade);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// BULK TRADES IMPORT
app.post('/api/trades/bulk', verifyToken, authorize('user'), async (req, res) => {
  const { trades } = req.body;
  if (!Array.isArray(trades) || trades.length === 0) {
    return res.status(400).json({ error: 'No trades provided' });
  }

  const values = trades.map(t => {
    let mysqlEntryTime;
    try { mysqlEntryTime = new Date(t.entryTime || t.date).toISOString().slice(0, 19).replace('T', ' '); }
    catch(e) { mysqlEntryTime = new Date().toISOString().slice(0, 19).replace('T', ' '); }

    return [
      t.symbol ? t.symbol.toUpperCase().substring(0, 95) : 'UNKNOWN', // Enforce strict safe limits
      parseFloat(t.entryPrice) || 0,
      parseFloat(t.exitPrice) || 0,
      parseFloat(t.stopLoss) || 0,
      parseFloat(t.profitLoss) || 0,
      parseFloat(t.riskReward) || 0,
      null,
      mysqlEntryTime,
      t.session || 'New York',
      t.direction ? t.direction.toUpperCase() : 'LONG',
      t.followedPlan !== false ? 1 : 0,
      parseInt(t.rating) || 5,
      t.mistakes || '',
      t.wentRight || '',
      t.entryWindow || '',
      t.model || 'CSV Import',
      '',
      '',
      t.account || 'Account1',
      0,
      req.user.id
    ];
  });

  try {
    const query = `
      INSERT INTO trades
      (symbol, entry_price, exit_price, stop_loss, profit_loss, risk_reward, playbook_id, entry_time, session, direction, followed_plan, rating, mistakes, went_right, entry_window, model, positive_tags, negative_tags, account, be, user_id)
      VALUES ?
    `;
    await pool.query(query, [values]);

    const [rows] = await pool.query('SELECT * FROM trades WHERE user_id = ? ORDER BY entry_time DESC', [req.user.id]);
    res.json({ message: `Successfully imported ${trades.length} trades`, trades: rows.map(mapDBToReact) });
  } catch (err) {
    res.status(500).json({ error: err.message }); // 🟢 Exposes exact SQL error
  }
});

app.delete('/api/trades/:id', verifyToken, authorize('user'), async (req, res) => {
  try {
    // Get the prop_account_id before deletion
    const [oldTrade] = await pool.query('SELECT prop_account_id FROM trades WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    const oldPropAccountId = oldTrade.length > 0 ? oldTrade[0].prop_account_id : null;

    await pool.query('DELETE FROM trades WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);

    // Trigger prop account recalculation
    if (oldPropAccountId) {
      try {
        await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/prop-accounts/${oldPropAccountId}/recalculate`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${req.headers.authorization?.split(' ')[1]}` }
        });
      } catch (e) {
        console.warn('Prop account recalculation trigger failed:', e.message);
      }
    }

    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/trades/:id', verifyToken, authorize('user'), async (req, res) => {
  const { symbol, entryPrice, exitPrice, stopLoss, profitLoss, riskReward, playbookId, entryTime, session, direction, followedPlan, rating, mistakes, wentRight, entryWindow, model, positiveTags, negativeTags, account, be, propAccountId, commission, swap, status, floatingPnl, closeTime } = req.body;
  let mysqlEntryTime;
  try { mysqlEntryTime = new Date(entryTime).toISOString().slice(0, 19).replace('T', ' '); } catch (e) { mysqlEntryTime = new Date().toISOString().slice(0, 19).replace('T', ' '); }
  let mysqlCloseTime = null;
  if (closeTime) {
    try { mysqlCloseTime = new Date(closeTime).toISOString().slice(0, 19).replace('T', ' '); }
    catch (e) { mysqlCloseTime = null; }
  }

  // Resolve Prop Firm account: accept either internal prop_accounts.id or external account_number
  let resolvedPropAccountId = null;
  if (propAccountId !== undefined) {
    // propAccountId was provided (may be null to clear)
    if (propAccountId) {
      // Try internal ID first
      const [propById] = await pool.query('SELECT id FROM prop_accounts WHERE id = ? AND user_id = ?', [propAccountId, req.user.id]);
      if (propById.length > 0) {
        resolvedPropAccountId = propById[0].id;
      } else {
        // Try external account number
        const [propByNumber] = await pool.query('SELECT id FROM prop_accounts WHERE account_number = ? AND user_id = ?', [String(propAccountId), req.user.id]);
        if (propByNumber.length > 0) {
          resolvedPropAccountId = propByNumber[0].id;
        } else {
          return res.status(400).json({ error: 'Invalid or inaccessible Prop Firm account. Verify the account number belongs to you.' });
        }
      }
    }
  }

  try {
    // Get the old prop_account_id before update
    const [oldTrade] = await pool.query('SELECT prop_account_id FROM trades WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (propAccountId === undefined) {
      // Not provided - preserve existing association
      resolvedPropAccountId = oldTrade.length > 0 ? oldTrade[0].prop_account_id : null;
    }
    const oldPropAccountId = oldTrade.length > 0 ? oldTrade[0].prop_account_id : null;

    await pool.query(
      `UPDATE trades SET symbol=?, entry_price=?, exit_price=?, stop_loss=?, profit_loss=?, risk_reward=?, playbook_id=?, entry_time=?, session=?, direction=?, followed_plan=?, rating=?, mistakes=?, went_right=?, entry_window=?, model=?, positive_tags=?, negative_tags=?, account=?, be=?, prop_account_id=?, commission=?, swap=?, status=?, floating_pnl=?, close_time=? WHERE id=? AND user_id=?`,
      [symbol, entryPrice || 0, exitPrice || 0, stopLoss || 0, profitLoss || 0, riskReward || 0, playbookId || null, mysqlEntryTime, session || '', direction || '', followedPlan ? 1 : 0, rating || 5, mistakes || '', wentRight || '', entryWindow || '', model || '', Array.isArray(positiveTags) ? positiveTags.join(',') : (positiveTags || ''), Array.isArray(negativeTags) ? negativeTags.join(',') : (negativeTags || ''), account || '', be ? 1 : 0, resolvedPropAccountId || null, commission || 0, swap || 0, status || 'CLOSED', floatingPnl || 0, mysqlCloseTime, req.params.id, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM trades WHERE id = ?', [req.params.id]);
    const savedTrade = mapDBToReact(rows[0]);

    // Trigger prop account recalculation for old and new prop accounts
    const accountsToRecalc = new Set();
    if (oldPropAccountId) accountsToRecalc.add(oldPropAccountId);
    if (resolvedPropAccountId) accountsToRecalc.add(resolvedPropAccountId);

    for (const accountId of accountsToRecalc) {
      try {
        await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/prop-accounts/${accountId}/recalculate`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${req.headers.authorization?.split(' ')[1]}` }
        });
      } catch (e) {
        console.warn('Prop account recalculation trigger failed:', e.message);
      }
    }

    res.json(savedTrade);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Admin: View all trades (without sensitive data filtering)
app.get('/api/admin/trades', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, symbol, entry_price, exit_price, profit_loss, entry_time, session, direction, followed_plan, rating, mistakes, went_right, entry_window, model, account, be FROM trades ORDER BY entry_time DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// CHARTS
app.get('/api/charts', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM chart_gallery WHERE user_id = ? ORDER BY date DESC', [req.user.id]);
    res.json(rows.map(mapChartDBToReact));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/charts', verifyToken, authorize('user'), async (req, res) => {
  const { symbol, setupName, date, imageUrl, pnl, mistakes, lessons } = req.body;
  let mysqlDate;
  try { mysqlDate = new Date(date).toISOString().slice(0, 19).replace('T', ' '); } catch (e) { mysqlDate = new Date().toISOString().slice(0, 19).replace('T', ' '); }
  try {
    const [result] = await pool.query(
      `INSERT INTO chart_gallery (user_id, symbol, setup_name, date, image_url, pnl, mistakes, lessons) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, symbol || 'UNKNOWN', setupName || '', mysqlDate, imageUrl, pnl || 0, mistakes || '', lessons || '']
    );
    const [newRow] = await pool.query('SELECT * FROM chart_gallery WHERE id = ?', [result.insertId]);
    res.json(mapChartDBToReact(newRow[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/charts/:id', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query('DELETE FROM chart_gallery WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PRE-MARKET PREP
app.get('/api/prep/:date', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM premarket_prep WHERE user_id = ? AND date = ?', [req.user.id, req.params.date]);
    if (rows.length === 0) return res.json(null);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/missed-trades', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM missed_trades WHERE user_id = ? ORDER BY entry_time DESC', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/missed-trades', verifyToken, authorize('user'), async (req, res) => {
  const { symbol, missedEntryPrice, missedExitPrice, predictedPnl, date, reason } = req.body;

  // Format Date for MySQL
  let mysqlDate;
  try {
    mysqlDate = new Date(date).toISOString().slice(0, 19).replace('T', ' ');
  } catch (e) {
    mysqlDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO missed_trades (user_id, symbol, missed_entry_price, missed_exit_price, predicted_pnl, entry_time, reason) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, symbol || 'UNKNOWN', missedEntryPrice || 0, missedExitPrice || 0, predictedPnl || 0, mysqlDate, reason || '']
    );
    const [newRow] = await pool.query('SELECT * FROM missed_trades WHERE id = ?', [result.insertId]);
    res.json(newRow[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/missed-trades/:id', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query('DELETE FROM missed_trades WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prep', verifyToken, authorize('user'), async (req, res) => {
  const { date, bias, readiness_score, checklist, key_levels, notes } = req.body;
  try {
    await pool.query(
      `INSERT INTO premarket_prep (user_id, date, bias, readiness_score, checklist, key_levels, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE bias=?, readiness_score=?, checklist=?, key_levels=?, notes=?`,
      [
        req.user.id, date, bias, readiness_score, JSON.stringify(checklist), key_levels, notes,
        bias, readiness_score, JSON.stringify(checklist), key_levels, notes
      ]
    );
    res.json({ success: true, message: 'Saved successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PROP FIRM ACCOUNT MAPPING
const mapPropAccountDBToReact = (row) => ({
  id: row.id,
  propFirmName: row.prop_firm_name,
  accountName: row.account_name,
  accountNumber: row.account_number || '',
  initialBalance: parseFloat(row.initial_balance) || 0,
  currency: row.currency,
  challengeType: row.challenge_type,
  challengePhase: row.challenge_phase,
  profitTargetPercent: parseFloat(row.profit_target_percent) || 0,
  dailyLossType: row.daily_loss_type,
  dailyLossValue: parseFloat(row.daily_loss_value) || 0,
  dailyLossBaseline: row.daily_loss_baseline,
  includeFloatingInDailyLoss: !!row.include_floating_in_daily_loss,
  maxDrawdownType: row.max_drawdown_type,
  maxDrawdownValue: parseFloat(row.max_drawdown_value) || 0,
  drawdownCalcType: row.drawdown_calc_type,
  trailingReference: row.trailing_reference,
  trailingLockAtInitial: !!row.trailing_lock_at_initial,
  trailingCanMoveDown: !!row.trailing_can_move_down,
  minTradingDays: row.min_trading_days || 0,
  maxTradingDays: row.max_trading_days,
  consistencyEnabled: !!row.consistency_enabled,
  maxConsistencyPercent: parseFloat(row.max_consistency_percent) || 0,
  maxPositionSize: row.max_position_size ? parseFloat(row.max_position_size) : null,
  profitSplitPercent: parseFloat(row.profit_split_percent) || 0,
  timezone: row.timezone,
  dailyResetTime: row.daily_reset_time,
  allowOpenProfitsForTarget: !!row.allow_open_profits_for_target,
  startDate: row.start_date,
  endDate: row.end_date,
  status: row.status,
  breachReason: row.breach_reason,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

// PROP FIRM ACCOUNTS API
app.get('/api/prop-accounts', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM prop_accounts WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows.map(mapPropAccountDBToReact));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prop-accounts', verifyToken, authorize('user'), async (req, res) => {
  const {
    propFirmName, accountName, accountNumber, initialBalance, currency, challengeType,
    challengePhase, profitTargetPercent, dailyLossType, dailyLossValue, dailyLossBaseline,
    includeFloatingInDailyLoss, maxDrawdownType, maxDrawdownValue, drawdownCalcType,
    trailingReference, trailingLockAtInitial, trailingCanMoveDown, minTradingDays,
    maxTradingDays, consistencyEnabled, maxConsistencyPercent, maxPositionSize,
    profitSplitPercent, timezone, dailyResetTime, allowOpenProfitsForTarget,
    startDate, endDate, status
  } = req.body;

  try {
    const [result] = await pool.query(
      `INSERT INTO prop_accounts (
        user_id, prop_firm_name, account_name, account_number, initial_balance, currency,
        challenge_type, challenge_phase, profit_target_percent, daily_loss_type, daily_loss_value,
        daily_loss_baseline, include_floating_in_daily_loss, max_drawdown_type, max_drawdown_value,
        drawdown_calc_type, trailing_reference, trailing_lock_at_initial, trailing_can_move_down,
        min_trading_days, max_trading_days, consistency_enabled, max_consistency_percent,
        max_position_size, profit_split_percent, timezone, daily_reset_time,
        allow_open_profits_for_target, start_date, end_date, status
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        req.user.id,
        propFirmName || 'Unknown Firm',
        accountName || 'Default Account',
        accountNumber || null,
        initialBalance || 100000,
        currency || 'USD',
        challengeType || '2-Phase',
        challengePhase || 'Phase 1',
        profitTargetPercent || 10,
        dailyLossType || 'percent',
        dailyLossValue || 5,
        dailyLossBaseline || 'start_of_day_equity',
        includeFloatingInDailyLoss ? 1 : 0,
        maxDrawdownType || 'percent',
        maxDrawdownValue || 10,
        drawdownCalcType || 'static',
        trailingReference || 'equity',
        trailingLockAtInitial ? 1 : 0,
        trailingCanMoveDown ? 1 : 0,
        minTradingDays || 5,
        maxTradingDays || null,
        consistencyEnabled ? 1 : 0,
        maxConsistencyPercent || 40,
        maxPositionSize || null,
        profitSplitPercent || 80,
        timezone || 'UTC',
        dailyResetTime || '17:00',
        allowOpenProfitsForTarget ? 1 : 0,
        startDate || null,
        endDate || null,
        status || 'Phase 1'
      ]
    );
    const [rows] = await pool.query('SELECT * FROM prop_accounts WHERE id = ?', [result.insertId]);
    res.json(mapPropAccountDBToReact(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/prop-accounts/:id', verifyToken, authorize('user'), async (req, res) => {
  const {
    propFirmName, accountName, accountNumber, initialBalance, currency, challengeType,
    challengePhase, profitTargetPercent, dailyLossType, dailyLossValue, dailyLossBaseline,
    includeFloatingInDailyLoss, maxDrawdownType, maxDrawdownValue, drawdownCalcType,
    trailingReference, trailingLockAtInitial, trailingCanMoveDown, minTradingDays,
    maxTradingDays, consistencyEnabled, maxConsistencyPercent, maxPositionSize,
    profitSplitPercent, timezone, dailyResetTime, allowOpenProfitsForTarget,
    startDate, endDate, status
  } = req.body;

  try {
    await pool.query(
      `UPDATE prop_accounts SET
        prop_firm_name=?, account_name=?, account_number=?, initial_balance=?, currency=?,
        challenge_type=?, challenge_phase=?, profit_target_percent=?, daily_loss_type=?, daily_loss_value=?,
        daily_loss_baseline=?, include_floating_in_daily_loss=?, max_drawdown_type=?, max_drawdown_value=?,
        drawdown_calc_type=?, trailing_reference=?, trailing_lock_at_initial=?, trailing_can_move_down=?,
        min_trading_days=?, max_trading_days=?, consistency_enabled=?, max_consistency_percent=?,
        max_position_size=?, profit_split_percent=?, timezone=?, daily_reset_time=?,
        allow_open_profits_for_target=?, start_date=?, end_date=?, status=?
      WHERE id=? AND user_id=?`,
      [
        propFirmName, accountName, accountNumber, initialBalance, currency,
        challengeType, challengePhase, profitTargetPercent, dailyLossType, dailyLossValue,
        dailyLossBaseline, includeFloatingInDailyLoss ? 1 : 0, maxDrawdownType, maxDrawdownValue,
        drawdownCalcType, trailingReference, trailingLockAtInitial ? 1 : 0, trailingCanMoveDown ? 1 : 0,
        minTradingDays, maxTradingDays, consistencyEnabled ? 1 : 0, maxConsistencyPercent,
        maxPositionSize, profitSplitPercent, timezone, dailyResetTime,
        allowOpenProfitsForTarget ? 1 : 0, startDate, endDate, status,
        req.params.id, req.user.id
      ]
    );
    const [rows] = await pool.query('SELECT * FROM prop_accounts WHERE id = ?', [req.params.id]);
    res.json(mapPropAccountDBToReact(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/prop-accounts/:id', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query('DELETE FROM prop_accounts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prop-accounts/:id/reset', verifyToken, authorize('user'), async (req, res) => {
  try {
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    try {
      // Reset account to initial state
      await connection.query(
        `UPDATE prop_accounts SET
          challenge_phase='Phase 1',
          status='Phase 1',
          breach_reason=NULL,
          start_date=CURDATE(),
          end_date=NULL
        WHERE id=? AND user_id=?`,
        [req.params.id, req.user.id]
      );
      // Clear transactions
      await connection.query('DELETE FROM prop_account_transactions WHERE account_id=?', [req.params.id]);
      // Clear payouts
      await connection.query('DELETE FROM prop_payouts WHERE account_id=?', [req.params.id]);
      // Clear daily snapshots
      await connection.query('DELETE FROM prop_daily_snapshots WHERE account_id=?', [req.params.id]);
      await connection.commit();
      connection.release();
      res.json({ success: true, message: 'Account reset successfully' });
    } catch (e) {
      await connection.rollback();
      connection.release();
      throw e;
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prop-accounts/:id/archive', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query(
      `UPDATE prop_accounts SET status='Archived' WHERE id=? AND user_id=?`,
      [req.params.id, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM prop_accounts WHERE id = ?', [req.params.id]);
    res.json(mapPropAccountDBToReact(rows[0]));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PROP ACCOUNT TRANSACTIONS (Deposits/Withdrawals)
app.get('/api/prop-accounts/:id/transactions', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM prop_account_transactions WHERE account_id = ? AND user_id = ? ORDER BY transaction_date DESC', [req.params.id, req.user.id]);
    res.json(rows.map(r => ({
      id: r.id,
      type: r.type,
      amount: parseFloat(r.amount),
      description: r.description,
      transactionDate: r.transaction_date,
      createdAt: r.created_at
    })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prop-accounts/:id/transactions', verifyToken, authorize('user'), async (req, res) => {
  const { type, amount, description, transactionDate } = req.body;
  if (!type || !amount) return res.status(400).json({ error: 'Type and amount required' });
  if (!['deposit', 'withdrawal'].includes(type)) return res.status(400).json({ error: 'Invalid type' });

  let mysqlDate;
  try { mysqlDate = new Date(transactionDate || Date.now()).toISOString().slice(0, 19).replace('T', ' '); }
  catch (e) { mysqlDate = new Date().toISOString().slice(0, 19).replace('T', ' '); }

  try {
    const [result] = await pool.query(
      `INSERT INTO prop_account_transactions (account_id, user_id, type, amount, description, transaction_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.params.id, req.user.id, type, amount, description || '', mysqlDate]
    );
    const [rows] = await pool.query('SELECT * FROM prop_account_transactions WHERE id = ?', [result.insertId]);

    // Trigger recalculation
    try {
      await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/prop-accounts/${req.params.id}/recalculate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${req.headers.authorization?.split(' ')[1]}` }
      });
    } catch (e) {
      console.warn('Prop account recalculation trigger failed:', e.message);
    }

    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/prop-accounts/:id/transactions/:tid', verifyToken, authorize('user'), async (req, res) => {
  try {
    await pool.query('DELETE FROM prop_account_transactions WHERE id = ? AND account_id = ? AND user_id = ?', [req.params.tid, req.params.id, req.user.id]);

    // Trigger recalculation
    try {
      await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/prop-accounts/${req.params.id}/recalculate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${req.headers.authorization?.split(' ')[1]}` }
      });
    } catch (e) {
      console.warn('Prop account recalculation trigger failed:', e.message);
    }

    res.json({ message: 'Deleted', id: req.params.tid });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PROP PAYOUTS
app.get('/api/prop-accounts/:id/payouts', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM prop_payouts WHERE account_id = ? AND user_id = ? ORDER BY payout_date DESC', [req.params.id, req.user.id]);
    res.json(rows.map(r => ({
      id: r.id,
      totalProfit: parseFloat(r.total_profit),
      traderShare: parseFloat(r.trader_share),
      firmShare: parseFloat(r.firm_share),
      payoutDate: r.payout_date,
      status: r.status,
      notes: r.notes,
      createdAt: r.created_at
    })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/prop-accounts/:id/payouts', verifyToken, authorize('user'), async (req, res) => {
  const { totalProfit, payoutDate, status, notes } = req.body;
  if (!totalProfit) return res.status(400).json({ error: 'Total profit required' });

  // Get account to determine profit split
  const [accounts] = await pool.query('SELECT profit_split_percent FROM prop_accounts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (accounts.length === 0) return res.status(404).json({ error: 'Account not found' });
  const split = parseFloat(accounts[0].profit_split_percent) / 100;
  const traderShare = totalProfit * split;
  const firmShare = totalProfit * (1 - split);

  let mysqlDate;
  try { mysqlDate = new Date(payoutDate || Date.now()).toISOString().slice(0, 19).replace('T', ' '); }
  catch (e) { mysqlDate = new Date().toISOString().slice(0, 19).replace('T', ' '); }

  try {
    const [result] = await pool.query(
      `INSERT INTO prop_payouts (account_id, user_id, total_profit, trader_share, firm_share, payout_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.params.id, req.user.id, totalProfit, traderShare, firmShare, mysqlDate, status || 'Completed', notes || '']
    );
    const [rows] = await pool.query('SELECT * FROM prop_payouts WHERE id = ?', [result.insertId]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PROP FIRM CALCULATION SERVICE & API ENDPOINTS

// Helper: Get account timezone-aware date boundaries
function getAccountTimezoneBounds(account, date = new Date()) {
  const tz = account.timezone || 'UTC';
  const resetTime = account.daily_reset_time || '17:00';
  const [resetHour, resetMinute] = resetTime.split(':').map(Number);

  // Create date in account timezone
  const dateInTz = new Date(date.toLocaleString('en-US', { timeZone: tz }));
  const dayStart = new Date(dateInTz);
  dayStart.setHours(resetHour, resetMinute, 0, 0);

  // If current time is before reset, the trading day started yesterday
  if (dateInTz < dayStart) {
    dayStart.setDate(dayStart.getDate() - 1);
  }

  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  dayEnd.setMilliseconds(-1);

  // Convert back to UTC for DB queries
  const utcDayStart = new Date(dayStart.toLocaleString('en-US', { timeZone: 'UTC' }));
  const utcDayEnd = new Date(dayEnd.toLocaleString('en-US', { timeZone: 'UTC' }));

  return { dayStart: utcDayStart, dayEnd: utcDayEnd, dateInTz };
}

// Helper: Calculate daily snapshot for an account
async function calculateDailySnapshot(connection, accountId, userId, date) {
  const [accounts] = await connection.query('SELECT * FROM prop_accounts WHERE id = ? AND user_id = ?', [accountId, userId]);
  if (accounts.length === 0) return null;
  const account = accounts[0];

  const { dayStart, dayEnd } = getAccountTimezoneBounds(account, date);

  // Get all trades for this account within the day
  const [trades] = await connection.query(
    `SELECT * FROM trades WHERE prop_account_id = ? AND user_id = ? AND entry_time >= ? AND entry_time <= ?`,
    [accountId, userId, dayStart, dayEnd]
  );

  // Get transactions for this account within the day
  const [transactions] = await connection.query(
    `SELECT * FROM prop_account_transactions WHERE account_id = ? AND user_id = ? AND transaction_date >= ? AND transaction_date <= ?`,
    [accountId, userId, dayStart, dayEnd]
  );

  // Calculate start of day balance (initial balance + all prior realized P&L + deposits/withdrawals)
  const [priorTrades] = await connection.query(
    `SELECT COALESCE(SUM(profit_loss), 0) as total_pnl FROM trades WHERE prop_account_id = ? AND user_id = ? AND entry_time < ? AND status = 'CLOSED'`,
    [accountId, userId, dayStart]
  );

  const [priorTransactions] = await connection.query(
    `SELECT COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END), 0) as net_transactions
     FROM prop_account_transactions WHERE account_id = ? AND user_id = ? AND transaction_date < ?`,
    [accountId, userId, dayStart]
  );

  const initialBalance = parseFloat(account.initial_balance);
  const priorPnl = parseFloat(priorTrades[0].total_pnl) || 0;
  const priorNetTransactions = parseFloat(priorTransactions[0].net_transactions) || 0;
  const startBalance = initialBalance + priorPnl + priorNetTransactions;

  // Today's realized P&L
  const todayRealizedPnl = trades
    .filter(t => t.status === 'CLOSED')
    .reduce((sum, t) => sum + parseFloat(t.profit_loss || 0), 0);

  // Today's commissions and swaps
  const todayCommissions = trades.reduce((sum, t) => sum + parseFloat(t.commission || 0), 0);
  const todaySwaps = trades.reduce((sum, t) => sum + parseFloat(t.swap || 0), 0);

  // Today's floating P&L (open positions)
  const todayFloatingPnl = trades
    .filter(t => t.status === 'OPEN')
    .reduce((sum, t) => sum + parseFloat(t.floating_pnl || 0), 0);

  // Today's transactions
  const todayDeposits = transactions
    .filter(t => t.type === 'deposit')
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  const todayWithdrawals = transactions
    .filter(t => t.type === 'withdrawal')
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const todayNetTransactions = todayDeposits - todayWithdrawals;

  // End of day balance
  const endBalance = startBalance + todayRealizedPnl - todayCommissions - todaySwaps + todayNetTransactions;

  // Peak tracking (get from previous snapshot or calculate)
  const [prevSnapshot] = await connection.query(
    `SELECT * FROM prop_daily_snapshots WHERE account_id = ? AND snapshot_date < ? ORDER BY snapshot_date DESC LIMIT 1`,
    [accountId, getAccountTimezoneBounds(account, date).dateInTz.toISOString().split('T')[0]]
  );

  let peakBalance = startBalance;
  let peakEquity = startBalance;
  let highWatermark = startBalance;

  if (prevSnapshot.length > 0) {
    peakBalance = Math.max(parseFloat(prevSnapshot[0].peak_balance), startBalance, endBalance);
    peakEquity = Math.max(parseFloat(prevSnapshot[0].peak_equity), startBalance + todayFloatingPnl, endBalance + todayFloatingPnl);
    highWatermark = parseFloat(prevSnapshot[0].high_watermark);
  } else {
    peakBalance = Math.max(startBalance, endBalance);
    peakEquity = Math.max(startBalance + todayFloatingPnl, endBalance + todayFloatingPnl);
    highWatermark = startBalance;
  }

  // Update high watermark based on drawdown calc type
  if (account.drawdown_calc_type === 'eod_trailing' || account.drawdown_calc_type === 'intraday_trailing') {
    const reference = account.trailing_reference === 'equity' ? (endBalance + todayFloatingPnl) : endBalance;
    if (reference > highWatermark) {
      highWatermark = reference;
    } else if (!account.trailing_can_move_down && reference < highWatermark) {
      // Don't move down
    } else if (account.trailing_can_move_down) {
      highWatermark = reference;
    }

    // Lock at initial balance if enabled
    if (account.trailing_lock_at_initial && highWatermark < initialBalance) {
      highWatermark = initialBalance;
    }
  }

  const snapshotDate = getAccountTimezoneBounds(account, date).dateInTz.toISOString().split('T')[0];

  // Upsert snapshot
  await connection.query(
    `INSERT INTO prop_daily_snapshots (account_id, snapshot_date, start_balance, start_equity, peak_balance, peak_equity, high_watermark)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       start_balance=?, start_equity=?, peak_balance=?, peak_equity=?, high_watermark=?`,
    [
      accountId, snapshotDate, startBalance, startBalance, peakBalance, peakEquity, highWatermark,
      startBalance, startBalance, peakBalance, peakEquity, highWatermark
    ]
  );

  return {
    date: snapshotDate,
    startBalance,
    startEquity: startBalance,
    endBalance,
    endEquity: endBalance + todayFloatingPnl,
    todayRealizedPnl,
    todayFloatingPnl,
    todayCommissions,
    todaySwaps,
    todayNetTransactions,
    peakBalance,
    peakEquity,
    highWatermark,
    dailyNetPnl: todayRealizedPnl - todayCommissions - todaySwaps + todayFloatingPnl
  };
}

// Get comprehensive metrics for a prop account
app.get('/api/prop-accounts/:id/metrics', verifyToken, authorize('user'), async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [accounts] = await connection.query('SELECT * FROM prop_accounts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (accounts.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Account not found' });
    }
    const account = accounts[0];

    const now = new Date();
    const snapshot = await calculateDailySnapshot(connection, req.params.id, req.user.id, now);

    // Get all closed trades for this account
    const [allTrades] = await connection.query(
      `SELECT * FROM trades WHERE prop_account_id = ? AND user_id = ? AND status = 'CLOSED' ORDER BY entry_time`,
      [req.params.id, req.user.id]
    );

    // Get all transactions
    const [allTransactions] = await connection.query(
      `SELECT * FROM prop_account_transactions WHERE account_id = ? AND user_id = ? ORDER BY transaction_date`,
      [req.params.id, req.user.id]
    );

    // Get all snapshots for peak tracking
    const [snapshots] = await connection.query(
      `SELECT * FROM prop_daily_snapshots WHERE account_id = ? ORDER BY snapshot_date`,
      [req.params.id]
    );

    connection.release();

    const initialBalance = parseFloat(account.initial_balance);
    const profitTargetPercent = parseFloat(account.profit_target_percent);
    const targetAmount = initialBalance * profitTargetPercent / 100;

    // Total realized P&L
    const totalRealizedPnl = allTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0), 0);
    const totalCommissions = allTrades.reduce((sum, t) => sum + parseFloat(t.commission || 0), 0);
    const totalSwaps = allTrades.reduce((sum, t) => sum + parseFloat(t.swap || 0), 0);

    // Net transactions
    const netTransactions = allTransactions.reduce((sum, t) =>
      sum + (t.type === 'deposit' ? parseFloat(t.amount) : -parseFloat(t.amount)), 0);

    // Current balance
    const currentBalance = initialBalance + totalRealizedPnl - totalCommissions - totalSwaps + netTransactions;

    // Current equity (including open positions)
    const openTrades = await pool.query(
      `SELECT * FROM trades WHERE prop_account_id = ? AND user_id = ? AND status = 'OPEN'`,
      [req.params.id, req.user.id]
    );
    const totalFloatingPnl = openTrades[0].reduce((sum, t) => sum + parseFloat(t.floating_pnl || 0), 0);
    const currentEquity = currentBalance + totalFloatingPnl;

    // 1. PROFIT TARGET CALCULATOR
    const achievedProfit = currentBalance - initialBalance;
    const targetProgress = targetAmount > 0 ? (achievedProfit / targetAmount) * 100 : 0;
    const remainingTarget = Math.max(0, targetAmount - achievedProfit);
    const targetCompleted = achievedProfit >= targetAmount;

    // 2. DAILY LOSS CALCULATOR
    let dailyLossLimit;
    if (account.daily_loss_type === 'fixed') {
      dailyLossLimit = parseFloat(account.daily_loss_value);
    } else {
      // percentage based on baseline
      let baseline;
      switch (account.daily_loss_baseline) {
        case 'initial_balance':
          baseline = initialBalance;
          break;
        case 'start_of_day_balance':
          baseline = snapshot?.startBalance || initialBalance;
          break;
        case 'start_of_day_equity':
          baseline = snapshot?.startEquity || initialBalance;
          break;
        case 'fixed_threshold':
          baseline = parseFloat(account.daily_loss_value);
          break;
        default:
          baseline = snapshot?.startEquity || initialBalance;
      }
      dailyLossLimit = baseline * parseFloat(account.daily_loss_value) / 100;
    }

    const todayRealizedPnl = snapshot?.todayRealizedPnl || 0;
    const todayFloatingPnlValue = account.include_floating_in_daily_loss ? (snapshot?.todayFloatingPnl || 0) : 0;
    const todayCommissionsValue = snapshot?.todayCommissions || 0;
    const todaySwapsValue = snapshot?.todaySwaps || 0;
    const dailyNetPnl = todayRealizedPnl + todayFloatingPnlValue - todayCommissionsValue - todaySwapsValue;
    const dailyLossUsed = Math.abs(Math.min(0, dailyNetPnl));
    const dailyLossRemaining = Math.max(0, dailyLossLimit - dailyLossUsed);
    const dailyLossUtilization = dailyLossLimit > 0 ? (dailyLossUsed / dailyLossLimit) * 100 : 0;
    const dailyBreached = dailyLossUsed >= dailyLossLimit;

    // 3. MAXIMUM OVERALL DRAWDOWN
    let maxDrawdownLimit;
    if (account.max_drawdown_type === 'fixed') {
      maxDrawdownLimit = parseFloat(account.max_drawdown_value);
    } else {
      maxDrawdownLimit = initialBalance * parseFloat(account.max_drawdown_value) / 100;
    }

    let currentDrawdown = 0;
    let maxLossThreshold = 0;
    let remainingDrawdownAllowance = 0;

    if (account.drawdown_calc_type === 'static') {
      // Static: Initial Balance - Max Loss Amount
      maxLossThreshold = initialBalance - maxDrawdownLimit;
      currentDrawdown = Math.max(0, initialBalance - currentEquity);
    } else if (account.drawdown_calc_type === 'eod_trailing') {
      // EOD Trailing: Highest eligible EOD balance - Max Loss Amount
      const highWatermark = snapshots.length > 0 ?
        Math.max(...snapshots.map(s => parseFloat(s.high_watermark))) : initialBalance;
      maxLossThreshold = highWatermark - maxDrawdownLimit;
      currentDrawdown = Math.max(0, highWatermark - currentEquity);
    } else if (account.drawdown_calc_type === 'intraday_trailing') {
      // Intraday Trailing: Highest eligible intraday equity - Max Loss Amount
      const highWatermark = snapshots.length > 0 ?
        Math.max(...snapshots.map(s => parseFloat(s.high_watermark))) : initialBalance;
      maxLossThreshold = highWatermark - maxDrawdownLimit;
      currentDrawdown = Math.max(0, highWatermark - currentEquity);
    }

    remainingDrawdownAllowance = currentEquity - maxLossThreshold;
    const maxDrawdownBreached = currentEquity <= maxLossThreshold;

    // 4. CONSISTENCY CALCULATOR
    let consistencyMetrics = null;
    if (account.consistency_enabled) {
      const dailyPnls = {};
      allTrades.forEach(t => {
        const date = new Date(t.entry_time).toISOString().split('T')[0];
        if (!dailyPnls[date]) dailyPnls[date] = 0;
        dailyPnls[date] += parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0);
      });

      const profitableDays = Object.values(dailyPnls).filter(p => p > 0);
      const totalNetProfit = Object.values(dailyPnls).reduce((sum, p) => sum + p, 0);
      const bestDay = profitableDays.length > 0 ? Math.max(...profitableDays) : 0;
      const bestDayPercent = totalNetProfit > 0 ? (bestDay / totalNetProfit) * 100 : 0;
      const maxAllowedPercent = parseFloat(account.max_consistency_percent);
      const remainingProfitForConsistency = bestDay > 0 && bestDayPercent > maxAllowedPercent ?
        (bestDay * 100 / maxAllowedPercent) - totalNetProfit : 0;

      consistencyMetrics = {
        bestProfitableDay: bestDay,
        totalNetProfit,
        bestDayPercent,
        maxAllowedPercent,
        remainingProfitNeeded: Math.max(0, remainingProfitForConsistency),
        consistencyPassed: bestDayPercent <= maxAllowedPercent
      };
    }

    // 5. TRADING DAYS TRACKER
    const tradingDates = new Set();
    allTrades.forEach(t => {
      tradingDates.add(new Date(t.entry_time).toISOString().split('T')[0]);
    });
    const actualTradingDays = tradingDates.size;
    const profitableTradingDays = Array.from(tradingDates).filter(date => {
      const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
      const dayPnl = dayTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0);
      return dayPnl > 0;
    }).length;
    const losingTradingDays = Array.from(tradingDates).filter(date => {
      const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
      const dayPnl = dayTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0);
      return dayPnl < 0;
    }).length;
    const breakevenTradingDays = actualTradingDays - profitableTradingDays - losingTradingDays;

    let bestTradingDay = 0;
    let worstTradingDay = 0;
    tradingDates.forEach(date => {
      const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
      const dayPnl = dayTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0);
      if (dayPnl > bestTradingDay) bestTradingDay = dayPnl;
      if (dayPnl < worstTradingDay) worstTradingDay = dayPnl;
    });

    const avgDailyProfit = profitableTradingDays > 0 ?
      Array.from(tradingDates)
        .filter(date => {
          const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
          return dayTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0) > 0;
        })
        .reduce((sum, date) => {
          const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
          return sum + dayTrades.reduce((s, t) => s + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0);
        }, 0) / profitableTradingDays : 0;

    const avgDailyLoss = losingTradingDays > 0 ?
      Array.from(tradingDates)
        .filter(date => {
          const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
          return dayTrades.reduce((sum, t) => sum + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0) < 0;
        })
        .reduce((sum, date) => {
          const dayTrades = allTrades.filter(t => new Date(t.entry_time).toISOString().split('T')[0] === date);
          return sum + Math.abs(dayTrades.reduce((s, t) => s + parseFloat(t.profit_loss || 0) - parseFloat(t.commission || 0) - parseFloat(t.swap || 0), 0));
        }, 0) / losingTradingDays : 0;

    // 6. FUNDED ACCOUNT & PAYOUT TRACKER
    const [payouts] = await pool.query('SELECT * FROM prop_payouts WHERE account_id = ? AND user_id = ?', [req.params.id, req.user.id]);
    const totalPayouts = payouts.reduce((sum, p) => sum + parseFloat(p.total_profit || 0), 0);
    const totalTraderShare = payouts.reduce((sum, p) => sum + parseFloat(p.trader_share || 0), 0);
    const totalFirmShare = payouts.reduce((sum, p) => sum + parseFloat(p.firm_share || 0), 0);

    // Eligible profit (total profit minus already paid out)
    const totalFundedProfit = achievedProfit;
    const eligibleProfit = Math.max(0, totalFundedProfit - totalPayouts);
    const profitSplitPercent = parseFloat(account.profit_split_percent);
    const potentialTraderPayout = eligibleProfit * profitSplitPercent / 100;
    const potentialFirmShare = eligibleProfit * (1 - profitSplitPercent / 100);

    // Check challenge status
    let challengeStatus = account.status;
    if (targetCompleted && actualTradingDays >= account.min_trading_days) {
      if (account.challenge_phase === 'Phase 1') {
        challengeStatus = 'Phase 2 / Verification';
      } else if (account.challenge_phase === 'Phase 2 / Verification') {
        challengeStatus = 'Funded Account';
      }
    }
    if (dailyBreached) challengeStatus = 'Breached';
    if (maxDrawdownBreached) challengeStatus = 'Breached';

    res.json({
      account: {
        id: account.id,
        propFirmName: account.prop_firm_name,
        accountName: account.account_name,
        initialBalance,
        currency: account.currency,
        challengePhase: account.challenge_phase,
        status: challengeStatus,
        profitTargetPercent,
        profitSplitPercent
      },
      profitTarget: {
        targetAmount: parseFloat(targetAmount.toFixed(2)),
        achievedProfit: parseFloat(achievedProfit.toFixed(2)),
        targetProgress: parseFloat(targetProgress.toFixed(2)),
        remainingTarget: parseFloat(remainingTarget.toFixed(2)),
        targetCompleted,
        allowOpenProfitsForTarget: !!account.allow_open_profits_for_target
      },
      dailyLoss: {
        limit: parseFloat(dailyLossLimit.toFixed(2)),
        realizedPnl: parseFloat(todayRealizedPnl.toFixed(2)),
        floatingPnl: parseFloat(todayFloatingPnlValue.toFixed(2)),
        commissions: parseFloat(todayCommissionsValue.toFixed(2)),
        swaps: parseFloat(todaySwapsValue.toFixed(2)),
        netPnl: parseFloat(dailyNetPnl.toFixed(2)),
        used: parseFloat(dailyLossUsed.toFixed(2)),
        remaining: parseFloat(dailyLossRemaining.toFixed(2)),
        utilizationPercent: parseFloat(dailyLossUtilization.toFixed(2)),
        breached: dailyBreached,
        baseline: account.daily_loss_baseline
      },
      maxDrawdown: {
        type: account.drawdown_calc_type,
        limit: parseFloat(maxDrawdownLimit.toFixed(2)),
        currentDrawdown: parseFloat(currentDrawdown.toFixed(2)),
        maxLossThreshold: parseFloat(maxLossThreshold.toFixed(2)),
        remainingAllowance: parseFloat(remainingDrawdownAllowance.toFixed(2)),
        breached: maxDrawdownBreached,
        highWatermark: snapshots.length > 0 ? parseFloat(Math.max(...snapshots.map(s => parseFloat(s.high_watermark))).toFixed(2)) : initialBalance,
        trailingReference: account.trailing_reference
      },
      consistency: consistencyMetrics,
      tradingDays: {
        actual: actualTradingDays,
        minimumRequired: account.min_trading_days,
        remaining: Math.max(0, account.min_trading_days - actualTradingDays),
        maximum: account.max_trading_days,
        profitable: profitableTradingDays,
        losing: losingTradingDays,
        breakeven: breakevenTradingDays,
        bestDay: parseFloat(bestTradingDay.toFixed(2)),
        worstDay: parseFloat(worstTradingDay.toFixed(2)),
        avgDailyProfit: parseFloat(avgDailyProfit.toFixed(2)),
        avgDailyLoss: parseFloat(avgDailyLoss.toFixed(2))
      },
      fundedAccount: {
        totalFundedProfit: parseFloat(totalFundedProfit.toFixed(2)),
        eligibleProfit: parseFloat(eligibleProfit.toFixed(2)),
        profitSplitPercent,
        potentialTraderPayout: parseFloat(potentialTraderPayout.toFixed(2)),
        potentialFirmShare: parseFloat(potentialFirmShare.toFixed(2)),
        totalPayouts: parseFloat(totalPayouts.toFixed(2)),
        totalTraderShare: parseFloat(totalTraderShare.toFixed(2)),
        totalFirmShare: parseFloat(totalFirmShare.toFixed(2)),
        payoutHistory: payouts.map(p => ({
          id: p.id,
          totalProfit: parseFloat(p.total_profit),
          traderShare: parseFloat(p.trader_share),
          firmShare: parseFloat(p.firm_share),
          payoutDate: p.payout_date,
          status: p.status,
          notes: p.notes
        }))
      },
      currentBalance: parseFloat(currentBalance.toFixed(2)),
      currentEquity: parseFloat(currentEquity.toFixed(2)),
      totalRealizedPnl: parseFloat(totalRealizedPnl.toFixed(2)),
      totalFloatingPnl: parseFloat(totalFloatingPnl.toFixed(2))
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get daily snapshots for charting
app.get('/api/prop-accounts/:id/snapshots', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [snapshots] = await pool.query(
      `SELECT * FROM prop_daily_snapshots WHERE account_id = ? AND user_id = ? ORDER BY snapshot_date`,
      [req.params.id, req.user.id]
    );
    res.json(snapshots.map(s => ({
      date: s.snapshot_date,
      startBalance: parseFloat(s.start_balance),
      startEquity: parseFloat(s.start_equity),
      endBalance: parseFloat(s.start_balance) + parseFloat(s.start_balance), // placeholder
      peakBalance: parseFloat(s.peak_balance),
      peakEquity: parseFloat(s.peak_equity),
      highWatermark: parseFloat(s.high_watermark)
    })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Recalculate all metrics for an account (triggered after trade changes)
app.post('/api/prop-accounts/:id/recalculate', verifyToken, authorize('user'), async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [accounts] = await connection.query('SELECT * FROM prop_accounts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (accounts.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Account not found' });
    }
    const account = accounts[0];

    // Get all trades to determine date range
    const [trades] = await connection.query(
      `SELECT entry_time FROM trades WHERE prop_account_id = ? AND user_id = ? ORDER BY entry_time`,
      [req.params.id, req.user.id]
    );

    if (trades.length > 0) {
      const firstDate = new Date(trades[0].entry_time);
      const lastDate = new Date(trades[trades.length - 1].entry_time);
      const currentDate = new Date(firstDate);

      // Recalculate snapshots for each trading day
      while (currentDate <= lastDate) {
        await calculateDailySnapshot(connection, req.params.id, req.user.id, currentDate);
        currentDate.setDate(currentDate.getDate() + 1);
      }

      // Also recalculate for today
      await calculateDailySnapshot(connection, req.params.id, req.user.id, new Date());
    }

    connection.release();
    res.json({ success: true, message: 'Recalculation complete' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// USER SETTINGS
app.get('/api/settings', verifyToken, authorize('user'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM user_settings WHERE user_id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.json({
        starting_balance: 10000,
        max_daily_loss: 500,
        risk_per_trade_percent: 1,
        default_session: 'New York',
        default_currency: 'USD'
      });
    }
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/settings', verifyToken, authorize('user'), async (req, res) => {
  const { starting_balance, max_daily_loss, risk_per_trade_percent, default_session, default_currency } = req.body;
  try {
    await pool.query(
      `INSERT INTO user_settings (user_id, starting_balance, max_daily_loss, risk_per_trade_percent, default_session, default_currency)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE starting_balance=?, max_daily_loss=?, risk_per_trade_percent=?, default_session=?, default_currency=?`,
      [
        req.user.id, starting_balance || 10000, max_daily_loss || 500, risk_per_trade_percent || 1, default_session || 'New York', default_currency || 'USD',
        starting_balance || 10000, max_daily_loss || 500, risk_per_trade_percent || 1, default_session || 'New York', default_currency || 'USD'
      ]
    );
    res.json({ success: true, message: 'Settings saved' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend Server running on port ${PORT}`);
});
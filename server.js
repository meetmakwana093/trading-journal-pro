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
  win: (parseFloat(row.profit_loss) || 0) > 0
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
  const { symbol, entryPrice, exitPrice, stopLoss, profitLoss, riskReward, playbookId, entryTime, session, direction, followedPlan, rating, mistakes, wentRight, entryWindow, model, positiveTags, negativeTags, account, be } = req.body;
  let mysqlEntryTime;
  try { mysqlEntryTime = new Date(entryTime).toISOString().slice(0, 19).replace('T', ' '); } 
  catch (e) { mysqlEntryTime = new Date().toISOString().slice(0, 19).replace('T', ' '); }

  try {
    const [result] = await pool.query(
      `INSERT INTO trades (symbol, entry_price, exit_price, stop_loss, profit_loss, risk_reward, playbook_id, entry_time, session, direction, followed_plan, rating, mistakes, went_right, entry_window, model, positive_tags, negative_tags, account, be, user_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [symbol || 'UNKNOWN', entryPrice || 0, exitPrice || 0, stopLoss || 0, profitLoss || 0, riskReward || 0, playbookId || null, mysqlEntryTime, session || '', direction || '', followedPlan ? 1 : 0, rating || 5, mistakes || '', wentRight || '', entryWindow || '', model || '', Array.isArray(positiveTags) ? positiveTags.join(',') : (positiveTags || ''), Array.isArray(negativeTags) ? negativeTags.join(',') : (negativeTags || ''), account || '', be ? 1 : 0, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM trades WHERE id = ?', [result.insertId]);
    res.json(mapDBToReact(rows[0]));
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
    await pool.query('DELETE FROM trades WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/trades/:id', verifyToken, authorize('user'), async (req, res) => {
  const { symbol, entryPrice, exitPrice, stopLoss, profitLoss, riskReward, playbookId, entryTime, session, direction, followedPlan, rating, mistakes, wentRight, entryWindow, model, positiveTags, negativeTags, account, be } = req.body;
  let mysqlEntryTime;
  try { mysqlEntryTime = new Date(entryTime).toISOString().slice(0, 19).replace('T', ' '); } catch (e) { mysqlEntryTime = new Date().toISOString().slice(0, 19).replace('T', ' '); }
  try {
    await pool.query(
      `UPDATE trades SET symbol=?, entry_price=?, exit_price=?, stop_loss=?, profit_loss=?, risk_reward=?, playbook_id=?, entry_time=?, session=?, direction=?, followed_plan=?, rating=?, mistakes=?, went_right=?, entry_window=?, model=?, positive_tags=?, negative_tags=?, account=?, be=? WHERE id=? AND user_id=?`,
      [symbol, entryPrice || 0, exitPrice || 0, stopLoss || 0, profitLoss || 0, riskReward || 0, playbookId || null, mysqlEntryTime, session || '', direction || '', followedPlan ? 1 : 0, rating || 5, mistakes || '', wentRight || '', entryWindow || '', model || '', Array.isArray(positiveTags) ? positiveTags.join(',') : (positiveTags || ''), Array.isArray(negativeTags) ? negativeTags.join(',') : (negativeTags || ''), account || '', be ? 1 : 0, req.params.id, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM trades WHERE id = ?', [req.params.id]);
    res.json(mapDBToReact(rows[0]));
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
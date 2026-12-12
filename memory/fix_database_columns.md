---
name: fix_database_columns
description: Fixed missing database columns for trades table
metadata:
  type: project
---

## Problem
The trades table in MySQL was missing critical columns, causing trade data to not display properly in the journal. The `updateTradesTable()` function in `server.js` was designed to add these columns on startup but was missing `IF NOT EXISTS` clauses.

## Root Cause
The `updateTradesTable()` function lacked `IF NOT EXISTS` on ALTER TABLE statements, which could cause errors if columns already existed. Additionally, the initial `create_trades_table.sql` was missing several columns that the application depends on.

## Solution
1. **server.js**: Updated `updateTradesTable()` to use `IF NOT EXISTS` for all column additions:
   - Added `user_id INT`
   - Added `stop_loss DECIMAL(15,4) DEFAULT 0`
   - Added `risk_reward DECIMAL(10,2) DEFAULT 0`
   - Added `playbook_id INT DEFAULT NULL`
   - Added `IF NOT EXISTS` to `missed_trades` and `chart_gallery` symbol modifications

2. **create_trades_table.sql**: Updated the initial schema to include all necessary columns:
   - Added `user_id INT`
   - Added `stop_loss DECIMAL(15,4) DEFAULT 0`
   - Added `risk_reward DECIMAL(10,2) DEFAULT 0`
   - Added `playbook_id INT DEFAULT NULL`
   - Changed `symbol VARCHAR(20)` to `symbol VARCHAR(100)`

## Files Modified
- `server.js` - Updated `updateTradesTable()` function
- `create_trades_table.sql` - Updated initial schema

## Verification
When the server starts, the `updateTradesTable()` function will safely add any missing columns to the existing database schema. The `mapDBToReact` function can now properly map all trade data including stop loss, risk/reward, and playbook ID - fixing the "missing trades" issue in the journal.
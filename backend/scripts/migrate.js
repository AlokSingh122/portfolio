/**
 * Migration Script
 * Run manually in production to sync DB schema without altering existing data destructively.
 * Usage: npm run migrate
 */

require('dotenv').config();
const { connectDB } = require('../src/config/database');
const { syncDatabase } = require('../src/models');

(async () => {
  try {
    console.log('🔄 Connecting to database...');
    await connectDB();

    console.log('🔄 Synchronizing schema (alter mode)...');
    await syncDatabase(false); // false = alter mode, preserves existing data

    console.log('✅ Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
})();

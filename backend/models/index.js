/**
 * Models Index
 * Imports all models and syncs with the database
 */

const { sequelize } = require('../config/database');
const User = require('./User');
const Profile = require('./Profile');
const Skill = require('./Skill');
const Project = require('./Project');
const Video = require('./Video');
const Certificate = require('./Certificate');

// Define associations here if needed in future
// e.g., User.hasMany(Project) etc.

/**
 * Sync all models to the database
 * In production: use migrations instead of sync
 */
const syncDatabase = async (force = false) => {
  try {
    await sequelize.sync({ alter: !force, force });
    console.log('✅ All models synchronized with database');
  } catch (error) {
    console.error('❌ Model sync failed:', error.message);
    throw error;
  }
};

module.exports = {
  sequelize,
  User,
  Profile,
  Skill,
  Project,
  Video,
  Certificate,
  syncDatabase
};

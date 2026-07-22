/**
 * Profile Model
 * Stores the portfolio owner's public profile info
 * Including S3 URLs for photo, resume, and social links
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Profile = sequelize.define('Profile', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    defaultValue: 'Cloud Engineer'
  },
  title: {
    type: DataTypes.STRING(150),
    allowNull: false,
    defaultValue: 'Senior Cloud Engineer & AWS Architect'
  },
  bio: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: { isEmail: true }
  },
  location: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  // S3 URL for profile photo
  photo_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // S3 URL for resume PDF
  resume_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  github_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  linkedin_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  twitter_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  youtube_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  years_experience: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  projects_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  certifications_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  // Meta / SEO
  meta_description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  is_available: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Available for hire indicator'
  }
}, {
  tableName: 'profiles'
});

module.exports = Profile;

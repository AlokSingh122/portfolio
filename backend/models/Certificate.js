/**
 * Certificate Model
 * AWS and cloud certifications stored with S3 URLs
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Certificate = sequelize.define('Certificate', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  issuer: {
    type: DataTypes.STRING(150),
    allowNull: false,
    defaultValue: 'Amazon Web Services'
  },
  // S3 URL for certificate PDF or image
  file_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // S3 URL for certificate badge/thumbnail
  badge_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  issue_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  expiry_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  credential_id: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  verify_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  tableName: 'certificates'
});

module.exports = Certificate;

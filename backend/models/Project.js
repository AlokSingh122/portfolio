/**
 * Project Model
 * Stores portfolio projects with S3 URLs for thumbnails and demo videos
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    validate: { notEmpty: true }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  short_description: {
    type: DataTypes.STRING(300),
    allowNull: true
  },
  // Comma-separated or JSON array of tech names
  technologies: {
    type: DataTypes.TEXT,
    allowNull: true,
    get() {
      const val = this.getDataValue('technologies');
      try { return val ? JSON.parse(val) : []; } catch { return val ? val.split(',') : []; }
    },
    set(val) {
      this.setDataValue('technologies', Array.isArray(val) ? JSON.stringify(val) : val);
    }
  },
  // Comma-separated or JSON array of AWS service names
  aws_services: {
    type: DataTypes.TEXT,
    allowNull: true,
    get() {
      const val = this.getDataValue('aws_services');
      try { return val ? JSON.parse(val) : []; } catch { return val ? val.split(',') : []; }
    },
    set(val) {
      this.setDataValue('aws_services', Array.isArray(val) ? JSON.stringify(val) : val);
    }
  },
  // S3 URL for thumbnail image
  thumbnail_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // S3 URL for demo video (30–90 seconds)
  demo_video_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  github_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  live_demo_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('Completed', 'In Progress', 'Planned', 'Archived'),
    defaultValue: 'Completed'
  },
  category: {
    type: DataTypes.STRING(100),
    defaultValue: 'Cloud'
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  tableName: 'projects'
});

module.exports = Project;

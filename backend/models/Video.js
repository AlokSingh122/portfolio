/**
 * Video Model
 * Stores video metadata with S3 URLs for video files and thumbnails
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Video = sequelize.define('Video', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // S3 URL for the video file
  video_url: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  // S3 URL for thumbnail
  thumbnail_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Duration in seconds
  duration: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // Human-readable duration e.g. "2:34"
  duration_label: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  category: {
    type: DataTypes.ENUM(
      'Tutorial',
      'Demo',
      'Architecture',
      'DevOps',
      'AWS',
      'Project Walkthrough',
      'Other'
    ),
    defaultValue: 'Demo'
  },
  tags: {
    type: DataTypes.TEXT,
    allowNull: true,
    get() {
      const val = this.getDataValue('tags');
      try { return val ? JSON.parse(val) : []; } catch { return []; }
    },
    set(val) {
      this.setDataValue('tags', Array.isArray(val) ? JSON.stringify(val) : val);
    }
  },
  view_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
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
  tableName: 'videos'
});

module.exports = Video;

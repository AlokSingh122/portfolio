/**
 * Skill Model
 * Stores technical skills with category, level, and icon
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Skill = sequelize.define('Skill', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { notEmpty: true }
  },
  // Font Awesome / Devicon class e.g. "fab fa-aws" or "devicon-docker-plain"
  icon: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  category: {
    type: DataTypes.ENUM(
      'Cloud & AWS',
      'DevOps & CI/CD',
      'Programming',
      'Databases',
      'Infrastructure',
      'Security',
      'Monitoring',
      'Other',
      'Programming Languages',
      'Frontend',
      'Backend',
      'Database',
      'Cloud Platforms',
      'DevOps',
      'Containers & Orchestration',
      'Infrastructure as Code (IaC)',
      'CI/CD',
      'Operating Systems',
      'Networking',
      'Version Control',
      'Monitoring & Logging',
      'Web Servers',
      'API & Authentication',
      'Build Tools',
      'Testing',
      'Tools',
      'Scripting'
    ),
    defaultValue: 'Programming Languages'
  },
  // 0–100 percentage
  level: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 80,
    validate: { min: 0, max: 100 }
  },
  level_label: {
    type: DataTypes.ENUM('Beginner', 'Intermediate', 'Advanced', 'Expert'),
    defaultValue: 'Advanced'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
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
  tableName: 'skills'
});

module.exports = Skill;

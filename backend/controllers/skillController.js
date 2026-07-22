/**
 * Skill Controller
 * CRUD operations for technical skills
 */

const { Skill } = require('../models');
const { Op } = require('sequelize');
const { AppError, catchAsync } = require('../middleware/errorHandler');

const normalizeBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(trimmed)) return true;
    if (['false', '0', 'no', 'off', ''].includes(trimmed)) return false;
  }
  return value;
};

const normalizeSkillPayload = (body = {}) => {
  const payload = { ...body };

  if (payload.name && typeof payload.name === 'string') {
    payload.name = payload.name.trim();
  }
  if (payload.description !== undefined && payload.description !== null) {
    payload.description = payload.description.toString().trim();
  }
  if (payload.level !== undefined && payload.level !== null && payload.level !== '') {
    payload.level = Number.parseInt(payload.level, 10);
  }
  if (payload.sort_order !== undefined && payload.sort_order !== null && payload.sort_order !== '') {
    payload.sort_order = Number.parseInt(payload.sort_order, 10);
  }
  if (payload.is_featured !== undefined) {
    payload.is_featured = normalizeBoolean(payload.is_featured);
  }
  if (!payload.category) {
    payload.category = 'Programming Languages';
  }

  return payload;
};

/**
 * GET /api/skills  (public)
 * Supports ?search=&category= query params
 */
const getSkills = catchAsync(async (req, res) => {
  const { search, category, featured } = req.query;
  const where = {};

  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }
  if (category && category !== 'All') {
    where.category = category;
  }
  if (featured === 'true') {
    where.is_featured = true;
  }

  const skills = await Skill.findAll({
    where,
    order: [['sort_order', 'ASC'], ['name', 'ASC']]
  });

  // Get unique categories for filter UI
  const categories = await Skill.findAll({
    attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('category')), 'category']],
    raw: true
  });

  res.status(200).json({
    success: true,
    results: skills.length,
    data: {
      skills,
      categories: ['All', ...categories.map(c => c.category)]
    }
  });
});

/**
 * GET /api/skills/:id  (public)
 */
const getSkill = catchAsync(async (req, res, next) => {
  const skill = await Skill.findByPk(req.params.id);
  if (!skill) return next(new AppError('Skill not found.', 404));

  res.status(200).json({ success: true, data: { skill } });
});

/**
 * POST /api/admin/skills  (admin only)
 */
const createSkill = catchAsync(async (req, res) => {
  const skillData = normalizeSkillPayload(req.body);
  const skill = await Skill.create(skillData);

  res.status(201).json({
    success: true,
    message: 'Skill created successfully.',
    data: { skill }
  });
});

/**
 * PATCH /api/admin/skills/:id  (admin only)
 */
const updateSkill = catchAsync(async (req, res, next) => {
  const skill = await Skill.findByPk(req.params.id);
  if (!skill) return next(new AppError('Skill not found.', 404));

  const skillData = normalizeSkillPayload(req.body);
  await skill.update(skillData);

  res.status(200).json({
    success: true,
    message: 'Skill updated.',
    data: { skill }
  });
});

/**
 * DELETE /api/admin/skills/:id  (admin only)
 */
const deleteSkill = catchAsync(async (req, res, next) => {
  const skill = await Skill.findByPk(req.params.id);
  if (!skill) return next(new AppError('Skill not found.', 404));

  await skill.destroy();

  res.status(200).json({ success: true, message: 'Skill deleted.' });
});

module.exports = { getSkills, getSkill, createSkill, updateSkill, deleteSkill };

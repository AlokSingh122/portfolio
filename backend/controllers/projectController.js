/**
 * Project Controller
 * Full CRUD with S3 thumbnail and demo video uploads
 */

const { Project } = require('../models');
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

const normalizeProjectPayload = (body = {}) => {
  const payload = { ...body };

  if (payload.title && typeof payload.title === 'string') payload.title = payload.title.trim();
  if (payload.short_description && typeof payload.short_description === 'string') {
    payload.short_description = payload.short_description.trim();
  }
  if (payload.description && typeof payload.description === 'string') payload.description = payload.description.trim();
  if (payload.is_featured !== undefined) payload.is_featured = normalizeBoolean(payload.is_featured);
  if (payload.sort_order !== undefined && payload.sort_order !== null && payload.sort_order !== '') {
    payload.sort_order = Number.parseInt(payload.sort_order, 10);
  }

  if (typeof payload.technologies === 'string') {
    try { payload.technologies = JSON.parse(payload.technologies); }
    catch { payload.technologies = payload.technologies.split(',').map(t => t.trim()); }
  }
  if (typeof payload.aws_services === 'string') {
    try { payload.aws_services = JSON.parse(payload.aws_services); }
    catch { payload.aws_services = payload.aws_services.split(',').map(t => t.trim()); }
  }

  return payload;
};

/**
 * GET /api/projects  (public)
 * Supports ?search=&category=&status= query params
 */
const getProjects = catchAsync(async (req, res) => {
  const { search, category, status, featured } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { title: { [Op.like]: `%${search}%` } },
      { description: { [Op.like]: `%${search}%` } },
      { technologies: { [Op.like]: `%${search}%` } }
    ];
  }
  if (category && category !== 'All') where.category = category;
  if (status && status !== 'All') where.status = status;
  if (featured === 'true') where.is_featured = true;

  const projects = await Project.findAll({
    where,
    order: [['sort_order', 'ASC'], ['createdAt', 'DESC']]
  });

  res.status(200).json({
    success: true,
    results: projects.length,
    data: { projects }
  });
});

/**
 * GET /api/projects/:id  (public)
 */
const getProject = catchAsync(async (req, res, next) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return next(new AppError('Project not found.', 404));

  res.status(200).json({ success: true, data: { project } });
});

/**
 * POST /api/admin/projects  (admin only)
 */
const createProject = catchAsync(async (req, res) => {
  const projectData = normalizeProjectPayload(req.body);

  // Attach S3 URLs if files were uploaded
  if (req.files) {
    if (req.files.thumbnail) {
      const f = req.files.thumbnail[0];
      projectData.thumbnail_url = f.location || `${req.protocol}://${req.get('host')}/uploads/projects/${f.filename}`;
    }
    if (req.files.demo_video) {
      const f = req.files.demo_video[0];
      projectData.demo_video_url = f.location || `${req.protocol}://${req.get('host')}/uploads/videos/${f.filename}`;
    }
  }

  const project = await Project.create(projectData);

  res.status(201).json({
    success: true,
    message: 'Project created.',
    data: { project }
  });
});

/**
 * PATCH /api/admin/projects/:id  (admin only)
 */
const updateProject = catchAsync(async (req, res, next) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return next(new AppError('Project not found.', 404));

  const updateData = normalizeProjectPayload(req.body);

  if (req.files) {
    if (req.files.thumbnail) {
      const f = req.files.thumbnail[0];
      updateData.thumbnail_url = f.location || `${req.protocol}://${req.get('host')}/uploads/projects/${f.filename}`;
    }
    if (req.files.demo_video) {
      const f = req.files.demo_video[0];
      updateData.demo_video_url = f.location || `${req.protocol}://${req.get('host')}/uploads/videos/${f.filename}`;
    }
  }

  await project.update(updateData);

  res.status(200).json({
    success: true,
    message: 'Project updated.',
    data: { project }
  });
});

/**
 * DELETE /api/admin/projects/:id  (admin only)
 */
const deleteProject = catchAsync(async (req, res, next) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return next(new AppError('Project not found.', 404));

  await project.destroy();

  res.status(200).json({ success: true, message: 'Project deleted.' });
});

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject };

/**
 * Video Controller
 * CRUD for demo videos stored in S3
 */

const { Video } = require('../models');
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

const normalizeVideoPayload = (body = {}) => {
  const payload = { ...body };

  if (payload.title && typeof payload.title === 'string') payload.title = payload.title.trim();
  if (payload.description && typeof payload.description === 'string') payload.description = payload.description.trim();
  if (payload.is_featured !== undefined) payload.is_featured = normalizeBoolean(payload.is_featured);
  if (payload.sort_order !== undefined && payload.sort_order !== null && payload.sort_order !== '') {
    payload.sort_order = Number.parseInt(payload.sort_order, 10);
  }
  if (typeof payload.tags === 'string') {
    try { payload.tags = JSON.parse(payload.tags); }
    catch { payload.tags = payload.tags.split(',').map(t => t.trim()); }
  }

  return payload;
};

/**
 * GET /api/videos  (public)
 */
const getVideos = catchAsync(async (req, res) => {
  const { search, category, featured } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { title: { [Op.like]: `%${search}%` } },
      { description: { [Op.like]: `%${search}%` } }
    ];
  }
  if (category && category !== 'All') where.category = category;
  if (featured === 'true') where.is_featured = true;

  const videos = await Video.findAll({
    where,
    order: [['sort_order', 'ASC'], ['createdAt', 'DESC']]
  });

  res.status(200).json({
    success: true,
    results: videos.length,
    data: { videos }
  });
});

/**
 * GET /api/videos/:id  (public) — also increments view count
 */
const getVideo = catchAsync(async (req, res, next) => {
  const video = await Video.findByPk(req.params.id);
  if (!video) return next(new AppError('Video not found.', 404));

  // Increment views
  await video.increment('view_count');

  res.status(200).json({ success: true, data: { video } });
});

/**
 * POST /api/admin/videos  (admin only)
 */
const createVideo = catchAsync(async (req, res) => {
  const videoData = normalizeVideoPayload(req.body);

  if (req.files) {
    if (req.files.video_file) {
      const f = req.files.video_file[0];
      videoData.video_url = f.location || `${req.protocol}://${req.get('host')}/uploads/videos/${f.filename}`;
    }
    if (req.files.thumbnail) {
      const f = req.files.thumbnail[0];
      videoData.thumbnail_url = f.location || `${req.protocol}://${req.get('host')}/uploads/thumbnails/${f.filename}`;
    }
  }

  const video = await Video.create(videoData);

  res.status(201).json({
    success: true,
    message: 'Video created.',
    data: { video }
  });
});

/**
 * PATCH /api/admin/videos/:id  (admin only)
 */
const updateVideo = catchAsync(async (req, res, next) => {
  const video = await Video.findByPk(req.params.id);
  if (!video) return next(new AppError('Video not found.', 404));

  const updateData = normalizeVideoPayload(req.body);

  if (req.files) {
    if (req.files.video_file) {
      const f = req.files.video_file[0];
      updateData.video_url = f.location || `${req.protocol}://${req.get('host')}/uploads/videos/${f.filename}`;
    }
    if (req.files.thumbnail) {
      const f = req.files.thumbnail[0];
      updateData.thumbnail_url = f.location || `${req.protocol}://${req.get('host')}/uploads/thumbnails/${f.filename}`;
    }
  }

  await video.update(updateData);

  res.status(200).json({
    success: true,
    message: 'Video updated.',
    data: { video }
  });
});

/**
 * DELETE /api/admin/videos/:id  (admin only)
 */
const deleteVideo = catchAsync(async (req, res, next) => {
  const video = await Video.findByPk(req.params.id);
  if (!video) return next(new AppError('Video not found.', 404));

  await video.destroy();

  res.status(200).json({ success: true, message: 'Video deleted.' });
});

module.exports = { getVideos, getVideo, createVideo, updateVideo, deleteVideo };

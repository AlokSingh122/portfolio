/**
 * Profile Controller
 * Manages the portfolio owner's public profile
 */

const { Profile } = require('../models');
const { AppError, catchAsync } = require('../middleware/errorHandler');

/**
 * GET /api/profile  (public)
 */
const getProfile = catchAsync(async (req, res) => {
  let profile = await Profile.findOne({ order: [['id', 'ASC']] });

  // Auto-create default profile if none exists
  if (!profile) {
    profile = await Profile.create({
      name: 'Your Name',
      title: 'Senior Cloud Engineer & AWS Architect',
      bio: 'Passionate cloud engineer specializing in AWS architecture, DevOps automation, and scalable cloud solutions.',
      location: 'San Francisco, CA',
      years_experience: 5,
      projects_count: 20,
      certifications_count: 6
    });
  }

  res.status(200).json({ success: true, data: { profile } });
});

/**
 * PATCH /api/admin/profile  (admin only)
 */
const updateProfile = catchAsync(async (req, res) => {
  let profile = await Profile.findOne({ order: [['id', 'ASC']] });

  if (!profile) {
    profile = await Profile.create(req.body);
  } else {
    await profile.update(req.body);
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { profile }
  });
});

/**
 * PATCH /api/admin/profile/photo  (admin only)
 * Handles profile photo upload (file processed by multer/S3 middleware)
 */
const updateProfilePhoto = catchAsync(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload a photo.', 400));
  }

  // Get URL from S3 upload or local storage
  const photoUrl = req.file.location || `${req.protocol}://${req.get('host')}/uploads/profile/${req.file.filename}`;

  let profile = await Profile.findOne({ order: [['id', 'ASC']] });
  if (!profile) {
    profile = await Profile.create({ photo_url: photoUrl, name: 'Cloud Engineer' });
  } else {
    await profile.update({ photo_url: photoUrl });
  }

  res.status(200).json({
    success: true,
    message: 'Profile photo updated.',
    data: { photo_url: photoUrl }
  });
});

/**
 * PATCH /api/admin/profile/resume  (admin only)
 */
const uploadResume = catchAsync(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload a resume PDF.', 400));
  }

  const resumeUrl = req.file.location || `${req.protocol}://${req.get('host')}/uploads/resume/${req.file.filename}`;

  let profile = await Profile.findOne({ order: [['id', 'ASC']] });
  if (!profile) {
    profile = await Profile.create({ resume_url: resumeUrl, name: 'Cloud Engineer' });
  } else {
    await profile.update({ resume_url: resumeUrl });
  }

  res.status(200).json({
    success: true,
    message: 'Resume uploaded.',
    data: { resume_url: resumeUrl }
  });
});

module.exports = { getProfile, updateProfile, updateProfilePhoto, uploadResume };

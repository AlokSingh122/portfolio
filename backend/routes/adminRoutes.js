/**
 * Admin API Routes
 * All routes require valid JWT (protect middleware)
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getUploader } = require('../config/s3');

// Controllers
const { updateProfile, updateProfilePhoto, uploadResume } = require('../controllers/profileController');
const { createSkill, updateSkill, deleteSkill } = require('../controllers/skillController');
const { createProject, updateProject, deleteProject } = require('../controllers/projectController');
const { createVideo, updateVideo, deleteVideo } = require('../controllers/videoController');
const { createCertificate, updateCertificate, deleteCertificate } = require('../controllers/certificateController');

// Apply auth to all admin routes
router.use(protect);

// ── Profile ────────────────────────────────────────────────
router.patch('/profile', updateProfile);
router.patch('/profile/photo',
  getUploader('profile', 'image').single('photo'),
  updateProfilePhoto
);
router.patch('/profile/resume',
  getUploader('resume', 'document').single('resume'),
  uploadResume
);

// ── Skills ─────────────────────────────────────────────────
router.post('/skills', createSkill);
router.patch('/skills/:id', updateSkill);
router.delete('/skills/:id', deleteSkill);

// ── Projects ───────────────────────────────────────────────
const projectUpload = getUploader('projects', 'image');
router.post('/projects',
  getUploader('projects', 'image').fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'demo_video', maxCount: 1 }
  ]),
  createProject
);
router.patch('/projects/:id',
  getUploader('projects', 'image').fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'demo_video', maxCount: 1 }
  ]),
  updateProject
);
router.delete('/projects/:id', deleteProject);

// ── Videos ─────────────────────────────────────────────────
router.post('/videos',
  getUploader('videos', 'video').fields([
    { name: 'video_file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  createVideo
);
router.patch('/videos/:id',
  getUploader('videos', 'video').fields([
    { name: 'video_file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  updateVideo
);
router.delete('/videos/:id', deleteVideo);

// ── Certificates ───────────────────────────────────────────
router.post('/certificates',
  getUploader('certificates', 'certificate').fields([
    { name: 'cert_file', maxCount: 1 },
    { name: 'badge', maxCount: 1 }
  ]),
  createCertificate
);
router.patch('/certificates/:id',
  getUploader('certificates', 'certificate').fields([
    { name: 'cert_file', maxCount: 1 },
    { name: 'badge', maxCount: 1 }
  ]),
  updateCertificate
);
router.delete('/certificates/:id', deleteCertificate);

module.exports = router;

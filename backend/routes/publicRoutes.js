/**
 * Public API Routes
 * All routes here are publicly accessible (no auth required)
 */

const express = require('express');
const router = express.Router();

const { getProfile } = require('../controllers/profileController');
const { getSkills, getSkill } = require('../controllers/skillController');
const { getProjects, getProject } = require('../controllers/projectController');
const { getVideos, getVideo } = require('../controllers/videoController');
const { getCertificates } = require('../controllers/certificateController');

// Profile
router.get('/profile', getProfile);

// Skills
router.get('/skills', getSkills);
router.get('/skills/:id', getSkill);

// Projects
router.get('/projects', getProjects);
router.get('/projects/:id', getProject);

// Videos
router.get('/videos', getVideos);
router.get('/videos/:id', getVideo);

// Certificates
router.get('/certificates', getCertificates);

module.exports = router;

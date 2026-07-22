/**
 * AWS S3 Configuration
 * Handles file uploads to Amazon S3
 * Compatible with AWS SDK v3
 */

const { S3Client } = require('@aws-sdk/client-s3');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Initialize S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

/**
 * Allowed MIME types per upload category
 */
const ALLOWED_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'],
  document: ['application/pdf'],
  certificate: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
};

/**
 * Generate S3 key (file path) based on folder and original filename
 */
const generateS3Key = (folder, originalname) => {
  const ext = path.extname(originalname).toLowerCase();
  const uniqueId = uuidv4();
  return `${folder}/${uniqueId}${ext}`;
};

/**
 * Create multer-S3 upload middleware for a given folder and type
 * @param {string} folder - S3 folder/prefix (e.g., 'projects', 'videos')
 * @param {string} type   - file category key from ALLOWED_TYPES
 */
const createUploader = (folder, type = 'image') => {
  return multer({
    storage: multerS3({
      s3: s3Client,
      bucket: process.env.AWS_S3_BUCKET,
      acl: 'public-read',           // files publicly readable
      contentType: multerS3.AUTO_CONTENT_TYPE,
      key: (req, file, cb) => {
        const key = generateS3Key(folder, file.originalname);
        cb(null, key);
      }
    }),
    fileFilter: (req, file, cb) => {
      const allowed = ALLOWED_TYPES[type] || ALLOWED_TYPES.image;
      if (allowed.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`Invalid file type. Allowed: ${allowed.join(', ')}`), false);
      }
    },
    limits: {
      fileSize: type === 'video' ? 100 * 1024 * 1024 : 10 * 1024 * 1024  // 100MB video, 10MB other
    }
  });
};

/**
 * Local fallback storage (used when S3 credentials are not configured)
 * This allows the app to run locally without AWS configured
 */
const createLocalUploader = (folder, type = 'image') => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '../../public/uploads', folder);
      require('fs').mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    }
  });

  return multer({
    storage,
    fileFilter: (req, file, cb) => {
      const allowed = ALLOWED_TYPES[type] || ALLOWED_TYPES.image;
      if (allowed.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`Invalid file type.`), false);
      }
    },
    limits: {
      fileSize: type === 'video' ? 100 * 1024 * 1024 : 10 * 1024 * 1024
    }
  });
};

/**
 * Smart uploader: uses S3 if credentials exist, local storage otherwise
 */
const getUploader = (folder, type = 'image') => {
  const hasS3Config = process.env.AWS_ACCESS_KEY_ID &&
                      process.env.AWS_SECRET_ACCESS_KEY &&
                      process.env.AWS_S3_BUCKET &&
                      process.env.AWS_ACCESS_KEY_ID !== 'your_aws_access_key';

  if (hasS3Config) {
    return createUploader(folder, type);
  }
  return createLocalUploader(folder, type);
};

/**
 * Get public URL for a file
 * Returns S3 URL if available, otherwise local path
 */
const getFileUrl = (req, filename, folder) => {
  const hasS3Config = process.env.AWS_ACCESS_KEY_ID &&
                      process.env.AWS_ACCESS_KEY_ID !== 'your_aws_access_key';

  if (hasS3Config && process.env.S3_BASE_URL) {
    return `${process.env.S3_BASE_URL}/${folder}/${filename}`;
  }
  return `${req.protocol}://${req.get('host')}/uploads/${folder}/${filename}`;
};

module.exports = {
  s3Client,
  createUploader,
  createLocalUploader,
  getUploader,
  getFileUrl
};

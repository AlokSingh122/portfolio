/**
 * Cloud Portfolio Hub — Main Application Entry Point
 * Express server with MVC architecture, security middleware,
 * MySQL (Sequelize), and S3-ready file uploads.
 */

require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const xss = require('xss-clean');

const { connectDB } = require('./config/database');
const { syncDatabase } = require('./models');
const { globalErrorHandler, notFoundHandler } = require('./middleware/errorHandler');

const publicRoutes = require('./routes/publicRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

/* ════════════════════════════════════════════════════════
   SECURITY MIDDLEWARE
════════════════════════════════════════════════════════ */

// Set security HTTP headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      mediaSrc: ["'self'", 'https:', 'blob:'],
      connectSrc: ["'self'", 'https:']
    }
  },
  crossOriginEmbedderPolicy: false
}));

// CORS
app.use(cors({
  origin: process.env.BASE_URL || true,
  credentials: true
}));

// Body parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Data sanitization against XSS
app.use(xss());

// Prevent HTTP parameter pollution
app.use(hpp());

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: { success: false, message: 'Too many requests from this IP. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', globalLimiter);

/* ════════════════════════════════════════════════════════
   STATIC FILES
════════════════════════════════════════════════════════ */
app.use(express.static(path.join(__dirname, '../frontend')));

/* ════════════════════════════════════════════════════════
   API ROUTES
════════════════════════════════════════════════════════ */
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

// Health check (for AWS load balancer / EC2 monitoring)
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/* ════════════════════════════════════════════════════════
   FRONTEND ROUTES (serve HTML pages)
════════════════════════════════════════════════════════ */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/admin', (req, res) => {
  res.redirect('/admin/login.html');
});

app.get('/admin/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/admin/login.html'));
});

app.get('/admin/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/admin/dashboard.html'));
});

/* ════════════════════════════════════════════════════════
   ERROR HANDLING
════════════════════════════════════════════════════════ */
app.use(notFoundHandler);
app.use(globalErrorHandler);

/* ════════════════════════════════════════════════════════
   SERVER STARTUP
════════════════════════════════════════════════════════ */
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    await syncDatabase();

    // Seed initial admin user and default data
    const seedInitialData = require('./scripts/seedInitial');
    await seedInitialData();
  } catch (error) {
    console.warn('⚠️ Database unavailable, continuing without database sync:', error.message);
  }

  app.listen(PORT, () => {
    console.log('━'.repeat(60));
    console.log(`🚀 ${process.env.APP_NAME || 'Cloud Portfolio Hub'} running`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 URL: http://localhost:${PORT}`);
    console.log(`👤 Admin: http://localhost:${PORT}/admin/login`);
    console.log('━'.repeat(60));
  });
};

startServer();

// Graceful shutdown
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! Shutting down...', err);
  process.exit(1);
});

module.exports = app;

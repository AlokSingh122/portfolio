/**
 * Auth Middleware
 * Validates JWT tokens from Authorization header or cookie
 * Used to protect admin routes
 */

const jwt = require('jsonwebtoken');
const { User } = require('../models');

/**
 * Protect routes — requires valid JWT
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization header first, then cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    if (!token) {
      // API request — return 401 JSON
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
      }
      // Browser request — redirect to login
      return res.redirect('/admin/login');
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check user still exists and is active
    const user = await User.findByPk(decoded.id);
    if (!user || !user.is_active) {
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ success: false, message: 'User no longer exists.' });
      }
      return res.redirect('/admin/login');
    }

    req.user = user;
    res.locals.user = user.toSafeJSON();
    next();
  } catch (error) {
    if (req.path.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
    res.redirect('/admin/login');
  }
};

/**
 * Restrict to specific roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
};

/**
 * Optional auth — attaches user if token present, but doesn't block
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.jwt) {
      token = req.cookies.jwt;
    }

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.id);
      if (user && user.is_active) {
        req.user = user;
        res.locals.user = user.toSafeJSON();
      }
    }
  } catch (e) {
    // silently continue if no token
  }
  next();
};

module.exports = { protect, restrictTo, optionalAuth };

/**
 * Auth Controller
 * Handles admin login, logout, and token management
 */

const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { AppError, catchAsync } = require('../middleware/errorHandler');

/**
 * Sign a JWT token for a user
 */
const signToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Send token as cookie + JSON response
 */
const sendTokenResponse = (user, statusCode, req, res) => {
  const token = signToken(user.id);

  const cookieOptions = {
    expires: new Date(Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRES || 7) * 24 * 60 * 60 * 1000),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  };

  res.cookie('jwt', token, cookieOptions);

  return res.status(statusCode).json({
    success: true,
    token,
    data: { user: user.toSafeJSON() }
  });
};

/**
 * POST /api/auth/login
 */
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password.', 400));
  }

  const normalizedEmail = email.toLowerCase();
  const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const configuredAdminPassword = process.env.ADMIN_PASSWORD;
  const isConfiguredAdmin = normalizedEmail === configuredAdminEmail;
  const shouldUseConfiguredPassword = isConfiguredAdmin && configuredAdminPassword && password === configuredAdminPassword;

  let user = await User.findOne({ where: { email: normalizedEmail, is_active: true } });

  if (!user) {
    if (!shouldUseConfiguredPassword) {
      return next(new AppError('Invalid email or password.', 401));
    }

    user = await User.create({
      name: 'Admin',
      email: normalizedEmail,
      password: configuredAdminPassword,
      role: 'super_admin'
    });
  } else {
    const passwordMatches = await user.comparePassword(password);
    if (!passwordMatches && !shouldUseConfiguredPassword) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (!passwordMatches && shouldUseConfiguredPassword) {
      await user.update({ password: configuredAdminPassword });
    }
  }

  // Update last login timestamp
  await user.update({ last_login: new Date() });

  sendTokenResponse(user, 200, req, res);
});

/**
 * POST /api/auth/logout
 */
const logout = (req, res) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true
  });
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

/**
 * GET /api/auth/me
 */
const getMe = catchAsync(async (req, res, next) => {
  const user = await User.findByPk(req.user.id);
  if (!user) return next(new AppError('User not found.', 404));

  res.status(200).json({
    success: true,
    data: { user: user.toSafeJSON() }
  });
});

/**
 * PATCH /api/auth/change-password
 */
const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findByPk(req.user.id);
  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  if (newPassword.length < 8) {
    return next(new AppError('New password must be at least 8 characters.', 400));
  }

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, req, res);
});

module.exports = { login, logout, getMe, changePassword };

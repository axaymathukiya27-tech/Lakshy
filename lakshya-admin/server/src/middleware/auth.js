const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const AppError = require('./AppError');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('No token provided', 401));
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('-passwordHash').lean();
    if (!user || !user.isActive) {
      return next(new AppError('User not found or account deactivated', 401));
    }
    req.user = {
      id: String(user._id),
      _id: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
      assignedEvents: user.assignedEvents || [],
    };
    next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
};

module.exports = protect;

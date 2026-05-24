const { body, validationResult, param, query } = require('express-validator');

// Middleware to check validation results
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false, 
      errors: errors.array() 
    });
  }
  next();
};

// Register validation rules
const validateRegister = [
  body('name')
    .notEmpty().withMessage('Name is required')
    .trim()
    .escape(),
  body('email')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/).withMessage('Password must contain at least one letter and one number'),
  body('role')
    .optional()
    .isIn(['investor', 'entrepreneur']).withMessage('Role must be either investor or entrepreneur'),
  validate
];

// Login validation rules
const validateLogin = [
  body('email')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  validate
];

// Meeting validation rules
const validateMeeting = [
  body('title')
    .notEmpty().withMessage('Title is required')
    .trim()
    .escape()
    .isLength({ max: 100 }).withMessage('Title cannot exceed 100 characters'),
  body('proposedTo')
    .notEmpty().withMessage('Recipient is required')
    .isMongoId().withMessage('Invalid user ID'),
  body('proposedTime')
    .isISO8601().withMessage('Invalid date format')
    .custom(value => {
      if (new Date(value) < new Date()) {
        throw new Error('Meeting time cannot be in the past');
      }
      return true;
    }),
  body('description')
    .optional()
    .trim()
    .escape()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  validate
];

// Payment validation rules
const validatePayment = [
  body('amount')
    .isFloat({ min: 0.5 }).withMessage('Amount must be at least $0.50')
    .isFloat({ max: 10000 }).withMessage('Amount cannot exceed $10,000'),
  body('currency')
    .optional()
    .isIn(['usd', 'eur', 'gbp']).withMessage('Invalid currency'),
  validate
];

// Withdrawal validation
const validateWithdrawal = [
  body('amount')
    .isFloat({ min: 10 }).withMessage('Minimum withdrawal amount is $10')
    .isFloat({ max: 5000 }).withMessage('Maximum withdrawal amount is $5,000'),
  body('bankDetails')
    .notEmpty().withMessage('Bank details are required')
    .isObject().withMessage('Invalid bank details format'),
  validate
];

// Profile update validation
const validateProfileUpdate = [
  body('bio')
    .optional()
    .trim()
    .escape()
    .isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('company')
    .optional()
    .trim()
    .escape()
    .isLength({ max: 100 }).withMessage('Company name cannot exceed 100 characters'),
  body('preferences.industry')
    .optional()
    .isArray().withMessage('Industry must be an array'),
  body('preferences.minInvestment')
    .optional()
    .isFloat({ min: 0 }).withMessage('Minimum investment must be a positive number'),
  body('preferences.maxInvestment')
    .optional()
    .isFloat({ min: 0 }).withMessage('Maximum investment must be a positive number')
    .custom((value, { req }) => {
      if (req.body.preferences?.minInvestment && value < req.body.preferences.minInvestment) {
        throw new Error('Maximum investment cannot be less than minimum investment');
      }
      return true;
    }),
  validate
];

// ID validation
const validateId = [
  param('id')
    .isMongoId().withMessage('Invalid ID format'),
  validate
];

// XSS Prevention middleware
const sanitizeInput = (req, res, next) => {
  const sanitize = (obj) => {
    for (let key in obj) {
      if (typeof obj[key] === 'string') {
        // Basic XSS prevention
        obj[key] = obj[key]
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };
  
  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);
  if (req.params) sanitize(req.params);
  
  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateMeeting,
  validatePayment,
  validateWithdrawal,
  validateProfileUpdate,
  validateId,
  sanitizeInput,
  validate
};
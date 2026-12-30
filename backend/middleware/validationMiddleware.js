const { body, param, query, validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');
const { CATEGORIES, PRIORITIES, STATUSES, ROLES } = require('../utils/constants');

function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, errors[0].message, errors));
  }
  return next();
}

const passwordRule = (fieldName = 'password') =>
  body(fieldName)
    .isString()
    .withMessage('Password is required.')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters.')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter.')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number.');

const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .isLength({ max: 150 })
    .withMessage('Email must not exceed 150 characters.')
    .normalizeEmail(),
  passwordRule('password'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),
  handleValidationErrors,
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
  handleValidationErrors,
];

const updateProfileValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .isLength({ max: 150 })
    .withMessage('Email must not exceed 150 characters.')
    .normalizeEmail(),
  handleValidationErrors,
];

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required.'),
  passwordRule('newPassword'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New passwords do not match.');
      }
      return true;
    }),
  handleValidationErrors,
];

const idParamValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid resource ID.').toInt(),
  handleValidationErrors,
];

const createIssueValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Issue title is required.')
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Issue description is required.')
    .isLength({ min: 5, max: 5000 })
    .withMessage('Description must be between 5 and 5000 characters.'),
  body('category')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}.`),
  body('priority')
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}.`),
  body('assigned_to')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('Assigned user ID must be a positive integer.')
    .toInt(),
  handleValidationErrors,
];

const updateIssueValidation = [
  ...idParamValidation.slice(0, -1),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue title cannot be empty.')
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters.'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue description cannot be empty.')
    .isLength({ min: 5, max: 5000 })
    .withMessage('Description must be between 5 and 5000 characters.'),
  body('category')
    .optional()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}.`),
  body('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}.`),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}.`),
  body('assigned_to')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('Assigned user ID must be a positive integer.')
    .toInt(),
  handleValidationErrors,
];

const updateStatusValidation = [
  ...idParamValidation.slice(0, -1),
  body('status')
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}.`),
  handleValidationErrors,
];

const assignIssueValidation = [
  ...idParamValidation.slice(0, -1),
  body('assigned_to')
    .custom((value) => {
      if (value === null || value === '' || value === undefined) return true;
      const num = Number(value);
      if (!Number.isInteger(num) || num < 1) {
        throw new Error('assigned_to must be a positive integer or null.');
      }
      return true;
    }),
  handleValidationErrors,
];

const commentValidation = [
  ...idParamValidation.slice(0, -1),
  body('comment_text')
    .trim()
    .notEmpty()
    .withMessage('Comment text cannot be empty.')
    .isLength({ max: 2000 })
    .withMessage('Comment must not exceed 2000 characters.'),
  handleValidationErrors,
];

const updateUserValidation = [
  ...idParamValidation.slice(0, -1),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .isLength({ max: 150 })
    .withMessage('Email must not exceed 150 characters.')
    .normalizeEmail(),
  body('role')
    .optional()
    .isIn(ROLES)
    .withMessage(`Role must be one of: ${ROLES.join(', ')}.`),
  handleValidationErrors,
];

const paginationQueryValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('status').optional().isIn([...STATUSES, '']),
  query('priority').optional().isIn([...PRIORITIES, '']),
  query('category').optional().isIn([...CATEGORIES, '']),
  query('sortOrder').optional().isIn(['asc', 'desc', 'ASC', 'DESC']),
  query('dateFrom').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid dateFrom format.'),
  query('dateTo').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid dateTo format.'),
  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
  idParamValidation,
  createIssueValidation,
  updateIssueValidation,
  updateStatusValidation,
  assignIssueValidation,
  commentValidation,
  updateUserValidation,
  paginationQueryValidation,
};

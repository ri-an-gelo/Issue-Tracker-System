const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const {
  idParamValidation,
  updateUserValidation,
  paginationQueryValidation,
} = require('../middleware/validationMiddleware');

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// Safe dropdown list for issue assignment & filters (available to all authenticated users)
router.get('/assignable', userController.listAssignableUsers);

// Admin-only user management routes
router.get('/', requireRole('admin'), paginationQueryValidation, userController.listUsers);
router.get('/:id', requireRole('admin'), idParamValidation, userController.getUserById);
router.put('/:id', requireRole('admin'), updateUserValidation, userController.updateUser);
router.delete('/:id', requireRole('admin'), idParamValidation, userController.deleteUser);

module.exports = router;

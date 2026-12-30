const express = require('express');
const issueController = require('../controllers/issueController');
const commentRoutes = require('./commentRoutes');
const { authenticate } = require('../middleware/authMiddleware');
const {
  idParamValidation,
  createIssueValidation,
  updateIssueValidation,
  updateStatusValidation,
  assignIssueValidation,
  paginationQueryValidation,
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authenticate);

router.post('/', createIssueValidation, issueController.createIssue);
router.get('/', paginationQueryValidation, issueController.listIssues);
router.get('/:id', idParamValidation, issueController.getIssueById);
router.put('/:id', updateIssueValidation, issueController.updateIssue);
router.delete('/:id', idParamValidation, issueController.deleteIssue);
router.patch('/:id/status', updateStatusValidation, issueController.updateIssueStatus);
router.patch('/:id/assign', assignIssueValidation, issueController.assignIssue);

// Nested comment routes: /api/issues/:id/comments
router.use('/:id/comments', commentRoutes);

module.exports = router;

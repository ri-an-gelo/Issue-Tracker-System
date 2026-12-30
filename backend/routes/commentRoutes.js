const express = require('express');
const commentController = require('../controllers/commentController');
const { authenticate } = require('../middleware/authMiddleware');
const { idParamValidation, commentValidation } = require('../middleware/validationMiddleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

router.get('/', idParamValidation, commentController.getComments);
router.post('/', commentValidation, commentController.addComment);

module.exports = router;

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addIssueComment,
  commentValidation,
  deleteIssue,
  getIssue,
  issueIdValidation,
  listIssueComments,
  updateIssue,
  updateIssueValidation
} from '../controllers/issuesController.js';

const router = Router();

router.use(requireAuth);

router.get('/:issueId', issueIdValidation, validate, getIssue);
router.patch('/:issueId', updateIssueValidation, validate, updateIssue);
router.delete('/:issueId', issueIdValidation, validate, deleteIssue);
router.get('/:issueId/comments', issueIdValidation, validate, listIssueComments);
router.post('/:issueId/comments', commentValidation, validate, addIssueComment);

export default router;

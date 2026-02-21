import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  assignIssuesToSprint,
  bulkAssignIssuesValidation,
  completeSprint,
  sprintIdValidation,
  startSprint,
  updateSprint,
  updateSprintValidation
} from '../controllers/sprintsController.js';

const router = Router();

router.use(requireAuth);

router.patch('/:sprintId', updateSprintValidation, validate, updateSprint);
router.patch('/:sprintId/start', sprintIdValidation, validate, startSprint);
router.patch('/:sprintId/complete', sprintIdValidation, validate, completeSprint);
router.post('/:sprintId/issues', bulkAssignIssuesValidation, validate, assignIssuesToSprint);

export default router;

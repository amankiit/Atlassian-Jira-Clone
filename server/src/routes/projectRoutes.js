import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  activityValidation,
  addMember,
  addMemberValidation,
  createProject,
  createProjectValidation,
  getProject,
  listProjectActivity,
  listProjects,
  projectIdValidation,
  removeMember,
  removeMemberValidation
} from '../controllers/projectsController.js';
import {
  createIssue,
  createIssueValidation,
  listIssues,
  listIssuesValidation
} from '../controllers/issuesController.js';
import {
  createSprint,
  createSprintValidation,
  listSprints,
  listSprintsValidation
} from '../controllers/sprintsController.js';

const router = Router();

router.use(requireAuth);

router.get('/', listProjects);
router.post('/', createProjectValidation, validate, createProject);
router.get('/:id', projectIdValidation, validate, getProject);
router.get('/:id/activity', activityValidation, validate, listProjectActivity);
router.post('/:id/members', addMemberValidation, validate, addMember);
router.delete('/:id/members/:userId', removeMemberValidation, validate, removeMember);

router.get('/:id/issues', listIssuesValidation, validate, listIssues);
router.post('/:id/issues', createIssueValidation, validate, createIssue);

router.get('/:id/sprints', listSprintsValidation, validate, listSprints);
router.post('/:id/sprints', createSprintValidation, validate, createSprint);

export default router;

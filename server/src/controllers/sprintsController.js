import mongoose from 'mongoose';
import { body, param } from 'express-validator';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Sprint } from '../models/Sprint.js';
import { Issue } from '../models/Issue.js';
import { HttpError } from '../utils/httpError.js';
import { ensureRole, getProjectForUser } from '../utils/projectAccess.js';

export const listSprintsValidation = [param('id').isMongoId().withMessage('Invalid project id')];

export const createSprintValidation = [
  param('id').isMongoId().withMessage('Invalid project id'),
  body('name').trim().notEmpty().withMessage('Sprint name is required'),
  body('goal').optional().isString(),
  body('startDate').optional({ nullable: true }).isISO8601().withMessage('Invalid start date'),
  body('endDate').optional({ nullable: true }).isISO8601().withMessage('Invalid end date')
];

export const sprintIdValidation = [param('sprintId').isMongoId().withMessage('Invalid sprint id')];

export const updateSprintValidation = [
  ...sprintIdValidation,
  body('name').optional().trim().notEmpty().withMessage('Sprint name cannot be empty'),
  body('goal').optional().isString(),
  body('startDate').optional({ nullable: true }).isISO8601().withMessage('Invalid start date'),
  body('endDate').optional({ nullable: true }).isISO8601().withMessage('Invalid end date')
];

export const bulkAssignIssuesValidation = [
  ...sprintIdValidation,
  body('issueIds').isArray({ min: 1 }).withMessage('issueIds must be a non-empty array'),
  body('issueIds.*').custom((value) => mongoose.Types.ObjectId.isValid(value)).withMessage('Invalid issue id')
];

export const listSprints = asyncHandler(async (req, res) => {
  const { project } = await getProjectForUser(req.params.id, req.user._id);

  const sprints = await Sprint.find({ project: project._id }).sort({ createdAt: -1 });
  res.json({ sprints });
});

export const createSprint = asyncHandler(async (req, res) => {
  const { project, membership } = await getProjectForUser(req.params.id, req.user._id);
  ensureRole(membership, 'member');

  const sprint = await Sprint.create({
    project: project._id,
    name: req.body.name,
    goal: req.body.goal || '',
    startDate: req.body.startDate || null,
    endDate: req.body.endDate || null
  });

  res.status(201).json({ sprint });
});

export const updateSprint = asyncHandler(async (req, res) => {
  const sprint = await Sprint.findById(req.params.sprintId);

  if (!sprint) {
    throw new HttpError(404, 'Sprint not found');
  }

  const { membership } = await getProjectForUser(sprint.project, req.user._id);
  ensureRole(membership, 'member');

  const fields = ['name', 'goal', 'startDate', 'endDate'];
  for (const field of fields) {
    if (Object.hasOwn(req.body, field)) {
      sprint[field] = req.body[field];
    }
  }

  await sprint.save();

  res.json({ sprint });
});

export const startSprint = asyncHandler(async (req, res) => {
  const sprint = await Sprint.findById(req.params.sprintId);

  if (!sprint) {
    throw new HttpError(404, 'Sprint not found');
  }

  const { membership } = await getProjectForUser(sprint.project, req.user._id);
  ensureRole(membership, 'member');

  const active = await Sprint.findOne({
    project: sprint.project,
    status: 'active',
    _id: { $ne: sprint._id }
  });

  if (active) {
    throw new HttpError(400, `Sprint "${active.name}" is already active`);
  }

  if (sprint.status === 'completed') {
    throw new HttpError(400, 'Completed sprint cannot be restarted');
  }

  sprint.status = 'active';
  sprint.startDate = sprint.startDate || new Date();

  await sprint.save();

  res.json({ sprint });
});

export const completeSprint = asyncHandler(async (req, res) => {
  const sprint = await Sprint.findById(req.params.sprintId);

  if (!sprint) {
    throw new HttpError(404, 'Sprint not found');
  }

  const { membership } = await getProjectForUser(sprint.project, req.user._id);
  ensureRole(membership, 'member');

  if (sprint.status !== 'active') {
    throw new HttpError(400, 'Only active sprint can be completed');
  }

  sprint.status = 'completed';
  sprint.endDate = new Date();

  const moveIncompleteToBacklog = req.body.moveIncompleteToBacklog !== false;

  if (moveIncompleteToBacklog) {
    await Issue.updateMany(
      {
        sprint: sprint._id,
        status: { $ne: 'Done' }
      },
      { $set: { sprint: null } }
    );
  }

  await sprint.save();

  res.json({ sprint });
});

export const assignIssuesToSprint = asyncHandler(async (req, res) => {
  const sprint = await Sprint.findById(req.params.sprintId);

  if (!sprint) {
    throw new HttpError(404, 'Sprint not found');
  }

  const { membership } = await getProjectForUser(sprint.project, req.user._id);
  ensureRole(membership, 'member');

  const issues = await Issue.find({ _id: { $in: req.body.issueIds }, project: sprint.project });

  if (issues.length !== req.body.issueIds.length) {
    throw new HttpError(400, 'Some issues do not belong to this project');
  }

  await Issue.updateMany(
    { _id: { $in: req.body.issueIds }, project: sprint.project },
    { $set: { sprint: sprint._id } }
  );

  res.json({ message: 'Issues assigned to sprint' });
});

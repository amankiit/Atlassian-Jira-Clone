import mongoose from 'mongoose';
import { body, param, query } from 'express-validator';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Issue } from '../models/Issue.js';
import { Sprint } from '../models/Sprint.js';
import { Project } from '../models/Project.js';
import { Comment } from '../models/Comment.js';
import { IssueActivity } from '../models/IssueActivity.js';
import { HttpError } from '../utils/httpError.js';
import { ensureRole, getProjectForUser } from '../utils/projectAccess.js';

const issuePopulate = [
  { path: 'assignee', select: 'name email avatarUrl' },
  { path: 'reporter', select: 'name email avatarUrl' },
  { path: 'sprint', select: 'name status startDate endDate' }
];

const isProjectMember = (project, userId) =>
  project.members.some((member) => {
    const memberId = member.user._id ? member.user._id.toString() : member.user.toString();
    return memberId === userId.toString();
  });

const parseList = (value) => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const normalizeId = (value) => {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value._id) {
    return value._id.toString();
  }

  return value.toString();
};

const comparableValue = (value) => {
  if (value === null || value === undefined) {
    return null;
  }

  if (Array.isArray(value)) {
    return JSON.stringify(value.map((item) => String(item)).sort());
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  const normalized = normalizeId(value);
  if (normalized && normalized !== '[object Object]') {
    return normalized;
  }

  return String(value);
};

const formatDate = (value) => {
  if (!value) {
    return 'none';
  }

  return new Date(value).toISOString().slice(0, 10);
};

const getActorName = (user) => user?.name || user?.email || 'Someone';

export const createIssueValidation = [
  param('id').isMongoId().withMessage('Invalid project id'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('type').optional().isIn(['Story', 'Task', 'Bug', 'Epic', 'Sub-task']).withMessage('Invalid issue type'),
  body('priority').optional().isIn(['Highest', 'High', 'Medium', 'Low', 'Lowest']).withMessage('Invalid priority'),
  body('status').optional().isIn(['To Do', 'In Progress', 'In Review', 'Done']).withMessage('Invalid status'),
  body('assignee').optional({ nullable: true }).custom((value) => value === null || mongoose.Types.ObjectId.isValid(value)).withMessage('Invalid assignee'),
  body('sprint').optional({ nullable: true }).custom((value) => value === null || mongoose.Types.ObjectId.isValid(value)).withMessage('Invalid sprint')
];

export const listIssuesValidation = [
  param('id').isMongoId().withMessage('Invalid project id'),
  query('sprint').optional(),
  query('status').optional(),
  query('search').optional().isString()
];

export const issueIdValidation = [param('issueId').isMongoId().withMessage('Invalid issue id')];

export const updateIssueValidation = [
  ...issueIdValidation,
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('type').optional().isIn(['Story', 'Task', 'Bug', 'Epic', 'Sub-task']).withMessage('Invalid issue type'),
  body('priority').optional().isIn(['Highest', 'High', 'Medium', 'Low', 'Lowest']).withMessage('Invalid priority'),
  body('status').optional().isIn(['To Do', 'In Progress', 'In Review', 'Done']).withMessage('Invalid status'),
  body('assignee').optional({ nullable: true }).custom((value) => value === null || mongoose.Types.ObjectId.isValid(value)).withMessage('Invalid assignee'),
  body('sprint').optional({ nullable: true }).custom((value) => value === null || mongoose.Types.ObjectId.isValid(value)).withMessage('Invalid sprint'),
  body('storyPoints').optional({ nullable: true }).isInt({ min: 0 }).withMessage('Story points must be a positive integer'),
  body('labels').optional(),
  body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid due date')
];

export const commentValidation = [
  ...issueIdValidation,
  body('body').trim().notEmpty().withMessage('Comment body is required')
];

export const createIssue = asyncHandler(async (req, res) => {
  const { project, membership } = await getProjectForUser(req.params.id, req.user._id);
  ensureRole(membership, 'member');

  const {
    title,
    description,
    type = 'Task',
    status = 'To Do',
    priority = 'Medium',
    assignee = null,
    sprint = null,
    storyPoints = null,
    labels = [],
    dueDate = null
  } = req.body;

  if (assignee && !isProjectMember(project, assignee)) {
    throw new HttpError(400, 'Assignee must be a member of this project');
  }

  if (sprint) {
    const sprintDoc = await Sprint.findOne({ _id: sprint, project: project._id });
    if (!sprintDoc) {
      throw new HttpError(400, 'Sprint not found in this project');
    }
  }

  const projectSequence = await Project.findByIdAndUpdate(
    project._id,
    { $inc: { issueSequence: 1 } },
    { new: true }
  );

  const issue = await Issue.create({
    project: project._id,
    key: `${project.key}-${projectSequence.issueSequence}`,
    title,
    description: description || '',
    type,
    status,
    priority,
    assignee,
    reporter: req.user._id,
    sprint,
    storyPoints,
    labels: parseList(labels),
    dueDate
  });

  await IssueActivity.create({
    project: project._id,
    issue: issue._id,
    issueKey: issue.key,
    issueTitle: issue.title,
    actor: req.user._id,
    actionType: 'issue_created',
    toStatus: issue.status,
    changedFields: ['title', 'type', 'status', 'priority', 'assignee', 'sprint', 'storyPoints', 'labels', 'dueDate'],
    details: `${getActorName(req.user)} created ${issue.key} in ${issue.status}`
  });

  const hydrated = await Issue.findById(issue._id).populate(issuePopulate);
  res.status(201).json({ issue: hydrated });
});

export const listIssues = asyncHandler(async (req, res) => {
  const { project } = await getProjectForUser(req.params.id, req.user._id);

  const filter = { project: project._id };

  if (req.query.sprint === 'none') {
    filter.sprint = null;
  } else if (req.query.sprint && mongoose.Types.ObjectId.isValid(req.query.sprint)) {
    filter.sprint = req.query.sprint;
  }

  if (req.query.status) {
    const statuses = parseList(req.query.status);
    if (statuses.length > 0) {
      filter.status = { $in: statuses };
    }
  }

  if (req.query.type) {
    const types = parseList(req.query.type);
    if (types.length > 0) {
      filter.type = { $in: types };
    }
  }

  if (req.query.assignee) {
    filter.assignee = req.query.assignee;
  }

  if (req.query.search) {
    const safe = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    filter.$or = [{ title: regex }, { key: regex }, { description: regex }];
  }

  const issues = await Issue.find(filter)
    .populate(issuePopulate)
    .sort({ updatedAt: -1, createdAt: -1 });

  res.json({ issues });
});

export const getIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.issueId).populate(issuePopulate);

  if (!issue) {
    throw new HttpError(404, 'Issue not found');
  }

  await getProjectForUser(issue.project, req.user._id);

  res.json({ issue });
});

export const updateIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.issueId);

  if (!issue) {
    throw new HttpError(404, 'Issue not found');
  }

  const { project, membership } = await getProjectForUser(issue.project, req.user._id);
  ensureRole(membership, 'member');

  const allowedFields = [
    'title',
    'description',
    'type',
    'status',
    'priority',
    'assignee',
    'sprint',
    'storyPoints',
    'labels',
    'dueDate'
  ];

  const changedFields = [];
  const oldValues = {};
  const newValues = {};
  const actorName = getActorName(req.user);

  for (const field of allowedFields) {
    if (Object.hasOwn(req.body, field)) {
      const currentValue = issue[field];
      if (field === 'labels') {
        const nextLabels = parseList(req.body.labels);

        if (comparableValue(currentValue) !== comparableValue(nextLabels)) {
          changedFields.push(field);
          oldValues[field] = parseList(currentValue || []);
          newValues[field] = nextLabels;
        }

        issue.labels = nextLabels;
      } else {
        const nextValue =
          (field === 'assignee' || field === 'sprint') && (req.body[field] === '' || req.body[field] === undefined)
            ? null
            : req.body[field];

        if (comparableValue(currentValue) !== comparableValue(nextValue)) {
          changedFields.push(field);
          oldValues[field] = currentValue;
          newValues[field] = nextValue;
        }

        issue[field] = nextValue;
      }
    }
  }

  if (issue.assignee && !isProjectMember(project, issue.assignee)) {
    throw new HttpError(400, 'Assignee must be a project member');
  }

  if (issue.sprint) {
    const sprintDoc = await Sprint.findOne({ _id: issue.sprint, project: project._id });
    if (!sprintDoc) {
      throw new HttpError(400, 'Sprint does not belong to this project');
    }
  }

  if (changedFields.length > 0) {
    await issue.save();

    const memberNameById = new Map(
      project.members
        .filter((member) => member?.user)
        .map((member) => {
          const id = normalizeId(member.user);
          const name = member.user?.name || member.user?.email || 'Unknown user';
          return [id, name];
        })
    );

    const sprintIds = new Set();
    if (Object.hasOwn(oldValues, 'sprint') && oldValues.sprint) {
      sprintIds.add(normalizeId(oldValues.sprint));
    }
    if (Object.hasOwn(newValues, 'sprint') && newValues.sprint) {
      sprintIds.add(normalizeId(newValues.sprint));
    }

    const sprintNameById = new Map();
    if (sprintIds.size > 0) {
      const sprintDocs = await Sprint.find({
        _id: { $in: [...sprintIds] },
        project: project._id
      }).select('_id name');

      sprintDocs.forEach((sprintDoc) => {
        sprintNameById.set(sprintDoc._id.toString(), sprintDoc.name);
      });
    }

    const valueToText = (field, value) => {
      if (field === 'assignee') {
        if (!value) {
          return 'Unassigned';
        }
        return memberNameById.get(normalizeId(value)) || 'Unknown user';
      }

      if (field === 'sprint') {
        if (!value) {
          return 'Backlog';
        }
        return sprintNameById.get(normalizeId(value)) || 'Sprint';
      }

      if (field === 'labels') {
        const labels = parseList(value || []);
        return labels.length > 0 ? labels.join(', ') : 'none';
      }

      if (field === 'dueDate') {
        return formatDate(value);
      }

      if (field === 'storyPoints') {
        return value === null || value === undefined || value === '' ? 'none' : String(value);
      }

      if (field === 'description') {
        return value ? 'updated' : 'cleared';
      }

      if (value === null || value === undefined || value === '') {
        return 'none';
      }

      return String(value);
    };

    const detailsByField = changedFields.map((field) => {
      if (field === 'title') {
        return 'title updated';
      }

      if (field === 'description') {
        return 'description updated';
      }

      return `${field}: ${valueToText(field, oldValues[field])} -> ${valueToText(field, newValues[field])}`;
    });

    const statusChanged = changedFields.includes('status');
    const fromStatus = statusChanged ? oldValues.status : null;
    const toStatus = statusChanged ? newValues.status : null;

    let details = `${actorName} updated ${issue.key}`;
    if (statusChanged) {
      details = `${actorName} moved ${issue.key} from ${fromStatus} to ${toStatus}`;
      const nonStatusChanges = detailsByField.filter((item) => !item.startsWith('status:'));
      if (nonStatusChanges.length > 0) {
        details = `${details}; ${nonStatusChanges.join('; ')}`;
      }
    } else if (detailsByField.length > 0) {
      details = `${details}: ${detailsByField.join('; ')}`;
    }

    await IssueActivity.create({
      project: issue.project,
      issue: issue._id,
      issueKey: issue.key,
      issueTitle: issue.title,
      actor: req.user._id,
      actionType: statusChanged ? 'status_changed' : 'issue_updated',
      fromStatus,
      toStatus,
      changedFields,
      details
    });
  }

  const hydrated = await Issue.findById(issue._id).populate(issuePopulate);
  res.json({ issue: hydrated });
});

export const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.issueId);
  if (!issue) {
    throw new HttpError(404, 'Issue not found');
  }

  const { membership } = await getProjectForUser(issue.project, req.user._id);
  ensureRole(membership, 'member');

  await IssueActivity.create({
    project: issue.project,
    issue: issue._id,
    issueKey: issue.key,
    issueTitle: issue.title,
    actor: req.user._id,
    actionType: 'issue_deleted',
    changedFields: [],
    details: `${getActorName(req.user)} deleted ${issue.key}`
  });

  await Comment.deleteMany({ issue: issue._id });
  await issue.deleteOne();

  res.json({ message: 'Issue deleted' });
});

export const listIssueComments = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.issueId);

  if (!issue) {
    throw new HttpError(404, 'Issue not found');
  }

  await getProjectForUser(issue.project, req.user._id);

  const comments = await Comment.find({ issue: issue._id })
    .populate('author', 'name email avatarUrl')
    .sort({ createdAt: 1 });

  res.json({ comments });
});

export const addIssueComment = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.issueId);

  if (!issue) {
    throw new HttpError(404, 'Issue not found');
  }

  await getProjectForUser(issue.project, req.user._id);

  const comment = await Comment.create({
    issue: issue._id,
    project: issue.project,
    author: req.user._id,
    body: req.body.body
  });

  issue.commentsCount += 1;
  await issue.save();

  const cleanBody = req.body.body.trim().replace(/\s+/g, ' ');
  const snippet = cleanBody.length > 100 ? `${cleanBody.slice(0, 100)}...` : cleanBody;

  await IssueActivity.create({
    project: issue.project,
    issue: issue._id,
    issueKey: issue.key,
    issueTitle: issue.title,
    actor: req.user._id,
    actionType: 'comment_added',
    changedFields: ['comment'],
    details: `${getActorName(req.user)} commented on ${issue.key}: "${snippet}"`
  });

  const hydrated = await Comment.findById(comment._id).populate('author', 'name email avatarUrl');
  res.status(201).json({ comment: hydrated });
});

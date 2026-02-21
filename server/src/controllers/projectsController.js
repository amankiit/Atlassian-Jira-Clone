import { body, param, query } from 'express-validator';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { Issue } from '../models/Issue.js';
import { Sprint } from '../models/Sprint.js';
import { IssueActivity } from '../models/IssueActivity.js';
import { HttpError } from '../utils/httpError.js';
import { ensureRole, getMembership, getProjectForUser } from '../utils/projectAccess.js';

const projectSummary = async (projectId) => {
  const [issueStatusCounts, totalIssues, activeSprint] = await Promise.all([
    Issue.aggregate([
      { $match: { project: projectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Issue.countDocuments({ project: projectId }),
    Sprint.findOne({ project: projectId, status: 'active' }).sort({ createdAt: -1 })
  ]);

  const statusMap = issueStatusCounts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return {
    totalIssues,
    statusCounts: {
      'To Do': statusMap['To Do'] || 0,
      'In Progress': statusMap['In Progress'] || 0,
      'In Review': statusMap['In Review'] || 0,
      Done: statusMap.Done || 0
    },
    activeSprint
  };
};

export const createProjectValidation = [
  body('name').trim().notEmpty().withMessage('Project name is required'),
  body('key')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z][A-Z0-9]{1,9}$/)
    .withMessage('Project key must be 2-10 uppercase letters/numbers and start with a letter'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description too long')
];

export const addMemberValidation = [
  param('id').isMongoId().withMessage('Invalid project id'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('role').optional().isIn(['admin', 'member', 'viewer']).withMessage('Invalid role')
];

export const projectIdValidation = [param('id').isMongoId().withMessage('Invalid project id')];
export const removeMemberValidation = [
  ...projectIdValidation,
  param('userId').isMongoId().withMessage('Invalid user id')
];
export const activityValidation = [
  ...projectIdValidation,
  query('limit').optional().isInt({ min: 1, max: 300 }).withMessage('limit must be between 1 and 300')
];

export const listProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ 'members.user': req.user._id })
    .populate('lead', 'name email avatarUrl')
    .populate('members.user', 'name email avatarUrl')
    .sort({ updatedAt: -1 });

  res.json({ projects });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, key, description } = req.body;

  const existing = await Project.findOne({ key: key.toUpperCase() });
  if (existing) {
    throw new HttpError(409, 'Project key already exists');
  }

  const project = await Project.create({
    name,
    key: key.toUpperCase(),
    description: description || '',
    lead: req.user._id,
    members: [{ user: req.user._id, role: 'admin' }]
  });

  const hydrated = await Project.findById(project._id)
    .populate('lead', 'name email avatarUrl')
    .populate('members.user', 'name email avatarUrl');

  res.status(201).json({ project: hydrated });
});

export const getProject = asyncHandler(async (req, res) => {
  const { project } = await getProjectForUser(req.params.id, req.user._id);
  const summary = await projectSummary(project._id);

  res.json({ project, summary });
});

export const listProjectActivity = asyncHandler(async (req, res) => {
  const { project } = await getProjectForUser(req.params.id, req.user._id);
  const limit = req.query.limit ? Number(req.query.limit) : 120;

  const activities = await IssueActivity.find({ project: project._id })
    .populate('actor', 'name email avatarUrl')
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json({ activities });
});

export const addMember = asyncHandler(async (req, res) => {
  const { project, membership } = await getProjectForUser(req.params.id, req.user._id);
  ensureRole(membership, 'admin');

  const { email } = req.body;
  const role = req.body.role || 'member';

  const user = await User.findOne({ email });
  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  const existing = getMembership(project, user._id);
  if (existing) {
    existing.role = role;
  } else {
    project.members.push({ user: user._id, role });
  }

  await project.save();

  const refreshed = await Project.findById(project._id)
    .populate('lead', 'name email avatarUrl')
    .populate('members.user', 'name email avatarUrl');

  res.json({ project: refreshed });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { project, membership } = await getProjectForUser(req.params.id, req.user._id);
  ensureRole(membership, 'admin');

  const memberUserId = req.params.userId;
  const leadId = project.lead._id ? project.lead._id.toString() : project.lead.toString();

  if (leadId === memberUserId) {
    throw new HttpError(400, 'Cannot remove project lead');
  }

  project.members = project.members.filter((member) => {
    const memberId = member.user._id ? member.user._id.toString() : member.user.toString();
    return memberId !== memberUserId;
  });
  await project.save();

  const refreshed = await Project.findById(project._id)
    .populate('lead', 'name email avatarUrl')
    .populate('members.user', 'name email avatarUrl');

  res.json({ project: refreshed });
});

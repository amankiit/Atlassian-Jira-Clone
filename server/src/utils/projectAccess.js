import { Project } from '../models/Project.js';
import { HttpError } from './httpError.js';

const roleWeight = {
  viewer: 1,
  member: 2,
  admin: 3
};

const normalizeId = (value) => {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value._id) {
    return value._id.toString();
  }

  return value.toString();
};

export const getMembership = (project, userId) =>
  project.members.find((member) => normalizeId(member.user) === normalizeId(userId)) || null;

export const getProjectForUser = async (projectId, userId) => {
  const project = await Project.findById(projectId)
    .populate('lead', 'name email avatarUrl')
    .populate('members.user', 'name email avatarUrl');

  if (!project) {
    throw new HttpError(404, 'Project not found');
  }

  const membership = getMembership(project, userId);

  if (!membership) {
    throw new HttpError(403, 'You do not have access to this project');
  }

  return { project, membership };
};

export const ensureRole = (membership, minimumRole) => {
  if (roleWeight[membership.role] < roleWeight[minimumRole]) {
    throw new HttpError(403, 'You do not have permission for this action');
  }
};

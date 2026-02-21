import { http } from './http';

export const authApi = {
  register: (payload) => http.post('/auth/register', payload),
  login: (payload) => http.post('/auth/login', payload),
  me: () => http.get('/auth/me')
};

export const projectApi = {
  list: () => http.get('/projects'),
  create: (payload) => http.post('/projects', payload),
  get: (projectId) => http.get(`/projects/${projectId}`),
  addMember: (projectId, payload) => http.post(`/projects/${projectId}/members`, payload),
  removeMember: (projectId, userId) => http.delete(`/projects/${projectId}/members/${userId}`),
  listActivity: (projectId, params = {}) => http.get(`/projects/${projectId}/activity`, { params }),
  listIssues: (projectId, params = {}) => http.get(`/projects/${projectId}/issues`, { params }),
  createIssue: (projectId, payload) => http.post(`/projects/${projectId}/issues`, payload),
  listSprints: (projectId) => http.get(`/projects/${projectId}/sprints`),
  createSprint: (projectId, payload) => http.post(`/projects/${projectId}/sprints`, payload)
};

export const issueApi = {
  get: (issueId) => http.get(`/issues/${issueId}`),
  update: (issueId, payload) => http.patch(`/issues/${issueId}`, payload),
  delete: (issueId) => http.delete(`/issues/${issueId}`),
  listComments: (issueId) => http.get(`/issues/${issueId}/comments`),
  addComment: (issueId, payload) => http.post(`/issues/${issueId}/comments`, payload)
};

export const sprintApi = {
  update: (sprintId, payload) => http.patch(`/sprints/${sprintId}`, payload),
  start: (sprintId) => http.patch(`/sprints/${sprintId}/start`),
  complete: (sprintId, payload = {}) => http.patch(`/sprints/${sprintId}/complete`, payload),
  assignIssues: (sprintId, issueIds) => http.post(`/sprints/${sprintId}/issues`, { issueIds })
};

export const userApi = {
  search: (q = '') => http.get('/users/search', { params: { q } })
};

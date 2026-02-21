import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { Sprint } from '../models/Sprint.js';
import { Issue } from '../models/Issue.js';
import { Comment } from '../models/Comment.js';
import { IssueActivity } from '../models/IssueActivity.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jira_clone';

const seed = async () => {
  await connectDatabase(MONGODB_URI);

  await Promise.all([
    IssueActivity.deleteMany({}),
    Comment.deleteMany({}),
    Issue.deleteMany({}),
    Sprint.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({})
  ]);

  const password = await bcrypt.hash('password123', 12);

  const [aman, sara, john] = await User.create([
    { name: 'Aman Raj', email: 'aman@example.com', password },
    { name: 'Sara Lee', email: 'sara@example.com', password },
    { name: 'John Kim', email: 'john@example.com', password }
  ]);

  const project = await Project.create({
    name: 'Jira Clone Platform',
    key: 'JIRA',
    description: 'Core project management workspace',
    lead: aman._id,
    members: [
      { user: aman._id, role: 'admin' },
      { user: sara._id, role: 'member' },
      { user: john._id, role: 'member' }
    ],
    issueSequence: 4
  });

  const sprint = await Sprint.create({
    project: project._id,
    name: 'Sprint 1',
    goal: 'Ship foundational board workflow',
    status: 'active',
    startDate: new Date()
  });

  const issues = await Issue.create([
    {
      project: project._id,
      key: 'JIRA-1',
      title: 'Implement authentication with JWT',
      description: 'Register, login, and persist session in frontend.',
      type: 'Story',
      status: 'In Progress',
      priority: 'High',
      reporter: aman._id,
      assignee: sara._id,
      sprint: sprint._id,
      storyPoints: 5,
      labels: ['auth']
    },
    {
      project: project._id,
      key: 'JIRA-2',
      title: 'Build issue board drag and drop',
      description: 'Allow moving cards across status columns.',
      type: 'Task',
      status: 'To Do',
      priority: 'High',
      reporter: aman._id,
      assignee: john._id,
      sprint: sprint._id,
      storyPoints: 8,
      labels: ['board', 'ui']
    },
    {
      project: project._id,
      key: 'JIRA-3',
      title: 'Wire backlog sprint creation',
      description: 'Create sprints and move issues into sprint buckets.',
      type: 'Task',
      status: 'In Review',
      priority: 'Medium',
      reporter: sara._id,
      assignee: aman._id,
      sprint: sprint._id,
      storyPoints: 3,
      labels: ['backlog']
    },
    {
      project: project._id,
      key: 'JIRA-4',
      title: 'Fix stale issue fetch on project switch',
      description: 'Board should refresh when project changes.',
      type: 'Bug',
      status: 'Done',
      priority: 'Low',
      reporter: john._id,
      assignee: john._id,
      sprint: null,
      storyPoints: 2,
      labels: ['bugfix']
    }
  ]);

  await Comment.create({
    issue: issues[0]._id,
    project: project._id,
    author: aman._id,
    body: 'Please prioritize this for today.'
  });

  await Issue.findByIdAndUpdate(issues[0]._id, { commentsCount: 1 });

  await IssueActivity.create([
    {
      project: project._id,
      issue: issues[0]._id,
      issueKey: issues[0].key,
      issueTitle: issues[0].title,
      actor: aman._id,
      actionType: 'issue_created',
      toStatus: issues[0].status,
      changedFields: ['title', 'type', 'status'],
      details: 'Aman Raj created JIRA-1 in In Progress'
    },
    {
      project: project._id,
      issue: issues[1]._id,
      issueKey: issues[1].key,
      issueTitle: issues[1].title,
      actor: aman._id,
      actionType: 'issue_created',
      toStatus: issues[1].status,
      changedFields: ['title', 'type', 'status'],
      details: 'Aman Raj created JIRA-2 in To Do'
    },
    {
      project: project._id,
      issue: issues[2]._id,
      issueKey: issues[2].key,
      issueTitle: issues[2].title,
      actor: sara._id,
      actionType: 'issue_created',
      toStatus: issues[2].status,
      changedFields: ['title', 'type', 'status'],
      details: 'Sara Lee created JIRA-3 in In Review'
    },
    {
      project: project._id,
      issue: issues[0]._id,
      issueKey: issues[0].key,
      issueTitle: issues[0].title,
      actor: aman._id,
      actionType: 'comment_added',
      changedFields: ['comment'],
      details: 'Aman Raj commented on JIRA-1: \"Please prioritize this for today.\"'
    }
  ]);

  console.log('Seed complete');
  console.log('Users:');
  console.log('  aman@example.com / password123');
  console.log('  sara@example.com / password123');
  console.log('  john@example.com / password123');

  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  console.error(
    'Seed failed. Ensure MongoDB is running and MONGODB_URI in server/.env is reachable.'
  );
  process.exit(1);
});

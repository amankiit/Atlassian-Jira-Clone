# Jira Clone (MERN)

A Jira-style project management application built with MongoDB, Express, React, and Node.js.

## Features Implemented

- Authentication: register, login, JWT session
- Projects: create, list, open project workspace
- Members and roles: admin/member/viewer
- Issues: create, edit, delete, comments, story points, labels, assignee, priority, type
- Issue keys in Jira style (`PROJECTKEY-1`, `PROJECTKEY-2`, ...)
- Board view: status columns and drag/drop issue movement
- Backlog view: sprint buckets, backlog bucket, drag/drop between sprint/backlog
- Sprint lifecycle: create, start, complete (move incomplete issues to backlog)
- Project settings: add/remove members
- Jira-inspired UI shell with top nav + left sidebar

## Tech Stack

- Backend: Node.js, Express, Mongoose, JWT, bcrypt
- Frontend: React (Vite), React Router, Axios
- Database: MongoDB

## Project Structure

- `server/` Express API + Mongo models
- `client/` React app

## Setup

1. Copy env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

2. Install dependencies:

```bash
npm install
```

3. Start MongoDB locally and run seed data:

```bash
npm run seed --workspace server
```

Seed users:

- `aman@example.com` / `password123`
- `sara@example.com` / `password123`
- `john@example.com` / `password123`

4. Run backend and frontend in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

- API: `http://localhost:5000`
- UI: `http://localhost:5173`

## API Highlights

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id/issues`
- `POST /api/projects/:id/issues`
- `PATCH /api/issues/:issueId`
- `GET /api/projects/:id/sprints`
- `POST /api/projects/:id/sprints`
- `PATCH /api/sprints/:sprintId/start`
- `PATCH /api/sprints/:sprintId/complete`

## Notes

This implementation focuses on core Jira software workflows in a single-repo MERN app. Full Atlassian Jira parity (all enterprise modules, advanced workflow engine, automation rules, audit/reporting suites, app marketplace integrations, and scale/performance characteristics) is far beyond a single starter codebase, but the architecture here is designed to be extended incrementally.

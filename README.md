# Task Harbor

Task Harbor is a full-stack team task manager built for small product teams that need project rooms, role-based access, task assignment, and a clean dashboard for delivery tracking.

## What it includes

- Authentication with signup, login, logout, and cookie-based sessions
- Project creation with project-level roles: `ADMIN` and `MEMBER`
- Team management by adding existing users to projects
- Task creation, assignment, deadline tracking, and status updates
- Personal dashboard with open tasks, completed tasks, overdue count, and upcoming work
- SQLite + Prisma data layer with relational modeling and migrations
- Railway-ready deployment using a single Node service

## Tech stack

- Frontend: React + Vite + TypeScript
- Backend: Express + TypeScript
- Database: SQLite with Prisma ORM
- Auth: JWT stored in an HTTP-only cookie

## Project structure

```text
client/        React app
server/        Express API
prisma/        Prisma schema, migration, seed
railway.toml   Railway deployment config
```

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create an env file:

   ```bash
   copy .env.example .env
   ```

3. Create the database and Prisma client:

   ```bash
   npm run db:push
   ```

4. Optional demo data:

   ```bash
   npm run db:seed
   ```

5. Start development:

   ```bash
   npm run dev
   ```

6. Open:

   - Frontend: `http://localhost:5173`
   - API: `http://localhost:4000`

## Demo accounts

If you seed the database, these accounts are available:

- `admin@demo.local` / `password123`
- `member@demo.local` / `password123`

## Railway deployment

This app is set up to run as one Railway service.

### Recommended setup

1. Push the repo to GitHub.
2. Create a new Railway project from the repo.
3. Add a **Volume** and mount it at `/data`.
4. Set environment variables:

   - `JWT_SECRET` = any strong secret
   - `CLIENT_ORIGIN` = your Railway public URL
   - `DATABASE_URL` = `file:/data/task-harbor.db`

5. Deploy.

The included `railway.toml` runs:

- build: `npm run build`
- start: `npx prisma migrate deploy && npm run start`

## Core API routes

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:projectId`
- `POST /api/projects/:projectId/members`
- `POST /api/projects/:projectId/tasks`
- `PATCH /api/tasks/:taskId/status`

## RBAC rules

- `ADMIN`
  - Create projects
  - Add team members
  - Create and assign tasks
  - Update any task status in that project

- `MEMBER`
  - View projects they belong to
  - Update status only for tasks assigned to them

## Submission checklist

- Live Railway URL
- GitHub repository
- README
- 2–5 minute demo video

## Suggested demo flow

1. Sign up as admin
2. Create a project
3. Add another user by email
4. Create tasks and assign them
5. Switch to the member account
6. Update task status and show dashboard changes


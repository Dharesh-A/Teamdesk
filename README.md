# TeamDesk

A lightweight issue tracker for small teams, inspired by Jira/Linear but
scoped down: a Kanban board, search and filtering, and per-issue comments.

## Status

This is a work in progress, not a finished product. It was built primarily
as a trial of [Concord MCP](https://github.com/get-concord-ai/concord-mcp),
to see how it coordinates multiple AI coding agents on a real codebase. The
core features work and are tested, but the UI is basic and functional rather
than polished, and some planned features (authentication, multiple projects,
roles) haven't been built yet.

## Features

- Create, view, and update issues (title, description, status, priority, assignee)
- Kanban board: To Do / In Progress / In Review / Done
- Search by title/description, filter by status and assignee
- Comments on each issue
- Seeded with 3 users and sample data, no login in this version

## Tech stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (REST API)
- **Database:** PostgreSQL (hosted on Neon), via Drizzle ORM
- **Testing:** Vitest, 15 tests covering the API routes
- **CI:** GitHub Actions (lint, build, test on every push)

## Architecture

Four tables: `users`, `projects`, `issues`, `comments`. Issues reference a
project and an optional assignee; comments reference an issue and an author.

API routes:
```
GET    /api/issues                    list issues (supports ?status, ?assigneeId, ?q)
POST   /api/issues                    create an issue
GET    /api/issues/:id                get one issue
PATCH  /api/issues/:id                partially update an issue
DELETE /api/issues/:id                delete an issue
GET    /api/issues/:id/comments       list comments on an issue
POST   /api/issues/:id/comments       add a comment
```

## Running locally

```bash
npm install

# Create a .env file with:
# DATABASE_URL="your-postgres-connection-string"

npm run db:migrate
npm run db:seed
npm run dev
```

Visit `http://localhost:3000`.

## Running tests

```bash
npm test
```

## How this was built

The app was scaffolded manually, then feature work was split between two AI
coding agents (Google's Antigravity and OpenAI's Codex), coordinated through
Concord MCP, which lets multiple agents claim files, avoid overlapping edits,
and hand off work with a recorded audit trail. Every change was reviewed and
tested before being committed. See `CONCORD_NOTES.md` for notes on using
Concord specifically.

## Known limitations

- No authentication; users are seeded, not signed up or logged in
- Single project only, no multi-project support or invites
- No roles/permissions
- No drag-and-drop on the board
- Not yet deployed to a public URL
# Task Board — COP290 Assignment 2

A full-stack Jira-inspired project management app built with React + TypeScript (frontend) and Express + Prisma (backend).


## Tech Stack

| | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, React Router |
| **Backend** | Node.js, Express 5, TypeScript |
| **Database** | PostgreSQL, Prisma ORM |
| **Auth** | JWT (access + refresh tokens), bcrypt, HTTP-only cookies |
| **Testing** | Jest, ts-jest |


## Project Structure

```
Task_Board/
├── frontend/src/
│   ├── components/    # KanbanBoard, IssueModal, CommentSection, NotificationCenter, ...
│   ├── context/       # GlobalContext (AuthProvider, global state)
│   ├── pages/         # Login, Register, Dashboard, ProjectView, Profile
│   └── utils/         # fetchWithAuth, renderRichText
└── backend/src/
    ├── auth/           # register, login, refresh, logout
    ├── boards/         # board CRUD
    ├── columns/        # column CRUD + reorder
    ├── issues/         # issue CRUD, move, assign, subtasks, audit
    ├── comments/       # comment CRUD + @mention notifications
    ├── notifications/  # in-app notification center
    ├── projects/       # project + member management
    ├── users/          # user profile
    ├── middleware/     # requireAuth, requireProjectRole, checkNotArchived
    └── tests/          # Jest unit tests
```

## Setup & Installation

### Prerequisites
- Node.js >= 18
- PostgreSQL running locally

### 1. Clone

```bash
git clone https://github.com/Rujut/Task_Board.git
cd Task_Board
```

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/task_board"
JWT_ACCESS_SECRET="your_access_secret"
JWT_REFRESH_SECRET="your_refresh_secret"
NODE_ENV="development"
```

```bash
npx prisma migrate dev
npx prisma generate
npm run dev          # runs on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev          # runs on http://localhost:5173
```

---

## Running Tests

```bash
cd backend
npm test
```

Individual test files:
```bash
npx jest src/tests/Auth.test.ts
npx jest src/tests/Issues.test.ts
npx jest src/tests/Middleware.test.ts
npx jest src/tests/Comments.test.ts
npx jest src/tests/Projects.test.ts
```

---

## API Reference

Base URL: `http://localhost:5000`

Protected routes require `Authorization: Bearer <token>` or `access_token` cookie.

### Auth
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register `{ name, email("user@example.com"), password(atleast 8 characters) }` |
| POST | `/auth/login` | Public | Login — `{ "email": "user@example.com", "password": "yourpassword" }` |
| POST | `/auth/refresh` | Public | Rotate tokens via refresh cookie |
| POST | `/auth/logout` | Public | Invalidate refresh token |
| GET | `/auth/me` | ✓ | Current user |

### Users
| Method | Route | Description |
|---|---|---|
| GET | `/users/me` | Get profile |
| PATCH | `/users/me` | Update `{ name, avatarUrl }` |

### Projects
| Method | Route | Role | Description |
|---|---|---|---|
| GET | `/projects` | Any | List accessible projects |
| GET | `/projects/:id` | Any | Get project |
| POST | `/projects` | Global Admin | Create `{ name, description }` |
| PATCH | `/projects/:id` | Project Admin | Update name/description |
| PATCH | `/projects/:id/archive` | Project Admin | Archive |
| PATCH | `/projects/:id/unarchive` | Project Admin | Reactivate |

### Members
| Method | Route | Role | Description |
|---|---|---|---|
| GET | `/projects/:projectId/members` | Any | List members |
| POST | `/projects/:projectId/members` | Project Admin | Add `{ email, role }` |
| PATCH | `/projects/:projectId/members/:userId` | Project Admin | Update role |
| DELETE | `/projects/:projectId/members/:userId` | Project Admin | Remove |

Roles: `PROJECT_ADMIN` · `MEMBER` · `VIEWER`

### Boards & Columns
| Method | Route | Role | Description |
|---|---|---|---|
| GET | `/boards/:projectId` | Any | List boards |
| POST | `/boards` | Project Admin | Create `{ projectId, name }` |
| PATCH | `/boards/:id` | Project Admin | Rename |
| DELETE | `/boards/:id` | Project Admin | Delete |
| GET | `/columns?boardId=` | Any | List columns |
| POST | `/columns` | Project Admin | Create `{ name, boardId, wipLimit? }` |
| PATCH | `/columns/reorder` | Project Admin | Reorder `{ columns: [{id, position}] }` |
| PATCH | `/columns/:id` | Project Admin | Update name/wipLimit |
| DELETE | `/columns/:id` | Project Admin | Delete |

### Issues
| Method | Route | Role | Description |
|---|---|---|---|
| GET | `/issues?columnId=` | Any | List by column |
| GET | `/issues/my-tasks?projectId=` | Any | Assigned to me |
| GET | `/issues/:id` | Any | Get issue |
| GET | `/issues/:id/subtasks` | Any | Get subtasks |
| GET | `/issues/:issueId/audit` | Any | Audit log |
| POST | `/issues` | Member | Create `{ title, columnId, type?, description? }` |
| PATCH | `/issues/:id` | Member | Update fields |
| PATCH | `/issues/:id/move` | Member | Move `{ columnId }` |
| PATCH | `/issues/:id/assign` | Member | Assign `{ assigneeId }` |
| POST | `/issues/:id/subtask` | Member | Add subtask `{ title, columnId }` |
| DELETE | `/issues/:id` | Project Admin | Delete |

Types: `STORY` · `TASK` · `BUG` — Priority: `LOW` · `MEDIUM` · `HIGH` · `CRITICAL`

### Comments
| Method | Route | Description |
|---|---|---|
| GET | `/comments?issueId=` | List comments |
| POST | `/comments` | Create `{ content, issueId }` |
| PATCH | `/comments/:id` | Edit own comment |
| DELETE | `/comments/:id` | Delete own comment |

Rich text: `**bold**` `*italic*` `` `code` `` `[text](url)` `- list` `@mention`

### Notifications
| Method | Route | Description |
|---|---|---|
| GET | `/notifications` | Get all for current user |
| PATCH | `/notifications/:id/read` | Mark one read |
| PATCH | `/notifications/read-all` | Mark all read |

---

## Role-Based Access Control

| Role | Level | Permissions |
|---|---|---|
| `GLOBAL_ADMIN` | Global | Create projects, manage all users, bypasses all project checks |
| `PROJECT_ADMIN` | Project | Full project access, manage members, modify workflows |
| `MEMBER` | Project | Create/edit issues, post comments, move tasks |
| `VIEWER` | Project | Read-only |

---

## Key Design Decisions

- **JWT rotation** — refresh tokens are hashed in DB and rotated on every use; reuse detection wipes all tokens for the user
- **WIP limits** — enforced server-side in `createIssue` and `moveIssue`; returns 400 when exceeded
- **Adjacent-only moves** — issues can only move one column at a time to enforce workflow order
- **Story status sync** — a Story's status auto-derives from its children after every child update
- **Audit trail** — all status changes, assignee changes, and comment events logged to `AuditLog`
- **Notification dedup** — identical notifications within 5 seconds are silently skipped
- **Archived guard** — `checkNotArchived` middleware blocks all writes on archived projects

---

## GitHub

[https://github.com/Rujut/Task_Board](https://github.com/Rujut/Task_Board)
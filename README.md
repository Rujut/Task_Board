# Task Board — COP290 Assignment 2

A Kanban-style project management application inspired by Jira, built with a Node.js/Express/Prisma backend and a React/Vite frontend.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Authentication Flow](#authentication-flow)
- [Database Schema](#database-schema)
- [Testing with curl](#testing-with-curl)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Language | TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Auth | JWT (Access + Refresh Tokens via HTTP-only cookies) |
| Password Hashing | bcrypt |
| Frontend | React + Vite + TypeScript |

---

## Project Structure

```
Task_Board/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── auth/
│       │   ├── auth.controller.ts
│       │   ├── auth.router.ts
│       │   └── auth.service.ts
│       ├── projects/
│       │   ├── project.controller.ts
│       │   ├── project.router.ts
│       │   └── project.service.ts
│       ├── boards/
│       │   ├── board.controller.ts
│       │   ├── board.router.ts
│       │   └── board.service.ts
│       ├── columns/
│       │   ├── column.controller.ts
│       │   ├── column.router.ts
│       │   └── column.service.ts
│       ├── tasks/
│       │   ├── task.controller.ts
│       │   ├── task.router.ts
│       │   └── task.service.ts
│       ├── middleware/
│       │   ├── requireAuth.ts
│       │   └── requireProjectRole.ts
│       ├── config/
│       │   ├── prisma.ts
│       │   └── env.ts
│       ├── utils/
│       │   ├── jwt.utils.ts
│       │   ├── password.utils.ts
│       │   └── errors.ts
│       └── types/
│           └── auth.types.ts
└── frontend/
    └── src/
        ├── components/
        │   ├── BoardColumn.tsx
        │   ├── KanbanBoard.tsx
        │   ├── IssueCard.tsx
        │   ├── IssueModal.tsx
        │   ├── CommentSection.tsx
        │   ├── NotificationCenter.tsx
        │   └── ProtectedRoute.tsx
        ├── pages/
        │   ├── Dashboard.tsx
        │   ├── Login.tsx
        │   ├── Register.tsx
        │   ├── Profile.tsx
        │   └── ProjectView.tsx
        ├── context/
        │   └── GlobalContext.tsx
        └── utils/
            ├── fetchWithAuth.ts
            └── renderRichText.ts
```

---

## Setup Instructions

### Prerequisites

- Node.js v18+
- PostgreSQL (running locally or via a cloud provider)
- npm

---

### 1. Clone the Repository

```bash
git clone <your-repo-link>
cd Task_Board
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory (see [Environment Variables](#environment-variables) below).

Run database migrations and generate the Prisma client:

```bash
npx prisma migrate dev
npx prisma generate
```

Start the development server:

```bash
npm run dev
```

Backend runs at: `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## Environment Variables

Create `backend/.env` with the following keys:

```env
# PostgreSQL connection string
DATABASE_URL=postgresql://username:password@localhost:5432/taskboard

# JWT secrets — use long random strings in production
JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here

# Token expiry
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
```

> **Important:** The `.env` file is listed in `.gitignore` and must never be committed to the repository. Each developer should create their own local copy.

> **Note:** If your PostgreSQL password contains special characters (e.g. `@`, `#`), percent-encode them in the `DATABASE_URL` (e.g. `@` → `%40`).

---

## API Documentation

All protected routes (marked 🔒) require authentication via **HTTP-only cookies**.
The session cookie is set automatically on login and sent with every subsequent request.
No manual `Authorization` header is needed.

Base URL: `http://localhost:5000`

---

### 🔐 Auth

#### Register
```
POST /auth/register
```
**Body:**
```json
{
  "name": "Rujut",
  "email": "rujut@test.com",
  "password": "12345678"
}
```
**Response `201`:**
```json
{
  "message": "User registered successfully",
  "user": { "id": "...", "name": "Rujut", "email": "rujut@test.com" }
}
```

---

#### Login
```
POST /auth/login
```
**Body:**
```json
{
  "email": "rujut@test.com",
  "password": "12345678"
}
```
**Response `200`:**
```json
{
  "message": "Login successful",
  "user": { "id": "...", "name": "Rujut", "email": "rujut@test.com" }
}
```
> Session cookie is set automatically in the response. No token handling required on the client.

---

#### Logout
```
POST /auth/logout
```
Clears the HTTP-only session cookie.

**Response `200`:**
```json
{ "message": "Logged out successfully" }
```

---

#### Get Current User
```
GET /auth/me
```
🔒 Protected

**Response `200`:**
```json
{
  "id": "...",
  "name": "Rujut",
  "email": "rujut@test.com",
  "role": "USER"
}
```

---

### 📁 Projects

#### Create Project
```
POST /projects
```
🔒 Protected

**Body:**
```json
{ "name": "My Project" }
```
**Response `201`:**
```json
{
  "id": "...",
  "name": "My Project",
  "ownerId": "...",
  "createdAt": "..."
}
```

---

#### Get All Projects
```
GET /projects
```
🔒 Protected

**Response `200`:**
```json
[
  { "id": "...", "name": "My Project", "ownerId": "...", "createdAt": "..." }
]
```

---

#### Update Project
```
PUT /projects/:projectId
```
🔒 Protected

**Body:**
```json
{ "name": "Updated Project Name" }
```
**Response `200`:**
```json
{ "id": "...", "name": "Updated Project Name" }
```

---

#### Archive Project
```
DELETE /projects/:projectId
```
🔒 Protected

**Response `200`:**
```json
{ "message": "Project archived successfully" }
```

---

### 📋 Boards

#### Create Board
```
POST /boards
```
🔒 Protected

**Body:**
```json
{
  "name": "Main Board",
  "projectId": "<project_id>"
}
```
**Response `201`:**
```json
{
  "id": "...",
  "name": "Main Board",
  "projectId": "..."
}
```

---

#### Get Boards by Project
```
GET /boards/:projectId
```
🔒 Protected

**Response `200`:**
```json
[
  { "id": "...", "name": "Main Board", "projectId": "..." }
]
```

---

### 🗂 Columns

#### Create Column
```
POST /columns
```
🔒 Protected

**Body:**
```json
{
  "name": "To Do",
  "boardId": "<board_id>"
}
```
**Response `201`:**
```json
{
  "id": "...",
  "name": "To Do",
  "boardId": "...",
  "order": 0
}
```

---

#### Get Columns by Board
```
GET /columns/:boardId
```
🔒 Protected

**Response `200`:**
```json
[
  { "id": "...", "name": "To Do", "order": 0 },
  { "id": "...", "name": "In Progress", "order": 1 },
  { "id": "...", "name": "Done", "order": 2 }
]
```

---

### ✅ Tasks

#### Create Task
```
POST /tasks
```
🔒 Protected

**Body:**
```json
{
  "title": "Fix login bug",
  "description": "JWT not being set correctly",
  "columnId": "<column_id>",
  "boardId": "<board_id>"
}
```
**Response `201`:**
```json
{
  "id": "...",
  "title": "Fix login bug",
  "columnId": "...",
  "order": 0
}
```

---

#### Get Tasks by Board
```
GET /tasks/:boardId
```
🔒 Protected

**Response `200`:**
```json
[
  {
    "id": "...",
    "title": "Fix login bug",
    "columnId": "...",
    "order": 0,
    "comments": []
  }
]
```

---

#### Move Task (change column)
```
PATCH /tasks/:taskId/move
```
🔒 Protected

**Body:**
```json
{
  "columnId": "<new_column_id>",
  "order": 1
}
```
**Response `200`:**
```json
{ "id": "...", "columnId": "<new_column_id>", "order": 1 }
```

---

#### Delete Task
```
DELETE /tasks/:taskId
```
🔒 Protected

**Response `200`:**
```json
{ "message": "Task deleted" }
```

---

### 💬 Comments

#### Add Comment
```
POST /tasks/:taskId/comments
```
🔒 Protected

**Body:**
```json
{ "content": "This is a comment." }
```
**Response `201`:**
```json
{
  "id": "...",
  "content": "This is a comment.",
  "taskId": "...",
  "authorId": "..."
}
```

---

## Authentication Flow

```
Client                             Server
  |                                  |
  |-- POST /auth/register ---------->|  Hash password, save user
  |<- 201 + user info ---------------|
  |                                  |
  |-- POST /auth/login ------------->|  Verify password, sign JWT
  |<- 200 + Set-Cookie (HTTP-only) --|  Cookie set automatically
  |                                  |
  |-- GET /auth/me ----------------->|
  |   (cookie sent automatically)    |  requireAuth reads cookie, verifies JWT
  |<- 200 + user info ---------------|
  |                                  |
  |-- POST /auth/logout ------------>|  Cookie cleared
  |<- 200 + message -----------------|
```

- **Access Token:** Short-lived (15 min), stored in HTTP-only cookie — never exposed to JavaScript
- **Refresh Token:** Long-lived (7 days), stored in HTTP-only cookie
- **Passwords:** Hashed with bcrypt before storage, never stored in plaintext
- **No manual token handling required** — browser/curl sends cookie automatically on every request

---

## Database Schema

```
User
 ├── id (uuid)
 ├── name
 ├── email (unique)
 ├── passwordHash
 ├── role (USER | ADMIN)
 └── createdAt

Project
 ├── id (uuid)
 ├── name
 ├── ownerId → User.id
 └── createdAt

Board
 ├── id (uuid)
 ├── name
 └── projectId → Project.id

Column
 ├── id (uuid)
 ├── name
 ├── order
 └── boardId → Board.id

Task
 ├── id (uuid)
 ├── title
 ├── description
 ├── order
 ├── columnId → Column.id
 └── boardId → Board.id

Comment
 ├── id (uuid)
 ├── content
 ├── taskId → Task.id
 └── authorId → User.id
```

---

## Testing with curl

All protected routes use **HTTP-only cookies**.
Use `-c cookies.txt` on login to save the session cookie, then `-b cookies.txt` on every protected route to send it.

> **Tip:** After each command, copy the `"id"` field from the JSON response and use it as the placeholder in the next command (`PROJECT_ID` → `BOARD_ID` → `COLUMN_ID` → `TASK_ID`).

---

### 🔐 Auth

```bash
# Register
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Rujut","email":"rujut@test.com","password":"12345678"}'

# Login — saves cookie to cookies.txt
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rujut@test.com","password":"12345678"}' \
  -c cookies.txt

# Get current user
curl -X GET http://localhost:5000/auth/me \
  -b cookies.txt

# Logout
curl -X POST http://localhost:5000/auth/logout \
  -b cookies.txt
```

---

### 📁 Projects

```bash
# Create project
curl -X POST http://localhost:5000/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"My Project"}' \
  -b cookies.txt

# Get all projects
curl -X GET http://localhost:5000/projects \
  -b cookies.txt

# Update project
curl -X PUT http://localhost:5000/projects/PROJECT_ID \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Project Name"}' \
  -b cookies.txt

# Archive project
curl -X DELETE http://localhost:5000/projects/PROJECT_ID \
  -b cookies.txt
```

---

### 📋 Boards

```bash
# Create board
curl -X POST http://localhost:5000/boards \
  -H "Content-Type: application/json" \
  -d '{"name":"Main Board","projectId":"PROJECT_ID"}' \
  -b cookies.txt

# Get boards by project
curl -X GET http://localhost:5000/boards/PROJECT_ID \
  -b cookies.txt
```

---

### 🗂 Columns

```bash
# Create column
curl -X POST http://localhost:5000/columns \
  -H "Content-Type: application/json" \
  -d '{"name":"To Do","boardId":"BOARD_ID"}' \
  -b cookies.txt

# Get columns by board
curl -X GET http://localhost:5000/columns/BOARD_ID \
  -b cookies.txt
```

---

### ✅ Tasks

```bash
# Create task
curl -X POST http://localhost:5000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Fix login bug","description":"JWT not being set correctly","columnId":"COLUMN_ID","boardId":"BOARD_ID"}' \
  -b cookies.txt

# Get tasks by board
curl -X GET http://localhost:5000/tasks/BOARD_ID \
  -b cookies.txt

# Move task to another column
curl -X PATCH http://localhost:5000/tasks/TASK_ID/move \
  -H "Content-Type: application/json" \
  -d '{"columnId":"NEW_COLUMN_ID","order":0}' \
  -b cookies.txt

# Delete task
curl -X DELETE http://localhost:5000/tasks/TASK_ID \
  -b cookies.txt
```

---

### 💬 Comments

```bash
# Add comment
curl -X POST http://localhost:5000/tasks/TASK_ID/comments \
  -H "Content-Type: application/json" \
  -d '{"content":"This is a comment."}' \
  -b cookies.txt
```

---

### 🔁 Full End-to-End Flow

Run these in order to test the entire application from scratch.

```bash
# 1. Register
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Rujut","email":"rujut@test.com","password":"12345678"}'

# 2. Login — saves cookie
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rujut@test.com","password":"12345678"}' \
  -c cookies.txt

# 3. Create a project
curl -X POST http://localhost:5000/projects \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name":"My Project"}' 

# 4. Get projects — copy "id" as PROJECT_ID
curl -X GET http://localhost:5000/projects \
  -b cookies.txt

# 5. Create a board — replace PROJECT_ID
curl -X POST http://localhost:5000/boards \
  -H "Content-Type: application/json" \
  -d '{"name":"Main Board","projectId":"PROJECT_ID"}' \
  -b cookies.txt

# 6. Create columns — replace BOARD_ID
curl -X POST http://localhost:5000/columns \
  -H "Content-Type: application/json" \
  -d '{"name":"To Do","boardId":"BOARD_ID"}' \
  -b cookies.txt

curl -X POST http://localhost:5000/columns \
  -H "Content-Type: application/json" \
  -d '{"name":"In Progress","boardId":"BOARD_ID"}' \
  -b cookies.txt

curl -X POST http://localhost:5000/columns \
  -H "Content-Type: application/json" \
  -d '{"name":"Done","boardId":"BOARD_ID"}' \
  -b cookies.txt

# 7. Get columns — copy "id" values as COLUMN_ID
curl -X GET http://localhost:5000/columns/BOARD_ID \
  -b cookies.txt

# 8. Create a task — replace COLUMN_ID and BOARD_ID
curl -X POST http://localhost:5000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"First Task","description":"Test task","columnId":"COLUMN_ID","boardId":"BOARD_ID"}' \
  -b cookies.txt

# 9. Move task to another column — replace TASK_ID and NEW_COLUMN_ID
curl -X PATCH http://localhost:5000/tasks/TASK_ID/move \
  -H "Content-Type: application/json" \
  -d '{"columnId":"NEW_COLUMN_ID","order":0}' \
  -b cookies.txt

# 10. Add a comment — replace TASK_ID
curl -X POST http://localhost:5000/tasks/TASK_ID/comments \
  -H "Content-Type: application/json" \
  -d '{"content":"Looking good!"}' \
  -b cookies.txt

# 11. Logout
curl -X POST http://localhost:5000/auth/logout \
  -b cookies.txt
```

---

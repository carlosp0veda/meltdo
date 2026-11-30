### Purpose 
A simple todo app that's ready for production.

### Goal
Teams should be able to sync tasks between their devices and the cloud.

### Requirements 
- Users should be able to create, update, delete, and list tasks.
- Users should be able to share tasks with other users.
- The app should be able to work offline.

### Guardrails
- 0xLint
- Simple presentational jest tests

### Constraints 
- Reuse port 3000
- Use docker compose for DB

### Modelos
- Users: id, name, email, password, createdAt, updatedAt
- Project: id, name, slug, ownerId, members, createdAt, updatedAt
- Tasks: id, userId, projectId, title, description, status, createdAt, updatedAt
- Sessions: id, userId, createdAt, updatedAt 

### API
- create user POST /users
- login  POST /auth/login
- logout POST /auth/logout
- create todo POST /todos
- get todo GET /todos/:id
- list todos GET /todos
- update todo PUT /todos/:id
- delete todo DELETE /todos/:id

### Allowed Deps
- Tailwind
- Tanstack query
- Zod
- TypeORM
- Next.js / app router

### Stack
Frontend: Next.js
Backend: Express
Database: Postgres with docker compose

### Server 
- Express
- Reuse port
- MVC pattern
- Session auth
- REST API
- Middleware for authentication and error handling

### Component structure 
Same folder for related components
- Presentational UI - Ex. Component.tsx
- Datalayer - Ex. Component.data.ts
- Utils - Ex. Component.utils.ts
- Hooks - Ex. Component.hooks.ts

### Components:
- App.tsx / Main entry point
- TaskList.tsx / Full list of todos / Should use list todos endpoint to fetch all todos 
- TaskRow.tsx / General todo information row 
- CreateInput.tsx / Simple text input to create a new todo 

### Pages:
- Home.tsx / Main todo page
- Login.tsx / Login page
- Register.tsx / Register page

### Routes:
- api/todos -> GET, POST, PUT, DELETE

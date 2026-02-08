# Backend — ExpenseTracker

This README describes the backend API for the ExpenseTracker app located in `Backend/`.

## Overview

The backend is an Express.js + Mongoose application that provides JSON REST endpoints for:
- User authentication (JWT)
- Transactions (list, create, update, delete)
- Dashboard statistics (monthly and all-time aggregates)
- Budgets (per-user monthly budgets and categories)

Main entry files:
- `server.js` / `app.js` — Express app bootstrap
- `config.env` — environment variables (DB connection, JWT secret, etc.)

Important folders:
- `controllers/` — controller logic for auth, transactions, budget
- `models/` — Mongoose models (`userModel.js`, `transactionModel.js`, `budgetModel.js`)
- `route/` — route definitions (authRoutes, transactionRoutes, budgetRoutes)
- `services/` — helpers (e.g., `parseBankEmail.js`)
- `utils/` — small utility functions, error handling

## Setup (Windows cmd)

Open a `cmd.exe` terminal and run:

```cmd
cd "c:\Users\DELL\Desktop\Full\Backend"
npm install
REM Copy or create a `config.env` with appropriate variables (see sample below)
node server.js
REM or with package script:
npm start
```

### Example `config.env` (sensitive values redacted)

```
PORT=3000
DATABASE=mongodb://localhost:27017/expensetracker
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
```

If you prefer a different port or DB URI, update `config.env` before starting.

## Key Endpoints

All API endpoints are prefixed with `/api/v1/`.

- Authentication
  - `POST /api/v1/auth/login` — login (returns JWT)
  - `POST /api/v1/auth/register` — create a new user
  - `GET /api/v1/auth/google` and redirect flow — Google OAuth endpoints

- Transactions
  - `GET /api/v1/transactions` — list transactions for authenticated user
  - `GET /api/v1/transactions/dashboard-stats` — monthly dashboard aggregates
  - `GET /api/v1/transactions/all-time-stats` — (all-time) aggregates by category
  - `PATCH /api/v1/transactions/:id` — update a transaction (e.g., category)

- Budgets
  - `GET /api/v1/budgets` or `GET /api/v1/budget` — get the current budget for user
  - `PUT /api/v1/budget` — upsert monthly budget and categories

- Users
  - `GET /api/v1/users/me` — current user profile

> Note: Most routes require a Bearer JWT in `Authorization` header. Use `authController.protect` to secure routes.

## Example requests (curl, Windows cmd)

1) Login (example):

```cmd
curl -X POST http://localhost:3000/api/v1/auth/login -H "Content-Type: application/json" -d "{\"email\":\"user@example.com\",\"password\":\"secret\"}"
```

Response contains a `token` you must include on subsequent requests:

2) Get all-time stats (use the returned token):

```cmd
curl -H "Authorization: Bearer <TOKEN>" http://localhost:3000/api/v1/transactions/all-time-stats
```

3) Get dashboard stats (monthly):

```cmd
curl -H "Authorization: Bearer <TOKEN>" http://localhost:3000/api/v1/transactions/dashboard-stats
```

4) Upsert budget (PUT):

```cmd
curl -X PUT http://localhost:3000/api/v1/budget -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d "{\"monthKey\":\"2025-11\",\"totalBudget\":1000,\"categories\":[{\"name\":\"Transport\",\"amount\":200},{\"name\":\"Food\",\"amount\":300}]}"
```

## Development notes & troubleshooting

- Database: Ensure MongoDB is running and `DATABASE` in `config.env` points to it.
- Protected routes: If you receive `401 Unauthorized`, verify the JWT token and `JWT_SECRET` match the one used by the backend.
- Aggregations: `dashboard-stats` typically groups by month; `all-time-stats` aggregates across all transactions — ensure transactions have correct `date` and `type: 'debit'` to appear in spending totals.
- Logs: Check `server.js` console output for stack traces.

## Next steps
- Add Postman collection for rapid manual testing.
- Add example test data seed script for faster local development.

If you want, I can add a small `seed.js` script to insert sample users, transactions and budgets for local testing. Would you like that? 

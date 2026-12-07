# Rule-Based Discount Eligibility Management System (FSD-49)

A MERN application that lets customers check and apply discounts while administrators configure rule-based offers and view usage reports.

## Tech stack
- Frontend: React, Vite, React Router, Axios
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Authentication: JWT and bcrypt

## Roles and permissions
- CUSTOMER: register/login, view active offers, check eligibility, apply eligible discounts, view own applications.
- ADMIN: register/login using the configured admin key, create/deactivate discounts, view usage reports.

## Eligibility rules
A discount is eligible only when every configured condition passes:
1. Order value is positive.
2. Order value meets the minimum.
3. If categories are configured, the customer's category must be included.
4. If roles are configured, the user's role must be included.
5. Discount is active.
6. Usage limit is not exhausted. A usage limit of zero means unlimited.

An empty category or role list means that condition is unrestricted. Applying a discount triggers a fresh server-side evaluation; the frontend cannot override eligibility. Usage is reserved with an atomic database update.

## Database collections
- `users`: name, email, password hash, role, category
- `discounts`: code, discount type/value, conditions, usage limit/count, active state
- `eligibilities`: user, discount, order value, eligible result, reasons
- `discountapplications`: user, discount, order value, savings, final amount

## API endpoints
All `/api/discounts` endpoints require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer/admin |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/health` | Public | API health |
| GET | `/api/discounts` | Authenticated | List active offers |
| POST | `/api/discounts` | ADMIN | Create rule |
| PATCH | `/api/discounts/:id` | ADMIN | Update permitted fields |
| DELETE | `/api/discounts/:id` | ADMIN | Deactivate rule |
| POST | `/api/discounts/:id/check` | CUSTOMER | Check eligibility |
| POST | `/api/discounts/:id/apply` | CUSTOMER | Apply eligible discount |
| GET | `/api/discounts/reports/usage` | ADMIN | Usage report |
| GET | `/api/discounts/history/me` | CUSTOMER | Own history |

## Run locally

### Prerequisites
- Node.js 18 or later
- npm
- MongoDB running locally, or a MongoDB Atlas connection string

### 1. Backend
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env`. Set a strong random `JWT_SECRET` and your private `ADMIN_REGISTRATION_KEY`. Set `MONGODB_URI` to your MongoDB connection string.

```bash
npm install
npm run dev
```
The API runs at `http://localhost:5000`.

### 2. Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Create accounts
- Register a CUSTOMER account normally.
- Register an ADMIN account by selecting Admin and entering the exact `ADMIN_REGISTRATION_KEY` from backend `.env`.

## Test the critical rule
1. Login as ADMIN and create an offer with a minimum order value, a category restriction, and a finite usage limit.
2. Login as a CUSTOMER whose category satisfies the restriction.
3. Try an order below the minimum: check and apply must be rejected.
4. Try an order meeting all conditions: check should pass and apply should calculate and persist the final amount.
5. Exhaust the usage limit and try again: the backend must reject the application.

## Deployment
Deploy the backend and frontend separately. Configure the backend environment variables (`MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `ADMIN_REGISTRATION_KEY`) and set the frontend `VITE_API_URL` to the deployed backend API URL. Connect the backend to a persistent MongoDB database. Add the deployed frontend and backend URLs here after deployment.

## Important
Do not commit `.env` files or real secrets. This project is a training assignment starter; test it locally and review it before production use.

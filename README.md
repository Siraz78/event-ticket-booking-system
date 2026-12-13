# EventHub - Event Ticket Booking System

EventHub is a full-stack Event Ticket Booking System built with Node.js, Express, SQLite, React, and Tailwind CSS. It supports JWT-based user authentication, role-based access control for admins and customers, event search and filtering, atomic ticket booking, seat allocation, and booking cancellation.

## Tech Stack

- **Backend:** Node.js, Express, built-in SQLite (`node:sqlite`), `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Testing:** Jest, Supertest
- **Frontend:** React 18, Vite, Tailwind CSS

## Features

### Authentication
- User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with JWT tokens and `bcryptjs` password hashing.
- Role-based authorization (`user` and `admin`).
- Default seeded admin account: `admin@eventhub.com` / `Admin@123`.

### Events
- **View upcoming events** (`GET /api/events`) ordered chronologically.
- **Search and filter** (`GET /api/events/search`) by event name, venue, category, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
- **Admin management:** Create (`POST /api/events`), update (`PUT /api/events/:id`), and delete (`DELETE /api/events/:id`) events, enforcing unique event codes.

### Bookings
- **Book tickets** (`POST /api/events/:id/book`) with whole-number validation, available-seat verification, past-event blocking, and transactional seat decrement.
- **Add seats** (`POST /api/events/:id/add-seats`, Admin only) to increase seat capacity.
- **My Bookings** (`GET /api/bookings/me`) displaying booking history, total price at time of booking, booking timestamp, and status (`confirmed` or `cancelled`).
- **Cancel booking** (`POST /api/bookings/:id/cancel`) restricted to the booking owner before the event starts, restoring seats and preventing duplicate cancellation.

## Project Structure

```text
event_assignment/
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   ├── seed.js
│   │   └── server.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── bookings.test.js
│   │   └── events.test.js
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── services/api.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    └── vite.config.js
```

## Local Setup and Running

### Prerequisites
- Node.js v24+ (required for built-in `node:sqlite`)
- npm

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (you can copy `backend/.env.example`):

```env
PORT=5000
JWT_SECRET=event_booking_secret_key
DB_PATH=./data/events.db
```

Optional: seed sample upcoming events for local testing:

```bash
npm run seed
```

Start the backend server:

```bash
npm start
```

The API will run at `http://localhost:5000`.

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will run at `http://localhost:5173` and proxy `/api` requests to `http://localhost:5000`.

To create a production build of the frontend:

```bash
cd frontend
npm run build
```

## Screenshots

### Login & Registration
![Login Screen](screenshots/Screenshot%202026-12-13%20204428.png)

### Upcoming Events Dashboard & Search
![Upcoming Events Dashboard](screenshots/Screenshot%202026-12-13%20204407.png)

### My Bookings
![My Bookings](screenshots/Screenshot%202026-12-13%20204413.png)

### Admin Panel
![Admin Panel](screenshots/Screenshot%202026-12-13%20204422.png)

## Test Report

Run the backend test suite with coverage:

```bash
cd backend
npm test
```

Latest verified test results:
- **Test Suites:** 3 passed, 3 total (`tests/auth.test.js`, `tests/events.test.js`, `tests/bookings.test.js`)
- **Tests:** 20 passed, 20 total
- **Coverage Summary:**
  - Statements: 82.89% (85.15% excluding `seed.js`)
  - Branches: 72.48%
  - Functions: 92.59%
  - Lines: 82.89%

## My AI Usage

- **AI Tools Used:** Gemini (used selectively as a coding assistant).
- **How AI Was Used:**
  - I designed and built the majority of the project myself, including the SQLite schema, authentication flow, event and booking business rules, React UI logic, and manual end-to-end testing.
  - I used AI only for limited tasks: brainstorming initial REST endpoint names, generating small starter boilerplate snippets for tests and Tailwind form layouts, and troubleshooting a Windows Rollup build error (`@rollup/wasm-node`).
  - Every generated snippet was reviewed, modified, and integrated manually by me to match the project requirements.
- **Reflection:** Using AI selectively for small boilerplate and debugging tasks saved time on repetitive setup, while keeping me in full control of the core backend logic, validation rules, and frontend behavior.

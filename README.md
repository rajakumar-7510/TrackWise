# TrackWise — Job & Internship Application CRM

TrackWise is a full-stack MERN (MongoDB, Express, React, Node.js) application designed for students and job seekers to organize internship and full-time job applications across hiring stages, surface deadlines due within 48 hours, and track pipeline conversion metrics.

---

## Problem Statement & Core Features

Managing dozens of job and internship applications across spreadsheets and email threads often leads to missed online assessments, forgotten interview prep, and poor visibility into response rates. TrackWise solves this with a focused, single-workspace CRM:

- **Stage-Based Pipeline Tracking**: Track every application across `Applied`, `Assessment`, `Interview`, `Offer`, and `Rejected` stages with instant inline stage updates.
- **48-Hour Urgent Deadline Engine**: Automatically highlights active applications (`Applied`, `Assessment`, `Interview`) whose `nextDeadline` falls within the next 48 hours, sorted chronologically by urgency.
- **Conversion & KPI Analytics**: Real-time calculation of Total Applications, Active Interviews, Response Rate (`(Assessment + Interview + Offer) / Total`), and 48-hour urgent counts.
- **Multi-Faceted Search & Filtering**: Filter by pipeline stage tabs, role type (`Internship`, `Full-Time`), and case-insensitive search across company names and roles.
- **Smart Deadline Sorting**: Keeps upcoming `nextDeadline` items ordered earliest-first at the top, followed by undated applications sorted by newest creation date.
- **Clean Validation & Error Handling**: Enforces schema validation (required company/role, safe `http://`/`https://` URLs, 1000-char notes cap) on both client and server with centralized JSON error responses.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Axios, Lucide React |
| **Backend** | Node.js, Express, Mongoose, CORS, Dotenv |
| **Database** | MongoDB (with `mongodb-memory-server` for isolated integration tests) |
| **Testing** | Node.js built-in test runner (`node:test`) & `node:assert/strict` |

---

## System Architecture & Data Flow

TrackWise uses a clean monorepo split between a RESTful MVC Express/Mongoose backend (`/server`) and a modular React/Vite SPA (`/client`):

```text
trackwise/
├── server/
│   ├── config/db.js                  # MongoDB connection & graceful exit
│   ├── models/Application.js         # Mongoose schema & field validation
│   ├── controllers/applicationController.js  # CRUD, stats & sorting logic
│   ├── routes/applicationRoutes.js   # REST endpoint bindings
│   ├── middleware/errorHandler.js    # Centralized 400/404/500 JSON errors
│   ├── tests/application.test.js     # Integration test suite
│   ├── seed.js                       # 6 realistic sample records
│   └── server.js                     # Standalone API entry point
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── KpiSummary.jsx        # 4 metric cards
│   │   │   ├── UrgentBanner.jsx      # 48-hour deadline alert strip
│   │   │   ├── ApplicationForm.jsx   # Add/Edit modal with validation
│   │   │   └── ApplicationBoard.jsx  # Filterable table & mobile cards
│   │   ├── services/api.js           # Axios HTTP client
│   │   └── App.jsx                   # Dashboard state orchestration
└── README.md
```

**Data Flow:**
1. The React frontend queries `/api/applications` (with optional `status`, `type`, and `search` parameters) and `/api/applications/stats` via Axios.
2. Express routes requests to `applicationController.js`, which queries MongoDB via Mongoose aggregations and returns structured JSON.
3. Mutations (`POST`, `PATCH`, `DELETE`) update MongoDB and immediately refresh both the sorted pipeline list and KPI/urgent metrics.

---

## Prerequisites & Environment Variables

### Prerequisites
- **Node.js** v20+ (v22 recommended)
- **npm** v10+
- **MongoDB** (local `mongod` instance on `127.0.0.1:27017` or a MongoDB Atlas connection string)

### Environment Variables

#### `/server/.env`
Copy `/server/.env.example` to `/server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/trackwise
CLIENT_URL=http://localhost:5173
```

#### `/client/.env`
Copy `/client/.env.example` to `/client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Local Setup & Execution Instructions

### 1. Install Dependencies
```bash
# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install
```

### 2. Seed Sample Data
Populates MongoDB with 6 realistic sample applications (including 2 urgent deadlines due within 24–36 hours, 1 Offer, 2 Interview, 1 Assessment, 1 Applied, and 1 Rejected):
```bash
cd server
npm run seed
```

### 3. Run the Backend Server
```bash
cd server
npm run dev
# API listens on http://localhost:5000
```

### 4. Run the Frontend Client
```bash
cd client
npm run dev
# App runs on http://localhost:5173
```

To build the frontend for production:
```bash
cd client
npm run build
```

### 5. Run Automated Backend Tests
Runs the `node:test` integration suite against an isolated in-memory MongoDB instance (`mongodb-memory-server`):
```bash
cd server
npm test
```

---

## REST API Endpoints Reference

| Method | Endpoint | Description | Query / Body Parameters | Success Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check | — | `200 OK` |
| `GET` | `/api/applications` | List sorted & filtered applications | `?status=`, `?type=`, `?search=` | `200 OK` |
| `GET` | `/api/applications/stats` | Pipeline counts, response rate, 48h urgent items | — | `200 OK` |
| `POST` | `/api/applications` | Create a new application record | `company`*, `role`*, `type`, `status`, `jobUrl`, `appliedDate`, `nextDeadline`, `notes` | `201 Created` |
| `PATCH` | `/api/applications/:id` | Update application stage, notes, or deadline | Any updatable application fields | `200 OK` |
| `DELETE` | `/api/applications/:id` | Delete an application by MongoDB ObjectId | — | `200 OK` |

*\* Required fields. Invalid ObjectIds and schema violations return `400 Bad Request` with `{ success: false, message }`.*

---

## Screenshots

### Main CRM Dashboard
![TrackWise Main Dashboard](./screenshots/dashboard.png)

### 48-Hour Urgent Deadline Alert
![TrackWise Urgent Deadline Alert](./screenshots/urgent-alert.png)

### Code0 Development Workflow
![Code0 VS Code Workflow](./screenshots/code0-workflow.png)

---

## Known Limitations & Future Improvements

- **Single-User Workspace**: Currently tracks a single job seeker's pipeline without multi-user authentication; adding JWT or OAuth login would support personal cloud workspaces.
- **No Automated Email/Calendar Push**: Deadlines are surfaced in-app via the 48-hour urgent banner; future versions could integrate Google Calendar or email reminders.
- **CSV / ATS Import**: Adding CSV export/import and browser bookmarklet capture would speed up logging high-volume applications.
- **Stage Transition History**: Tracking timestamps for every stage transition (`Applied -> Assessment -> Interview`) would enable time-in-stage funnel analytics.

---

## AI Development Experience (Code0 VS Code Extension)

| Task | How Code0 Helped | Independent Verification & Fixes | Final Outcome |
| :--- | :--- | :--- | :--- |
| **1. MVC Backend Scaffolding & Schema Design** | Generated the initial Express router, Mongoose `Application` schema, and centralized error middleware structure from natural-language requirements. | Audited `Application.js` URL validation to allow empty strings safely while rejecting non-HTTP schemes (`javascript:`), and added strict field allowlisting (`pickApplicationFields`) to block mass assignment. | Clean, validated REST API with strict `400`/`404`/`500` error contracts. |
| **2. Deadline-First Aggregation Sorting** | Suggested sorting `GET /api/applications` by `nextDeadline` ascending using Mongoose `.sort()`. | Caught that standard MongoDB `.sort({ nextDeadline: 1 })` places `null` values before dated records; rewrote the query using a `$addFields` (`hasNullDeadline`) aggregation pipeline. | Upcoming deadlines reliably sort earliest-first ahead of undated entries. |
| **3. 48-Hour Urgent Stats & Response Rate** | Drafted the initial `/api/applications/stats` aggregation for status counts and urgent deadline filtering. | Verified boundary conditions (`Offer` and `Rejected` records with upcoming deadlines must be excluded from urgent alerts, and `total === 0` must return `0` rather than `NaN`). | Accurate `responseRate` rounded to 1 decimal place and exact 48h active urgent filtering. |
| **4. React Dashboard & Inline Stage Updates** | Scaffolded `KpiSummary`, `UrgentBanner`, `ApplicationForm`, and `ApplicationBoard` components with Tailwind CSS. | Replaced `lucide-react` missing icon imports caught during `vite build`, added debounced search, replaced `window.confirm` with inline delete confirmation, and enforced `http(s)` checks on external links. | Responsive, accessible light-mode dashboard building cleanly with zero bundle errors. |
| **5. Automated Integration Testing** | Generated starter `node:test` assertions for health check and CRUD routes. | Wired `mongodb-memory-server` for hermetic test isolation, added explicit tests for invalid ObjectIds, 48h urgent filtering exclusions, and deadline sorting order, then ran `npm test`. | 7/7 integration tests passing reproducibly in ~1.3s without external DB setup. |

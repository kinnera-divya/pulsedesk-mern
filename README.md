# PulseDesk — Incident & Support Ticket Triage Workspace (MERN Stack)

PulseDesk is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built to solve a common engineering and product operations problem: **losing track of production incidents, customer bugs, and triage ownership across fragmented chat threads**.

PulseDesk provides a centralized workspace where teams can log issues, prioritize by severity, filter and search the active queue, track status transitions (`open` → `investigating` → `resolved` → `closed`), record timestamped investigation notes, and monitor resolution metrics via MongoDB aggregations.

---

## Features and Functionality

- **Live Metrics Dashboard**: Aggregates total tickets, active queue count, urgent (`high` / `critical`) open items, resolved/closed count, and average resolution time in hours using a MongoDB `$facet` aggregation pipeline.
- **Full Ticket Lifecycle Management (CRUD)**:
  - Create and edit tickets with client-side and server-side validation (`title`, `description`, `category`, `severity`, `status`, `reporterName`, `reporterEmail`, `assignee`, `tags`).
  - Automatic server-side calculation of `severityWeight` and `resolvedAt` timestamps via Mongoose `pre('save')` hooks.
  - Safe two-step inline delete confirmation.
- **Multi-Facet Search, Filtering & Sorting**:
  - Debounced keyword search across title, description, assignee, reporter, and tags (with regex-injection escaping on the backend).
  - Filter by status, severity, and category; sort by newest, oldest, highest severity, or lowest severity; server-side pagination.
- **Investigation & Resolution Notes**:
  - Side drawer displays complete ticket context and lets engineers post validated, timestamped triage notes stored as MongoDB subdocuments.
- **Consistent Error Handling**:
  - Standardized JSON error envelopes (`{ success: false, error: { code, message, details } }`) covering malformed JSON, Mongoose `ValidationError`, invalid `ObjectId` (`CastError`), and `404` routes.

---

## Technologies Used

- **Database**: MongoDB + Mongoose (`8.x`)
- **Backend**: Node.js (`>=18`), Express.js (`4.x`), Helmet, CORS, Morgan, dotenv
- **Frontend**: React (`18.x`), Vite (`5.x`), CSS3 (custom responsive design system)
- **Testing**: Jest + Supertest (backend unit & API tests), Vitest + React Testing Library (frontend component tests)

---

## Application Architecture

```text
pulsedesk-mern/
├── client/                        # React + Vite frontend
│   ├── src/
│   │   ├── api/ticketsApi.js      # Fetch wrapper & structured ApiError handling
│   │   ├── components/            # Modular UI components (StatsBar, FilterToolbar, TicketList, etc.)
│   │   ├── constants/             # Shared enums & date/label formatters
│   │   ├── tests/                 # Vitest + Testing Library test suite
│   │   ├── App.jsx                # Root state & workflow orchestration
│   │   └── styles.css             # Responsive UI styles
│   └── vite.config.js             # Dev proxy (/api -> localhost:5000) & Vitest config
└── server/                        # Node.js + Express backend
    ├── src/
    │   ├── config/                # Environment & Mongoose connection setup
    │   ├── controllers/           # Route handlers & MongoDB queries/aggregations
    │   ├── middleware/            # Centralized 404 & errorHandler middleware
    │   ├── models/Ticket.js       # Mongoose schema, indexes & pre-save hooks
    │   ├── routes/ticketRoutes.js # RESTful /api/tickets endpoints
    │   ├── seed/seedTickets.js    # Sample dataset seeder
    │   ├── utils/                 # AppError & asyncHandler helpers
    │   ├── validators/            # Input sanitization & validation rules
    │   ├── app.js                 # Express app factory (testable without listening)
    │   └── server.js              # Process startup & graceful shutdown
    └── tests/                     # Jest + Supertest unit & route tests
```

### API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and MongoDB connection health check |
| `GET` | `/api/tickets` | Paginated, filtered, and sorted ticket list |
| `GET` | `/api/tickets/stats` | Aggregated counts by status, severity, and average resolution time |
| `GET` | `/api/tickets/:id` | Fetch single ticket details |
| `POST` | `/api/tickets` | Validate and create a new ticket |
| `PATCH` | `/api/tickets/:id` | Partially update ticket fields and recalculate derived metadata |
| `POST` | `/api/tickets/:id/notes` | Append a timestamped investigation note |
| `DELETE` | `/api/tickets/:id` | Delete a ticket |

---

## Setup and Installation Instructions

### Prerequisites

- **Node.js** `v18+` and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection URI

### 1. Configure & Install Backend

```bash
cd server
npm install
cp .env.example .env
# Edit .env if using a custom MongoDB URI or port
```

*(On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.)*

### 2. Seed Sample Data (Optional)

```bash
cd server
npm run seed
```

### 3. Install Frontend

```bash
cd client
npm install
```

---

## Instructions to Run the Application

Open two terminal windows:

**Terminal 1 — Start Backend API (`http://localhost:5000`):**

```bash
cd server
npm run dev
```

**Terminal 2 — Start React Frontend (`http://localhost:5173`):**

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### Running Tests

```bash
# Backend unit & API route tests (Jest + Supertest)
cd server
npm test

# Frontend component tests (Vitest + React Testing Library)
cd client
npm test
```

---

## Screenshots / Demonstration

> **[TODO before submission]**: Start both servers, seed sample tickets, and capture screenshots (e.g., Dashboard Overview, Create/Edit Ticket Modal with validation, Ticket Detail Drawer with Investigation Notes) or link a short screen recording here.

---

## AI Development Experience (Code0 VS Code Extension)

> **[TODO before submission]**: Use the **Code0 VS Code Extension** (`frigga.code0`) inside VS Code across 3–5 concrete development, debugging, refactoring, or testing activities on this codebase, independently verify the output, and document your real observations below:
>
> 1. **Activity 1 — [e.g., Component / API Review or Refactoring]**
>    - *How Code0 helped*: ...
>    - *What I independently verified*: ...
>    - *Final outcome*: ...
> 2. **Activity 2 — [e.g., Debugging / Edge-Case Validation]**
>    - *How Code0 helped*: ...
>    - *What I independently verified*: ...
>    - *Final outcome*: ...
> 3. **Activity 3 — [e.g., Test Case Expansion]**
>    - *How Code0 helped*: ...
>    - *What I independently verified*: ...
>    - *Final outcome*: ...

---

## Known Limitations

- **No Authentication / RBAC**: Tickets, reporter names, and note authors are entered directly without user login or role-based permissions, to keep the triage workflow lightweight.
- **Single-Tenant Workspace**: All tickets share one MongoDB collection (`tickets`) rather than isolated workspaces/organizations.
- **Mocked Persistence in Automated Unit Tests**: The Jest route tests mock the Mongoose `Ticket` model so `npm test` runs deterministically without requiring a live MongoDB daemon; end-to-end MongoDB persistence should be verified against a running MongoDB instance (`npm run seed` + manual API/UI walkthrough).
- **In-Memory Debounced Search**: Text filtering uses escaped regex queries across indexed fields rather than Atlas Search fuzzy matching.

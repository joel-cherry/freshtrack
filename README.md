# FreshTrack

**A pantry and food-expiry tracker built with the MERN stack (MongoDB, Express, React, Node.js).**

Households throw away food because nobody remembers what's in the fridge or when it expires. FreshTrack records your groceries with their expiry dates, puts the items that need using first at the top, and shows how much food you're actually throwing away.

![Dashboard](docs/screenshots/dashboard.png)

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Running the app](#running-the-app)
- [API reference](#api-reference)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [AI development experience (Code0)](#ai-development-experience-code0)
- [Known limitations](#known-limitations)

---

## Features

**Accounts**
- Register and log in with email and password (bcrypt-hashed passwords, JWT sessions).
- Every item belongs to its owner. Other users can't read or change it: the API returns 404, not 403, so it doesn't confirm that an item ID exists.
- The session survives a page reload. If a token expires or is invalid, the user is logged out and sent back to the page they were on after logging in again.

**Pantry**
- Add, edit and delete items: name, category, storage location (fridge, freezer or pantry), quantity and unit, expiry date, and notes.
- Each item gets a freshness status worked out from its expiry date: **Expired**, **Use soon** (3 days or fewer) or **Fresh**.
- Search plus filters for freshness, category and location, sorting, and pagination. Filters are kept in the URL, so a refresh or the back button keeps them.

**Reducing waste**
- Mark an item **Used it** or **Threw away** when it leaves the kitchen. An **Undo** toast covers mistakes.
- The **History** page lists everything used or thrown away, and any item can be restored.
- The **Dashboard** shows what to use first, how many items are expiring or expired, a breakdown by category, and a **30-day waste rate** (the share of finished items that were thrown away rather than used).

**Quality details**
- Validation runs on both sides. The client checks input as you type, and the server validates every request again with Zod. Errors from the server appear next to the field they belong to.
- Every API error has the same shape: `{ error: { message, details? } }`.
- The UI has loading, empty and error states, and a retry button for network failures.
- Forms are labelled for screen readers, dialogs close with Esc, and the layout adapts to mobile.

## Tech stack

| Layer | Technology |
|---|---|
| Database | **MongoDB 8** with **Mongoose 9** (schemas, indexes, aggregation pipeline) |
| API | **Node.js 20+**, **Express 5**, Zod (validation), jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, morgan |
| Client | **React 19**, React Router 7, Vite, plain CSS with custom properties |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library, plus a Playwright browser walkthrough |
| Tooling | Docker Compose (local MongoDB), nodemon, concurrently, **Code0 VS Code extension** |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages & components] --> Ctx[AuthContext / ToastContext]
    UI --> API[api/client.js<br/>fetch wrapper]
  end
  API -- "/api/* (JSON + Bearer JWT)" --> R
  subgraph Server [Express API]
    R[Routes] --> MW[Middleware<br/>auth · validate · rate-limit]
    MW --> C[Controllers]
    C --> M[Mongoose models]
    C -. errors .-> EH[Central error handler]
  end
  M --> DB[(MongoDB)]
```

The server is layered. Each layer has one job:

```
server/
├── src/
│   ├── app.js                 # Express app factory (used by server.js and the tests)
│   ├── server.js              # Connects to MongoDB, starts HTTP server, graceful shutdown
│   ├── config/                # env loading, DB connection
│   ├── routes/                # URL → middleware chain → controller
│   ├── middleware/            # requireAuth, validate(schema), notFound, errorHandler
│   ├── validators/            # Zod schemas (request shape + coercion)
│   ├── controllers/           # Request handlers. Thin: query models, shape responses
│   ├── models/                # Mongoose schemas, indexes, JSON transforms
│   └── utils/                 # ApiError, expiry/freshness calculations
├── scripts/                   # seed.js, dev-memory.js (zero-install demo mode)
└── tests/                     # API integration tests + unit tests

client/
└── src/
    ├── api/                   # fetch wrapper (ApiError, token, 401 handling) + endpoint helpers
    ├── context/               # AuthContext (session), ToastContext (notifications + undo)
    ├── hooks/                 # useAsync (ignores stale responses), useDebouncedValue, useItemActions
    ├── components/            # ItemCard, ItemForm, ItemFilters, Modal, FormField, RouteGuards…
    ├── pages/                 # Auth, Dashboard, Pantry, History, NotFound
    └── utils/                 # constants, formatting, client-side validation
```

**Design decisions**

- **Validation lives in middleware.** `validate(schema, 'body' | 'query' | 'params')` parses the request with Zod and stores the coerced result on `req.valid`. Controllers never handle raw input. Express 5 makes `req.query` read-only, which is why the parsed values go to `req.valid`.
- **Errors are handled in one place.** Express 5 forwards errors from async handlers automatically. The error handler turns `ApiError`, Mongoose validation and cast errors, duplicate-key errors and malformed JSON into consistent 4xx responses. Anything unexpected becomes a generic 500 and is logged.
- **Freshness is computed, not stored.** `expired`, `expiring` and `fresh` come from `expiryDate` and are added when the item is serialised. A stored value would go stale overnight. To filter by freshness, `expiryRangeFor()` converts the status into a date range, so the filtering happens in MongoDB.
- **Items are soft-closed.** A used or thrown-away item gets a new `status` and a `closedAt` date rather than being deleted. That's what makes the history page and the waste rate possible.
- **Queries match the indexes.** The main list query (`owner + status`, sorted by `expiryDate`) is covered by a compound index. Dashboard figures come from aggregation pipelines run in parallel.
- **In production, one server serves both.** With `NODE_ENV=production`, Express also serves the built React app and falls back to `index.html` for client-side routes.

## Getting started

### Prerequisites

- **Node.js 20+** and npm
- One of these for the database:
  - **Docker** (recommended): `docker compose up -d mongo`
  - a local MongoDB on `mongodb://127.0.0.1:27017`
  - a MongoDB Atlas connection string
  - **nothing**: use `npm run dev:memory` (see below)

### Install

```bash
git clone <this-repo-url> freshtrack
cd freshtrack
npm run install:all          # installs root, server and client dependencies
cp server/.env.example server/.env
```

Settings in `server/.env`:

| Variable | Default | Notes |
|---|---|---|
| `MONGO_URI` | `mongodb://127.0.0.1:27017/freshtrack` | Any MongoDB connection string |
| `JWT_SECRET` | dev fallback | **Required in production.** Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` | |
| `PORT` | `5000` | |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |

## Running the app

**Option A: with MongoDB (data persists)**

```bash
docker compose up -d mongo   # skip if you already have MongoDB
npm run seed                 # optional: loads a demo account with sample data
npm run dev                  # API on :5000, React app on :5173
```

**Option B: no database install (in-memory)**

```bash
npm run dev:memory
```

This starts an in-memory MongoDB and loads the demo data automatically. Everything is lost when you stop the process.

Then open **http://localhost:5173**. Log in with the demo account **`demo@freshtrack.app` / `demo1234`**, or create your own.

**Production build**

```bash
npm run build                                  # builds client/dist
NODE_ENV=production JWT_SECRET=... npm start   # serves the API and the React app on :5000
```

## API reference

All endpoints except auth require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check (reports DB connectivity) |
| `POST` | `/api/auth/register` | `{ name, email, password }` → `{ user, token }` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/items` | List items. Query: `q`, `category`, `location`, `freshness` (`expired`/`expiring`/`fresh`), `status` (`active`/`consumed`/`discarded`/`closed`), `sort` (`expiry`/`-expiry`/`name`/`newest`), `page`, `limit` (≤100) |
| `POST` | `/api/items` | Create an item |
| `GET` | `/api/items/stats` | Dashboard figures: freshness counts, per-category counts, 30-day outcomes and waste rate, use-soon list |
| `GET` | `/api/items/:id` | Get one item |
| `PATCH` | `/api/items/:id` | Partial update (unknown fields are rejected) |
| `PATCH` | `/api/items/:id/status` | `{ status: "active" \| "consumed" \| "discarded" }` |
| `DELETE` | `/api/items/:id` | Delete permanently (204) |

Example error response:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "quantity", "message": "Quantity must be greater than 0" },
      { "field": "expiryDate", "message": "Expiry date must be a valid date" }
    ]
  }
}
```

| Status | When |
|---|---|
| 400 | Validation failure, malformed JSON, invalid ObjectId |
| 401 | Missing, invalid or expired token; wrong credentials |
| 404 | Unknown route, or an item that doesn't exist or isn't yours |
| 409 | Email already registered |
| 429 | Too many login or register attempts (30 per 15 minutes per IP) |
| 500 | Unexpected error (details are logged on the server, not sent to the client) |

## Testing

```bash
npm test                    # server and client
npm test --prefix server    # API only
npm test --prefix client    # React only
```

**Server: 32 tests** (Vitest + Supertest + mongodb-memory-server, so no external database is needed)
- Auth: registration (password hashing, email normalisation), validation details, duplicate email (409), login, and an identical 401 for a wrong password and an unknown email so accounts can't be enumerated. Also the token checks on `/me`.
- Items: CRUD, default values, validation, malformed JSON, rejecting unknown fields on PATCH, invalid and unknown IDs, and **isolation between users**.
- Listing: default sort, filters for freshness, category and location, case-insensitive search, regex characters escaped in search, pagination, invalid query parameters.
- Status and stats: soft-close, restore, history, waste-rate maths, empty stats for a new user, use-soon ordering.
- Unit tests for the expiry boundaries (today, 3 days, 4 days), checking that `expiryRangeFor()` agrees with `freshnessOf()`.

**Client: 19 tests** (Vitest + React Testing Library + jsdom)
- `ItemForm`: blocks invalid input, sends trimmed and numeric values, shows server field errors next to the right input, shows a general error, pre-fills when editing.
- API client: headers and query string, `ApiError` mapping, network failure, non-JSON error bodies, logout on 401, 204 handling.
- Validation and formatting helpers.

**End-to-end check.** I scripted a Playwright walkthrough against the running app (real MongoDB in Docker). It covered 19 steps: the auth redirect, login and register validation, a duplicate email, logout, returning to the requested page after login, staying logged in after a refresh, filters, search, clearing filters, add, edit, used plus undo, delete with confirmation, history plus restore, the 404 page, the dashboard shortcut, the mobile layout, and logout on an invalid token. The screenshots below come from that run.

### Bugs found and fixed during development

- **The Jest test runner hung inside `beforeAll`.** The real error was `MongoServerSelectionError: Missing required sub-document 'driver' in the client metadata document`. The same connection worked in plain Node, which pointed at Jest's VM sandbox interfering with the MongoDB 7 driver's handshake. I moved the server tests to Vitest, which runs without that sandbox and offers the same `expect` API, so the tests didn't need rewriting. The client uses Vitest too, so the whole repo now has one test runner.
- **Ambiguous units.** In the UI, "1 l" read as "1 I" or "11". Litres now display as "L" (stored as `l`).
- **Inconsistent wording.** History badges said "Discarded" while the buttons and tabs said "Thrown away". Both now come from one label map.
- **A deprecation warning.** `express-rate-limit` warned about its default export. It's now imported by name.

## Screenshots

| Pantry with freshness status | Add item with validation |
|---|---|
| ![Pantry](docs/screenshots/pantry.png) | ![Validation](docs/screenshots/add-item-validation.png) |

| History | Undo after marking as used |
|---|---|
| ![History](docs/screenshots/history.png) | ![Undo toast](docs/screenshots/undo-toast.png) |

| Login with server error | Mobile |
|---|---|
| ![Login](docs/screenshots/login.png) | <img src="docs/screenshots/mobile-dashboard.png" width="260" alt="Mobile dashboard"> |

## AI development experience (Code0)

> **TODO (author):** fill in this section with your own Code0 sessions before submitting. Only describe work you actually did with Code0. The table below suggests tasks in this codebase that suit the extension. Replace each row with what you asked, what Code0 produced, what you checked yourself, and the result.

| # | Activity | How Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | *Understanding the application*: e.g. ask Code0 to explain how a request flows from `routes/item.routes.js` through `validate` → controller → model → `errorHandler` | _TODO_ | _TODO_ | _TODO_ |
| 2 | *API creation*: e.g. use Code0 to help build a new endpoint (such as `GET /api/items/stats` or a new `POST /api/items/:id/duplicate`) | _TODO_ | _TODO_ | _TODO_ |
| 3 | *Database integration*: e.g. review the aggregation pipeline in `getStats` or the compound index on `Item` | _TODO_ | _TODO_ | _TODO_ |
| 4 | *Debugging*: e.g. walk through the Jest ↔ MongoDB driver handshake failure described above | _TODO_ | _TODO_ | _TODO_ |
| 5 | *Testing / refactoring*: e.g. generate extra test cases for `ItemForm` or refactor `PantryPage` URL-state handling | _TODO_ | _TODO_ | _TODO_ |

## Known limitations

- **Freshness uses UTC days.** Expiry dates are stored as UTC midnight, and "today" is also measured in UTC. Far from UTC, an item can switch from "Expires today" to "Expired" a few hours earlier or later than local midnight. The fix is to send the user's time zone with each request.
- **Session handling is basic.** The JWT is kept in `localStorage`, which is simple but readable by any script on the page if an XSS bug ever appeared; an httpOnly cookie would be safer. There are no refresh tokens, and logging out only clears the token on the client, so it stays valid on the server until it expires.
- **No password reset or email verification.**
- **The rate limiter keeps counts in memory.** That's fine for one server process. Running several instances would need a shared store such as Redis.
- **The waste rate counts items, not amounts.** Throwing away one grape counts the same as a whole chicken.
- **Search is a case-insensitive regex on `name`.** That's fine for a household pantry of a few hundred items. A large dataset would need a MongoDB text or Atlas Search index.
- **Deleting is permanent.** A deleted item disappears from the history and stops counting towards the stats. Marking items as used or thrown away keeps them.
- **One test failure I couldn't reproduce.** In about 20 full runs, `server/tests/items.test.js` failed once while setting up, before any test ran, and the next runs all passed. The most likely cause is the in-memory MongoDB starting slowly on Windows. If it happens to you, run the tests again.
- **The browser walkthrough isn't in the repo.** The Playwright script was run locally, and its results are the screenshots above. The automated tests in the repo are the Vitest suites.

# Incident Tracker

Small engineering teams often track outages in chat, where the history gets lost. This app gives them one place to report an incident, follow its status and keep a timeline of what was done.

## Features

- Register and log in (JWT)
- Report, view, edit and delete incidents (only the reporter can delete)
- Severity levels and a status workflow: open → investigating → resolved, with reopen
- Timeline of status changes and notes
- Counts by status, filters, search and pagination

## Technologies and architecture

MongoDB (Mongoose), Express 5, React 19 (Vite), Node.js.

```
React (client/)  --/api, JSON + Bearer token-->  Express (server/)  -->  MongoDB

server/src
  routes/       URL to controller mapping
  middleware/   authentication and central error handling
  controllers/  request logic
  models/       schemas, validation, allowed status transitions
  app.js        builds the app (used by tests)
  server.js     connects to the database and listens
client/src
  api.js        all HTTP calls and the stored session
  components/   one file per screen
```

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Get a token |
| GET, POST | /api/incidents | List (status, severity, search, page) or create |
| GET | /api/incidents/stats | Counts by status |
| GET, PATCH, DELETE | /api/incidents/:id | Read, edit, delete |
| PATCH | /api/incidents/:id/status | Change status |
| POST | /api/incidents/:id/notes | Add a timeline note |

## Installation and execution

Requirements: Node.js 22 or later, and MongoDB (local or a MongoDB Atlas connection string).

```bash
npm run install:all
cp server/.env.example server/.env    # Windows: copy server\.env.example server\.env
```

Edit `server/.env`: set `MONGODB_URI` and a long random `JWT_SECRET`. Then run these in two terminals:

```bash
npm run dev:server
npm run dev:client
```

Open http://localhost:5173.

## Screenshots

![Login](docs/screenshots/1-login.png)
![Dashboard](docs/screenshots/2-dashboard.png)
![Incident detail](docs/screenshots/3-detail.png)

## Testing

`npm test` runs 9 API tests against a temporary MongoDB (downloaded automatically on first run). They cover login, validation, operator injection, protected routes, filtering, the status workflow, notes, stats, bad ids and delete permission.

The main browser flows (sign up, create, change status, add a note, edit, filter, delete, failed login, narrow screen) were also checked with a one-off browser script. There are no automated frontend tests in this repository.

## Known limitations

- Anyone who registers can see and edit every incident: there are no teams or roles.
- The token is kept in localStorage, so a script injection flaw would expose it. An httpOnly cookie would be safer.
- Logging out does not revoke the token; it expires after 8 hours.
- No live updates: reload to see other people's changes.
- Two people editing the same fields at once: the last save wins.
- The timeline is stored inside the incident document, which suits short timelines only.
- Search uses a regular expression and will slow down on large data.
- Not deployed; production hosting of the built frontend is not set up.

## AI assistance

The initial version of this project was generated with Claude (Anthropic).

## Code0 usage experience

_To be completed: 3–5 development activities done with the Code0 VS Code extension._

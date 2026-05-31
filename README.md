# Justbridge Killer

Automated elimination game platform for Justbridge AGH. Players register during the brief intake phase, receive a unique elimination code, and—once the admin locks registration—enter a fully automated assassin-style game with live leaderboards, elimination tracking, and rich bridge-inspired visuals.

## Project Structure

- `backend` — Flask API, SQLite persistence, game engine, CLI helpers, tests.
- `frontend` — Vite + React single-page app with React Query, modern styling, and responsive design.
- `Makefile` — Convenience commands for common workflows.

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+

### Installation

```bash
make setup
```

### Environment

Copy `backend/env.example` to `backend/.env` (or load vars via shell) and adjust:

- `SECRET_KEY` — Flask session secret.
- `ADMIN_EMAIL` — Email that will be treated as the sole admin account.
- `DATABASE_URL` — Defaults to SQLite stored in `backend/instance/app.db`. On Railway, use the Postgres `DATABASE_URL`.
- `CORS_ORIGINS` — Comma-separated origins allowed to call the API (`*` allows every origin and is the default).
- `FRONTEND_DIST` — Path to the built frontend. Usually only needed outside Docker.

### Run the Stack

Terminal 1 (API):

```bash
make backend
```

Terminal 2 (Frontend):

```bash
make frontend
```

Open http://localhost:5173.

### Run With Docker

Build and run the whole app as one service:

```bash
docker compose up --build
```

Open http://localhost:8080. The container builds the React frontend, serves it from Flask, and exposes the API under `/api`.

## Game Flow

1. **Registration phase** — Players register with email, nickname, and password. Passwords are stored as hashes, never as plaintext. Each account receives an auto-generated 10-character elimination code. The admin registers first using the configured `ADMIN_EMAIL`.
2. **Registration lock** — Admin visits the dashboard and clicks *Close registration*. The backend locks enrollment (one-way) and assigns all active players into one closed target loop. Nobody targets themselves, and at most one active player targets any given active player.
3. **Active play** — Players log in to view their code and current target. When they eliminate the target in real life, they submit the target’s code. The system validates the kill, updates rankings, and hands the killer the victim’s former target. Example: if A targets B and B targets C, then after A eliminates B, A targets C.
4. **Elimination & rankings** — Eliminated players can still log in but only see their elimination status, the leaderboards, and live elimination feed. Public visitors (no login) can monitor both the active leaderboard and the full historical standings.

## Admin Tools

- **Close registration** — One-click, one-way action that also generates the initial target cycle.
- **Reassign targets** — Optional corrective action if the admin needs to rebuild assignments mid-game.
- **Player overview** — Snapshot of every player’s code, status, and current target for manual arbitration.

## Testing & Tooling

- Backend tests: `make test-backend`
- Frontend unit tests: `make test-frontend`
- Dev seed data (admin + fake players): `make seed`

## Railway Setup

1. Create a new Railway project from this repository.
2. Add a PostgreSQL database in Railway.
3. Deploy the app service from the repository root. Railway will detect the root `Dockerfile`.
4. In the app service variables, set:

```env
SECRET_KEY=<long-random-string>
ADMIN_EMAIL=<your-admin-email>
DATABASE_URL=${{Postgres.DATABASE_URL}}
CORS_ORIGINS=https://<your-railway-domain>
```

`PORT` is provided by Railway automatically. Do not set `FRONTEND_DIST` on Railway unless you changed the Dockerfile; the container sets it to `/app/frontend/dist`.

After deploy:

1. Open the Railway app URL.
2. Register using the email from `ADMIN_EMAIL`; that account becomes admin.
3. Let players register.
4. Use the admin dashboard to close registration. This creates the target loop.

## Security Notes

Passwords are hashed with Werkzeug before being written to the database. Keep `SECRET_KEY` private and unique per deployment. Railway should run the app over HTTPS, which is required for safe session cookies in real use.

## Credits

- Inspired by the original “boom-killer” concept (https://bitbucket.org/fedox8/boom-killer/src/master/).
- Design tailored for Justbridge AGH with a modern bridge-themed UI, leveraging the club’s suit colors and custom logo artwork.

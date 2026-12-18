# ShipSafe

**Most deployment checklists trust you. ShipSafe asks for proof.**

ShipSafe is a MERN application that shows how ready a project is for deployment. You answer eight checks, ShipSafe tests some of them itself, and you get a score, a list of blockers and clear next steps.

Every project is drawn as a ship, and every check is a compartment. Missing checks flood, so a badly prepared project sits lower in the water.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Projects:** create, edit, view and delete.
- **Proof, not ticks:** manual checks need a short note, and a database backup must be 7 days old or newer.
- **Health check:** the server calls your health address and expects a 2xx status.
- **Package scan:** looks up the dependencies in your `package.json` in [OSV.dev](https://osv.dev), a public vulnerability database.
- **Readiness score and verified share:** see how much of the score ShipSafe tested itself.
- **Critical blockers:** a project missing a critical check is Blocked, even with a score of 85.
- **History and comparison:** see what was fixed, what broke and what is left.

| Assessment result | Comparison |
|---|---|
| ![Result](docs/screenshots/result.png) | ![Comparison](docs/screenshots/compare.png) |

## Technologies

React, Vite, Tailwind CSS, React Router, Axios, Node.js, Express, MongoDB, Mongoose, Vitest and Supertest.

## Run it locally

You need Node.js 22 or newer.

### Quick demo, with no database setup

This uses a temporary MongoDB with sample data. The first run downloads MongoDB (about 880 MB), and everything is erased when you stop it.

```
cd server
npm install
npm run demo
```

In a second terminal:

```
cd client
npm install
npm run dev
```

Open http://localhost:5173.

### With your own MongoDB

1. Create a free MongoDB Atlas cluster and copy its connection string.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.
3. In `server`, run `npm install`, then `npm run dev`.
4. Optional: run `npm run seed` to add sample projects to an empty database.
5. Start the client as shown above.

### Tests

```
cd server
npm test
```

The tests cover the scoring rules, comparison, automatic checks and main API routes. The API tests run against a real temporary MongoDB.

## Architecture

```
React client  ->  Express routes  ->  controllers  ->  services  ->  Mongoose models  ->  MongoDB
                                                          |
                                                          +-> health address, OSV.dev
```

| Path | Purpose |
|---|---|
| `server/src/services/checklist.js` | The eight checks, their weights and advice |
| `server/src/services/responses.js` | Validates answers and runs the automatic checks |
| `server/src/services/scoring.js` | Calculates the score, status and blockers |
| `server/src/services/compare.js` | Compares two assessments |
| `server/src/services/checks/` | The health and package checks |
| `server/src/middleware/errorHandler.js` | Turns every error into a clear JSON response |
| `client/src/components/Ship.jsx` | Draws the ship from the check results |
| `client/src/pages/` | Dashboard, project, assessment, result and comparison |

### Scoring

- **Score** = completed weight / applicable weight x 100. Checks that do not apply are left out.
- **Verified** = the share of completed weight that ShipSafe tested itself.
- **Critical checks:** tests, environment variables, backup and rollback plan. In Staging and Production, missing any of them means Blocked. In Development they only warn.
- Otherwise: 80 or more is Ready for review, 50 to 79 is Needs attention, and below 50 is High risk.

The server calculates the score, so the browser cannot send a fake one.

### API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Is the API running? |
| GET | `/api/checklist` | The eight checks |
| GET | `/api/dashboard` | Totals, projects and recent assessments |
| GET, POST | `/api/projects` | List or create projects |
| GET, PUT, DELETE | `/api/projects/:id` | Read, update or delete a project and its assessments |
| GET, POST | `/api/assessments` | List (filter with `?projectId=`) or run assessments |
| GET | `/api/assessments/:id` | Read one assessment |
| GET | `/api/assessments/compare?from=&to=` | Compare two assessments of one project |

## Deployment

- **API on Render:** root directory `server`, build command `npm install`, start command `npm start`. Set `MONGODB_URI` and `CLIENT_URL` (the Vercel address, with no slash at the end).
- **Client on Vercel:** root directory `client`. Set `VITE_API_URL` to the Render address followed by `/api`.

## Known limitations

- There are no user accounts, so anyone with the link can change the data.
- Manual checks still rely on an honest note. The verified share makes that visible.
- The package scan covers npm `dependencies` only. It checks the lowest version each range allows, not the installed version in a lockfile.
- Any known vulnerability fails the package scan, whatever its severity.
- The health check does not follow redirects and refuses private addresses.
- A high score shows preparation. It does not guarantee a safe deployment.

## AI development experience

<!-- TO DO: complete this section after doing the tasks in docs/code0-tasks.md. Describe only what really happened. -->

The first version was built with help from Claude Code. Code0 was then used for the tasks below.

| Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|
| TO DO | | | |
| TO DO | | | |
| TO DO | | | |

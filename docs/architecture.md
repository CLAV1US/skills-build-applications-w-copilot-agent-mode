# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions.

Record your plan here before editing code.

- Presentation tier decision: Use React components under `octofit-tracker/frontend/src/components` for the four capability screens and a shared API client module for relative `/api` requests. Preserve React Router routes and Bootstrap layout, and render explicit loading, empty, success, and accessible error states.
- Logic tier decision: Keep Express route handlers thin and put validation, persistence coordination, aggregation, and suggestion selection in `octofit-tracker/backend/src/services`. Return deliberate 4xx responses for invalid input or missing resources; only use 500 responses for unexpected server failures.
- Data tier decision: Define required fields and references in Mongoose models, keep team membership as an array of user ObjectIds, and make seed operations idempotent with stable demo identifiers. Continue to preserve unrelated application data.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes` before creating a record; reject malformed or missing ObjectIds and references with 4xx responses. Let the service verify both referenced documents exist, compute positive points from the submitted minutes or activity type, and set `occurredAt` when creating the record.
- Team management approach: Require a non-empty `name` and `mascot`, default `members` to an empty array, and preserve submitted and listed team fields. Validate submitted member ObjectIds as needed and expose members consistently as IDs.
- Leaderboard approach: Aggregate activity `points` by team, join the team name, sort descending by `totalPoints`, break exact ties by team name deterministically if needed, and assign 1-based ranks after sorting.
- Workout suggestions approach: Resolve the seeded or existing user by email, derive the user's focus from fitness goal or recent activity pattern, select matching workouts, and include a reason tied to the matched goal or activity. Return a deliberate 4xx for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Meaning: Mongoose validation and idempotent seed behavior are failing or passing independently. Required-field failures indicate incomplete model schemas; seed-count or link-migration failures indicate seed logic or referential setup problems.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Meaning: Route/service behavior for activities, teams, leaderboard, and workout suggestions is failing or passing. A `501` means the service still uses its starter placeholder; empty or incorrect bodies indicate missing list, aggregation, or matching logic.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Meaning: Presentation contracts are failing or passing for API rendering and accessibility. Missing text or roles means components omit success, loading, empty, or error UI; missing fetch calls means a capability does not use the API contract.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Meaning: Confirms Express route and Mongoose TypeScript types compile without emitting files.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Meaning: Confirms React, Router, API typing, and Vite production bundling compile successfully.

Run the data suite first, then the API suite, and then the frontend suite. Rerun the relevant build after each tier reaches its contract tests, and finish with both build commands.

## Manual integration verification

- Activities displayed the seeded run and cycle records.
- Teams displayed Octocats and Robocats with one member each.
- The leaderboard displayed Octocats with 40 points and Robocats with 25 points.
- Workout suggestions displayed the Intervals workout for the seeded Mona user.
- While the API was stopped, Activities displayed `Unable to load activities`. After the API restarted, the seeded activities loaded again.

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

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision:
  Use route components in `octofit-tracker/frontend/src/components` to fetch their capability's `/api` data through the shared `getJson` client. Keep loading, empty, and failure states accessible with a status message, capability-specific empty text, and an alert. Preserve the existing React Router routes and relative API paths.
- Logic tier decision:
  Keep Express routes thin and put contract validation, reference checks, aggregation, and workout selection in `octofit-tracker/backend/src/services/octofitService.ts`. Forward service errors to the existing Express error handler so invalid input produces a deliberate 4xx rather than a cast-error 500.
- Data tier decision:
  Define the required Mongoose fields in the existing models, default team members to an empty array, and retain the seed script's idempotent behavior. Data-tier validation must establish the model contract before API behavior is implemented.
- Activity tracking approach:
  Validate `userId`, `teamId`, `type`, and `minutes`; verify both IDs are well formed and resolve to existing users and teams; then create an activity with the submitted user/team/type/minutes plus computed points and an occurrence timestamp. Reject invalid or missing references with a deliberate 4xx and leave no activity behind.
- Team management approach:
  Require a team name, preserve the submitted name and mascot, and retain members as ObjectIds. Create teams through the service so invalid input is rejected with `400`; list teams without changing their submitted data.
- Leaderboard approach:
  Aggregate activity points by team, include teams with their summed totals, sort highest total first, and assign a 1-based rank. Return only the contract fields `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach:
  Resolve the requested email to a seeded user, compare the user's fitness goal and recent activity pattern with workout focuses, and return the best match first. Include a reason that explains the match; return a deliberate 4xx when no user matches.

## Test plan

Record the commands you run and what each failure means.

### Observed baseline

- Data tier: `4 failed, 1 passed` in `tests/data.contract.test.ts`. The failures show that the User, Team, Activity, and Workout schemas do not yet enforce their required fields. The Team test's members-default assertion passes before the missing-name assertion fails. The passing seed test confirms the current seed behavior is already idempotent and preserves unrelated fixtures.
- API tier: `4 failed` in `tests/api.contract.test.ts`. Invalid activity and team creation currently return `501`, so the service does not yet perform contract validation. The leaderboard returns no entries, and workout suggestions do not yet provide the required match explanation.
- Frontend tier: `15 failed` in `tests/app.contract.test.tsx`. The route components still render the shared implementation-pending placeholder, so they neither fetch and display capability data nor expose loading, empty, or error states.
- Backend and frontend builds were not run in the observed baseline, so no build pass/fail result is claimed here.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Run first after changing Mongoose schemas.
  - The contract test should pass for required fields and Team members defaults, while the existing seed test should continue to pass.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Run after the data contract passes and the service behavior is implemented.
  - The test verifies valid create/list flows, deliberate 4xx responses for malformed or unknown references, leaderboard ordering/ranks, and workout matching/reasons.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Run after the API contract passes and the route components are implemented.
  - The test verifies API rendering, the specific workout email request, accessible loading status, meaningful empty states, and accessible API-error alerts.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after the backend contract tests pass to check TypeScript compilation and the backend's production build.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run after the frontend contract tests pass to check TypeScript compilation and the Vite production build.

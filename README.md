# Molinex Web Application

Molinex is a web application for the operational management of rice mills. It supports the traceability of raw material receptions, production batches and processes, quality and waste records, machinery, and maintenance activities.

This repository contains the Vue single-page application developed by the Vanguard team for the Web Applications course.

## Current scope

The integrated application currently includes:

- **Production Management:** raw material receptions, production batches, production processes, traceability, and production history.
- **Quality and Yield Control:** quality assessments and waste records associated with production processes.
- **Asset and Maintenance Management:** machinery inventory and preventive and corrective maintenance records.
- **Identity and Access Management:** sign-in, sign-up, sign-out, session recovery after a reload, user administration, role assignment, own profile, and route and action authorization by permission.
- **Commercial Engagement:** public plan catalog, value proposition and commercial inquiry form, available without signing in.
- **Operational Intelligence:** monitoring, readings, anomalies, alerts, and recommendations according to the active subscription.
- **Reporting and Analytics:** operational and quality reports for users whose role and subscription allow them.
- **Shared Kernel:** reusable domain value objects, HTTP infrastructure, presentation components, application shell, internationalization, and common utilities.

The application consumes the real ASP.NET Core REST API from the `molinex-backend` repository. The old JSON Server and the `molinex-platform` mock are not part of the runtime. See [Real API and local connection](#real-api-and-local-connection).

## Technology stack

| Concern | Technology |
| --- | --- |
| Frontend framework | Vue 3 with Composition API and `<script setup>` |
| Build tool | Vite |
| State management | Pinia setup stores |
| Routing | Vue Router |
| UI components | PrimeVue, PrimeFlex, and PrimeIcons |
| HTTP client | Axios |
| Internationalization | Vue I18n |
| Development API | ASP.NET Core (`molinex-backend`) |
| Testing | Node.js test runner |

## Architecture

The source code is organized by bounded context and DDD-inspired layers:

```text
src/
├── production-management/
├── quality-yield-control/
├── asset-maintenance-management/
├── iam/
├── commercial-engagement/
├── shared/
│   ├── domain/model/
│   ├── infrastructure/
│   └── presentation/
├── locales/
├── router.js
├── pinia.js
└── main.js
```

Each business bounded context is divided into:

- `domain/model`: entities, value objects, and domain rules.
- `infrastructure`: REST API clients and assemblers.
- `application`: Pinia stores and application coordination.
- `presentation`: Vue components, views, and route definitions.

Domain concepts shared across bounded contexts belong in `src/shared/domain/model`. Views communicate with their store and do not call API clients directly.

## Prerequisites

- Node.js 24.20 LTS or newer.
- npm, included with Node.js.
- The `molinex-backend` repository configured with its local MySQL database and running on port `5080`.
- A PrimeUI Community license key provided to the team.

## Local setup

Clone the repository and install its dependencies:

```powershell
git clone https://github.com/Vanguard-app-web/molinex-webapp.git
Set-Location molinex-webapp
npm ci
```

`npm install` works as well; `npm ci` restores exactly what `package-lock.json` records.

Create `.env.local` from the committed template:

```powershell
Copy-Item .env.example .env.local
```

Set the team PrimeUI key in `.env.local`:

```env
VITE_PRIME_UI_LICENSE_KEY="<provided-license-key>"
```

Files matching `*.local` are ignored by Git. Do not commit the license key or other credentials.

Without a key the application still runs, but PrimeVue prints `PrimeUI license is not configured` in the console and shows an "Invalid PrimeUI License" badge. The key is never part of the repository or of any package.

## Run locally

Run the backend and frontend in separate terminals.

1. In the `molinex-backend` folder, start the configured ASP.NET Core API:

   ```powershell
   dotnet run --urls http://localhost:5080
   ```

   Verify `http://localhost:5080/health` before starting the frontend.

2. In the `molinex-webapp` folder, start the Vue application:

   ```powershell
   npm run dev
   ```

   Open the local URL printed by Vite, normally `http://localhost:5173`.

`.env.development` already points to `http://localhost:5080/api/v1`. To use another backend address, set the variable in the shell (it takes precedence over the `.env` files) or in `.env.local`:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:5090/api/v1"
npm run dev -- --port 5174
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the Vite development server. |
| `npm test` | Runs the automated domain, infrastructure, store, translation and integration tests (Node.js test runner, no extra dependencies). |
| `npm run build` | Creates the production bundle in `dist/`. |
| `npm run preview` | Serves the production bundle locally for verification. |

## Real API and local connection

The API contract lives in `molinex-backend`. The frontend uses these paths under `VITE_API_BASE_URL`:

| Variable | Default path | Used by |
| --- | --- | --- |
| `VITE_RAW_MATERIAL_RECEPTIONS_ENDPOINT_PATH`, `VITE_PRODUCTION_BATCHES_ENDPOINT_PATH`, `VITE_PRODUCTION_RECORDS_ENDPOINT_PATH` | `/raw-material-receptions`, `/production-batches`, `/production-records` | Production Management |
| `VITE_QUALITY_ASSESSMENTS_ENDPOINT_PATH`, `VITE_WASTE_RECORDS_ENDPOINT_PATH` | `/quality-assessments`, `/waste-records` | Quality and Yield Control |
| `VITE_MACHINES_ENDPOINT_PATH`, `VITE_MAINTENANCE_RECORDS_ENDPOINT_PATH` | `/machines`, `/maintenance-records` | Asset and Maintenance Management |
| `VITE_IAM_SIGN_IN_ENDPOINT_PATH`, `VITE_IAM_SIGN_UP_ENDPOINT_PATH`, `VITE_IAM_SIGN_OUT_ENDPOINT_PATH`, `VITE_IAM_USERS_ENDPOINT_PATH`, `VITE_IAM_PROFILE_ENDPOINT_PATH` | `/iam/sign-in`, `/iam/sign-up`, `/iam/sign-out`, `/iam/users`, `/iam/profile` | Identity and Access Management |
| `VITE_COMMERCIAL_PLANS_ENDPOINT_PATH`, `VITE_COMMERCIAL_VALUE_PROPOSITION_ENDPOINT_PATH`, `VITE_COMMERCIAL_INQUIRIES_ENDPOINT_PATH` | `/commercial/plans`, `/commercial/value-proposition`, `/commercial/inquiries` | Commercial Engagement |

The Identity and Commercial paths default to the values above when the variable is absent. `.env.production` points to the deployed C# API; runtime credentials, database settings, and Stripe secrets belong to the backend deployment and must never be added to this repository.

## Access control

- Visitors can open the value proposition (`/value-proposition`), the plans (`/plans`), the inquiry form (`/contact`), sign-in (`/sign-in`) and sign-up (`/sign-up`). Every other route requires a session; a visitor is sent to sign-in and returns to the requested page afterwards.
- A signed-in user who lacks the permission of a route sees the access-denied page. Links the user cannot use are hidden, and the API enforces the same rules independently.
- The session survives a page reload: only the opaque access token is kept in `localStorage` (never a password). On start the token is checked against the API. If the API rejects the token, or after sign-out, the session and every private datum are discarded and the page reloads at sign-in so the other modules also drop what they held in memory.
- One Axios interceptor, installed by `BaseApi` on each API instance, sends `Authorization: Bearer <token>` only to the API origin.

| Route | Permission |
| --- | --- |
| Read pages of Production, Quality and Assets | `VIEW_OPERATIONAL_INFORMATION` |
| Pages that register or edit production, quality or waste data | `MANAGE_PRODUCTION` |
| Pages that register machines or maintenance | `MANAGE_MAINTENANCE` |
| `/users`, `/users/new`, `/users/:id/edit`, `/users/:id/role` | `MANAGE_USERS` |
| `/operational` | `VIEW_OPERATIONAL_INFORMATION` and the `OPERATIONAL` plan benefit |
| `/reports` | `VIEW_REPORTS` and the `REPORTS` plan benefit |
| `/profile` | any signed-in user |

| Role | Permissions |
| --- | --- |
| `ADMINISTRATOR` | `MANAGE_USERS`, `VIEW_OPERATIONAL_INFORMATION`, `VIEW_REPORTS` |
| `MAINTENANCE_TECHNICIAN` | `MANAGE_MAINTENANCE`, `VIEW_OPERATIONAL_INFORMATION` |
| `PRODUCTION_OPERATOR` | `MANAGE_PRODUCTION`, `VIEW_OPERATIONAL_INFORMATION` |

The permissions returned by the API take precedence over the frontend default matrix. Private module access also requires an active subscription with the corresponding `PRODUCTION`, `QUALITY`, `ASSETS`, `OPERATIONAL`, or `REPORTS` benefit.

### Local data and accounts

The frontend does not ship accounts or business data. Use accounts created through the configured C# backend and its local MySQL database. Keep local credentials outside Git.

### Decisions and limitations

- Authentication, permissions, subscription state, and plan benefits are enforced by the backend. Menu filtering improves the interface but is not a security boundary.
- Public plan selection and paid registration depend on the backend Stripe sandbox configuration. Secret keys and webhook secrets never belong in Vite variables.
- Email verification, password recovery, and multi-factor authentication are outside the current frontend scope.
- The technician of a maintenance record is still typed as a name; linking `TechnicianReference.principalId` to the signed-in user is not part of this scope.

## Quality checks

Before opening a pull request, run:

```powershell
npm test
npm run build
```

To build and preview the production bundle against the local C# API without touching `.env.production`, override the API address in the shell (this never sends a request to the deployed API):

```powershell
$env:VITE_API_BASE_URL = "http://localhost:5080/api/v1"
npm run build
npm run preview
```

Also verify the affected user flows in both English and Spanish while the real API is running.

### Operations and subscription validation

- [Operational reading acceptance scenarios](docs/qa/operational-reading-acceptance.md)
- [Alert acknowledgement acceptance scenarios](docs/qa/alert-acknowledgement-acceptance.md)
- [Frontend subscription feature checks](docs/qa/subscription-feature-access.md)
- [Executed frontend test and build results](docs/qa/operations-subscription-results.md)
- [Frontend handoff and post-deployment checks](docs/release/frontend-validation-handoff.md)

## Collaboration workflow

Development follows Git Flow with feature branches and pull requests into `develop`. Commit messages follow Conventional Commits. See [CONTRIBUTING.md](CONTRIBUTING.md) for the complete workflow.

## Project documentation

- [Architecture Decision Records](docs/adrs.md) document the decisions implemented in this codebase.
- [CHANGELOG.md](CHANGELOG.md) records the contents of each release.
- Business requirements, architecture diagrams, EventStorming models, and other report artifacts are maintained in the [Molinex Applications Web report](https://github.com/Vanguard-app-web/molinex-report-apweb).

## License

This project is licensed under the MIT License. See [LICENSE.md](LICENSE.md).

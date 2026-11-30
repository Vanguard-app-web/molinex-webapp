# Executed frontend operations and subscription validation

## Revision and method

Recorded on 30 November 2026 for Brayan's 26-task validation plan.

- Base develop revision is `d98828519d3f261e7af17bc6373e2a26c0b28cac`.
- Automated test and build inputs were executed at `d6e717a`, after tasks 01 through 20.
- Documentation tasks 21 through 26 do not change those test or build inputs.
- Node.js is `v24.20.0`. Existing installed dependencies were used.
- Every new API interaction uses the in-memory Axios adapter. Modules are loaded through Vite.
- Backend code, API endpoints, payloads, environments, dependencies, migrations and production source are preserved.

The source tree object remains `6a20a1c8c93a5db9e12069854c7217b3b1b71f0d`, identical to base develop.

## Commands and observed results

```powershell
node --test "tests/operations-subscription/*.test.js"
npm test
npm run build
git diff --name-only origin/develop...HEAD
git log --reverse --format="%h %an <%ae> %s" origin/develop..HEAD
```

| Run | Tests | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Existing base suite | 233 | 233 | 0 | 0 |
| New validation cases | 40 | 40 | 0 | 0 |
| Complete suite with this plan | 273 | 273 | 0 | 0 |

The complete run also reported zero cancelled and zero todo tests. The production build completed successfully.

Each of tasks 01 through 20 was executed independently before its commit. Documentation links were checked against existing repository files.

## Incremental coverage

| Tasks | New cases | Additional verification |
| --- | ---: | --- |
| 01 through 04 | 8 | Raw query contracts, frozen drafts and dates, encoded acknowledgement ids, all-method HTTP and network failures |
| 05 through 09 | 10 | Out-of-order collection completion, populated-to-empty transitions, individual and malformed collection failures, retry timing and every competing action during busy |
| 10 through 14 | 10 | Identity replacement while reloading, response-controlled fields, preserved snapshots on write failure, invalid confirmation bodies and independent delivery transitions |
| 15 through 20 | 12 | All module prefixes, missing user variants, exact cache boundary, forced request reuse and rejection, value-object identities, A to B to A generation isolation and stale-benefit removal |

The existing operational and subscription tests remain in place. New cases focus on detailed transitions and boundaries absent from those earlier cases.

## Diagnostics

The complete parallel suite emitted four Vite WebSocket port warnings. All 273 tests passed. The new Vite helpers disable their WebSocket server. Existing helpers and production configuration were preserved.

Vite warned about chunks above 500 kB after minification. The build still passed. The main output chunk was approximately 959.97 kB, with approximately 208.84 kB gzip. Optimization is outside this validation plan.

## Evidence boundaries and findings

Tests confirm frontend behavior under controlled transport. They do not certify real notification delivery, payment completion, HTTP authorization, MySQL persistence, tenant isolation or the deployed application.

The current subscription path mapping is exact and case-sensitive. The base guard does not yet consult the subscription store. The earlier guard and paid-registration changes remain in separate shared features. Their later integration requires reviewing the combined source and recounting contributions.

The last documented state of the second new-customer purchase is PENDING_PAYMENT. This plan performs no real purchase lookup, webhook, payment or business write.

## Log integrity

Logs are retained outside Git in the task's temporary evidence folder.

| Log | SHA256 |
| --- | --- |
| full-test.log | `66f5881d6d6aecf0786bf8c7c19d4076585903697d3dbfc74eaf362ec59187a4` |
| build.log | `a8379b732750f941a389f1e444f313f49a356690423e38578387b8623d015d28` |

## Acceptance guides

- [Operational reading scenarios](operational-reading-acceptance.md)
- [Alert acknowledgement scenarios](alert-acknowledgement-acceptance.md)
- [Subscription feature checks](subscription-feature-access.md)

Browser scenarios in those guides remain proposed unless explicitly identified as executed automated cases. Final handoff and post-deployment checks are prepared in the next task.

# Frontend validation handoff and post-deployment checks

## Handoff scope

Brayan's validation plan contains 26 work commits in `feature/operations-subscription-validation`. Changes are restricted to tests, documentation and README links. Production source and application contracts remain at base `d988285`.

The [executed results](../qa/operations-subscription-results.md) record 40 new cases, 273 passing total tests and a successful build. Transport is simulated. Browser scenarios and deployed checks below are proposed.

## Before integration

1. Review the 26 commits against tasks 01 through 26 of the PDF plan.
2. Confirm author and committer are brayanjk22 with the team's recorded UPC email.
3. Compare the diff against current develop. Only tests/, docs/ and README.md belong to this plan.
4. Review overlapping work from Luisa and Antony without replacing their files.
5. Run npm test and npm run build on the exact candidate revision if integration changes test or build inputs.
6. Preserve the individual commits when integrating the person's PR.
7. Recount each contributor after integration, including merges when comparing with the PDF's baseline.

The verified baseline for Brayan is 18 commits including merges. The expected feature total is 44 after adding these 26 work commits, before a new merge attributed to Brayan. The two earlier commits in separate shared features are outside this baseline-to-feature range. Integrating them later changes the accumulated total.

## Information Fabricio needs

| Item | Handoff value |
| --- | --- |
| Feature | feature/operations-subscription-validation |
| Base | d988285 |
| Production source tree | 6a20a1c8c93a5db9e12069854c7217b3b1b71f0d |
| New automated cases | 40 |
| Total passing tests in the recorded run | 273 |
| Known build diagnostic | Chunk above 500 kB after minification |
| Known test diagnostic | Four WebSocket port warnings in the existing parallel suite |
| Actual HTTP, database and payment checks | Pending |
| Final deployment | Fabricio after the team's validated PRs are integrated |

Record the final PR, commit and deployed URL in the team's existing release record once they are available. Never infer deployment from an open PR.

## Before Fabricio deploys

- Confirm Luisa, Antony and Brayan have completed their agreed validation work.
- Identify the exact integrated revision and its passing checks.
- Confirm the existing deployment process and permitted target environment.
- Preserve backend data, endpoints, configuration and migrations.
- Preserve the deployed application until the team authorizes the publication.
- If deployment requires an unplanned code or environment change, review that scope before proceeding.

Deployment itself does not require an empty commit.

## Proposed post-deployment smoke checks

| Check | Expected observation | Evidence to record |
| --- | --- | --- |
| Entry page | The published frontend loads its assets | URL, revision, time and screenshot |
| Direct route and refresh | Existing SPA fallback loads the requested public route | Route and HTTP result |
| Browser console | No new asset or module-loading error | Console observation |
| API reachability | Authorized read-only requests reach the existing API | Endpoint, status and sanitized response |
| Existing protected session | Authorized module data renders under an existing approved account | Role and read-only result |
| Subscription restrictions | Existing role and plan handling match the integrated version | Route, expected access and observation |

Avoid creating purchases, submitting payments, registering accounts or writing business records during these deployment smoke checks. If credentials are unavailable, record the protected checks as pending.

## Unresolved product evidence

The second new-customer purchase was last documented as PENDING_PAYMENT. This validation plan did not query or complete it. A real payment, webhook, registration, login and cross-mill isolation run requires separate authorization and evidence.

The base guard and menu do not yet integrate all subscription and module navigation work. The earlier guard feature remains separate. Fabricio must identify the combined integrated version before recording final acceptance.

## Local reproduction

```powershell
npm test
npm run build
node --test "tests/operations-subscription/*.test.js"
```

See the [reading guide](../qa/operational-reading-acceptance.md), [acknowledgement guide](../qa/alert-acknowledgement-acceptance.md) and [subscription guide](../qa/subscription-feature-access.md) for focused scenarios.

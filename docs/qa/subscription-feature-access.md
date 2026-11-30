# Frontend subscription feature access checks

## Scope

This plan checks the existing subscription model and Pinia store from base `d988285`. Its production files are preserved. A response that the store accepts as active must contain state ACTIVE, a string planCode and an array of features.

The pure feature predicate and the response validator have separate responsibilities. The predicate checks state and feature membership. The store validates the response before exposing it.

## Current path mapping

| Path prefix | Feature |
| --- | --- |
| /production | PRODUCTION |
| /quality | QUALITY |
| /assets | ASSETS |
| /operational | OPERATIONAL |
| /reports | REPORTS |

Nested paths, query strings and fragments keep the same module. Similar prefixes such as /production-other remain outside the map. Routes with no required feature remain eligible for the existing role and authentication rules.

The mapping in the base revision recognizes exact lowercase module names. Case normalization and percent-encoded route handling are outside this validation plan.

## Executed checks

| Task | Incremental coverage | File |
| --- | --- | --- |
| 15 | All five modules, unrelated prefixes, missing paths and exact active feature membership | [feature rules](../../tests/operations-subscription/15-subscription-feature-rules.test.js) |
| 16 | Missing user variants and explicit cleanup followed by a late failure | [cleanup](../../tests/operations-subscription/16-subscription-cleanup.test.js) |
| 17 | Controlled-clock cache at 9999 ms and 10000 ms, then failure and immediate retry | [cache boundary](../../tests/operations-subscription/17-subscription-cache-boundary.test.js) |
| 18 | Forced and ordinary callers share one transport operation and recover after rejection | [concurrency](../../tests/operations-subscription/18-subscription-forced-concurrent.test.js) |
| 19 | Scalar and value-object ids, and an A to B to A race that rejects an old generation | [owner isolation](../../tests/operations-subscription/19-subscription-owner-isolation.test.js) |
| 20 | HTTP, network and malformed responses remove previously cached benefits | [denied entitlements](../../tests/operations-subscription/20-subscription-denied-entitlements.test.js) |

Each file contains two passing cases. These twelve cases extend [the six existing subscription tests](../../tests/subscription-store.test.js). The clock is mocked with Node test tools and restored after each case.

## Acceptance matrix

- ACTIVE with the required feature permits the model predicate.
- ACTIVE without the feature denies it.
- INACTIVE, SUSPENDED, missing or invalid entitlement data grants no module benefit.
- No user clears cached entitlement state without an HTTP request.
- A forced refresh consults the transport despite a recent success.
- Concurrent requests for the same owner reuse one in-flight lookup.
- A response from an older generation cannot replace the current owner's access.
- A failed refresh removes stale benefits and allows a retry.

## Integration limits

The guard in base `d988285` evaluates authentication and roles. It does not yet invoke the subscription store. The two commits from the earlier guide remain separate in their own shared features, including guard commit `233a580`. This validation feature does not incorporate those production changes.

Passing these model and store tests does not certify enforcement through the application router, menu or backend. Those integration checks remain a separate team responsibility.

No backend permissions, API endpoints, payloads or production files were modified.

## Execution

```powershell
node --test "tests/operations-subscription/1[5-9]*.test.js" tests/operations-subscription/20-subscription-denied-entitlements.test.js
```

Sources are [subscription-access.js](../../src/commercial-engagement/domain/model/subscription-access.js) and [subscription.store.js](../../src/commercial-engagement/application/subscription.store.js). Full-suite results are recorded separately after execution.

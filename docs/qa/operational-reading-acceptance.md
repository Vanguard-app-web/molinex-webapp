# Operational reading acceptance scenarios

## Version and evidence

Base frontend revision is `d988285`. These scenarios describe the current Vue view and operational store. Tests use an in-memory Axios transport. Browser steps below remain proposed until someone records a browser session.

Sources are [the view](../../src/operational-intelligence/presentation/operational-overview.vue), [the store](../../src/operational-intelligence/application/operational.store.js) and [the adapter](../../src/operational-intelligence/infrastructure/operational-api.js).

## Inputs

Use a fictitious machine returned by the machine list. Supported view combinations are TEMPERATURE with CELSIUS, VIBRATION with MM_PER_SECOND, and CURRENT with AMPERE. A numeric value must be finite. The view generates an ISO timestamp at submission.

Minimum and maximum ranges displayed by this view are illustrative backend data. Anomaly flags must come from the response.

## Proposed browser scenarios

| Scenario | Role and input | Steps | Expected result |
| --- | --- | --- | --- |
| Record a reading | Administrator or technician, listed machine, finite value | Open monitoring, select machine and metric, submit | One POST sends the current resource. A confirmation with an assigned id is followed by refresh. |
| Zero value | Administrator, CURRENT, value 0 | Select a valid machine and submit | Zero remains a numeric value in the request. The frontend preserves the backend decision about validity. |
| Unknown machine | Administrator, machine absent from the list | Attempt submission with a stale selection | The view displays validation feedback and sends no write. |
| Invalid value | Administrator, empty or non-finite value | Submit incomplete input | Validation feedback appears before HTTP. |
| Role restriction | Operator or visitor | Open the view using a controlled test session | Reading controls remain unavailable for a role lacking management permission. |
| Backend rejection | Technician, valid draft, fixture 422 | Submit and observe feedback | The store exposes the backend error, preserves the draft and performs no success refresh. |
| Snapshot outage after confirmation | Technician, successful POST followed by fixture 503 | Submit once | The returned reading remains visible. The store keeps the write successful and exposes the reload failure. |
| Illustrative anomaly | Backend returns a large value with anomalous false | Refresh | The interface preserves the server flag instead of calculating a replacement threshold. |

## Executed automated evidence

- [02-reading-payload-immutability.test.js](../../tests/operations-subscription/02-reading-payload-immutability.test.js) checks frozen drafts, numeric boundaries and date serialization.
- [09-refresh-busy-lifecycle.test.js](../../tests/operations-subscription/09-refresh-busy-lifecycle.test.js) checks that competing actions issue no extra requests during loading.
- [10-reading-success-refresh.test.js](../../tests/operations-subscription/10-reading-success-refresh.test.js) checks replacement by identity and server-controlled refresh.
- [11-reading-rejection-preservation.test.js](../../tests/operations-subscription/11-reading-rejection-preservation.test.js) checks preservation of an existing snapshot and missing confirmation identities.
- [14-server-flags-and-alert-states.test.js](../../tests/operations-subscription/14-server-flags-and-alert-states.test.js) checks server-controlled anomaly and delivery data.

These files contain ten passing cases. They exercise production modules through Vite with simulated transport. Full-suite results are recorded separately after execution.

## Execution

```powershell
node --test "tests/operations-subscription/*.test.js"
```

Real HTTP, MySQL persistence and browser execution require separate evidence. This plan performs its writes only inside test fixtures.

# Alert acknowledgement acceptance scenarios

## Contract

The current adapter sends `PUT /operational-alerts/{encoded-id}/acknowledgement` with an empty JSON body. The view offers acknowledgement only for OPEN alerts and a role with management permission.

Alert status and notificationStatus are independent response fields. Acknowledgement must preserve the delivery result returned by the server.

## Proposed browser scenarios

| Scenario | Setup | Expected result |
| --- | --- | --- |
| Acknowledge an open alert | Administrator or technician and an OPEN alert | One PUT is followed by the three snapshot queries. The displayed status follows the response. |
| Read-only role | Operator or visitor | The view offers no confirmation control. Backend authorization remains responsible for rejecting unauthorized requests. |
| Already acknowledged | Alert with ACKNOWLEDGED status | The view omits a further acknowledgement control. |
| Pending notification | Confirmation response has notificationStatus PENDING | Delivery remains pending after acknowledgement. |
| Failed notification | Backend returns FAILED | The failure remains visible and is not replaced by DELIVERED. |
| Rejected acknowledgement | Fixture 404 or 403 | The previous snapshot remains visible and error feedback appears. |
| Missing response identity | Success status with no id | The store declines local success and performs no success refresh. |
| Follow-up refresh fails | Confirmed PUT followed by fixture 503 | The confirmed alert remains visible with the reload error. Avoid repeating an already confirmed write merely because refresh failed. |
| Busy state | Acknowledgement or snapshot remains pending | Competing actions remain inert until the current action finishes. |

## Executed automated evidence

- [03-acknowledgement-contract.test.js](../../tests/operations-subscription/03-acknowledgement-contract.test.js) covers numeric and encoded ids, body shape and response fidelity.
- [12-acknowledgement-success-refresh.test.js](../../tests/operations-subscription/12-acknowledgement-success-refresh.test.js) covers string-matched identities, in-flight feedback and a failed follow-up refresh.
- [13-acknowledgement-rejection-errors.test.js](../../tests/operations-subscription/13-acknowledgement-rejection-errors.test.js) covers preserved snapshots, invalid confirmation data and retry.
- [14-server-flags-and-alert-states.test.js](../../tests/operations-subscription/14-server-flags-and-alert-states.test.js) covers unknown server states and notification transitions.

These files contain eight passing cases using the production adapter and store with simulated Axios. Browser scenarios are proposed. Real notification delivery was not exercised.

## Execution

```powershell
node --test tests/operations-subscription/03-acknowledgement-contract.test.js tests/operations-subscription/12-acknowledgement-success-refresh.test.js tests/operations-subscription/13-acknowledgement-rejection-errors.test.js tests/operations-subscription/14-server-flags-and-alert-states.test.js
```

Sources are [the adapter](../../src/operational-intelligence/infrastructure/operational-api.js), [the store](../../src/operational-intelligence/application/operational.store.js) and [the view](../../src/operational-intelligence/presentation/operational-overview.vue).

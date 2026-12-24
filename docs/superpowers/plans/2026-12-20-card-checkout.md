# Card Checkout Implementation Plan

**Goal:** Offer optional Stripe hosted card payments alongside pay on delivery and document how to run and reconcile them.

**Architecture:** Reserve stock in SQLite before creating a provider session. A verified payment promotes the reservation to a regular order. Stripe Dashboard handles card refunds and the host syncs the result into order history. Return pages read server-verified state using a separate, private checkout key.

## Implementation and acceptance

- [x] Append the card reservation and provider refund mapping migration. Keep the existing checkout request and pay-on-delivery receipts compatible.
- [x] Wire Stripe Checkout, webhook verification, expiry and reconciliation through an injectable provider adapter. Verify replay, state ordering, exact provider amount, and stock restoration.
- [x] Keep unpaid orders out of fulfillment. Block manual card payment and refund records. Sync card refunds and allow staff to cancel and restock an eligible order once it is fully refunded.
- [x] Add the optional payment choice and return status to both connected exports. Verify local browser and provider simulation flows. Document the Stripe sandbox rollout, reconciliation, and backup recovery procedure.

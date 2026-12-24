# Staff Login and Database Migrations Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to work through this plan. Steps use checkbox syntax for tracking.

**Goal:** Let individually provisioned staff sign in to Orders and upgrade existing commerce databases safely.

**Architecture:** Node Commerce owns the staff session, authorization and migrations. The Orders dashboard uses a same-origin session, and stores can still explicitly use the existing Orders bearer mode. Checkout stays public.

**Tech stack:** Node 24, SQLite, Better Auth, Vue 3, OpenAPI 3.0.

**Scope:** Phase 1 of the approved ecommerce roadmap. The node host supports local operator provisioning, staff MFA and named order audit events.

## Implementation and acceptance

- [x] Add a regression fixture for the unversioned database. Implement ordered, transactional migrations and preserve existing orders, stock and audit history. Reject a newer schema before startup writes.
- [x] Verify Better Auth against `node:sqlite`, check its dependency tree and keep its schema in a keyed migration. Wire staff sessions and MFA, local provisioning and revocation, and require the configured origin for browser mutations. Test public registration is closed and a revoked or unenrolled account cannot access Orders.
- [x] Add the Orders staff sign-in flow and host it alongside a connected storefront. Record the staff actor on successful order changes. Document the host setup, migration backup and restore, MFA recovery, and compatibility mode. Verify the existing guest checkout and bearer clients.
- [x] Run the repository check and exercise the dashboard against a running Node host.

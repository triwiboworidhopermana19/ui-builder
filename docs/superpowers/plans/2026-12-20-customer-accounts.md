# Customer Accounts Implementation Plan

**Goal:** Add verified customer accounts, password recovery, and private order history to connected storefronts while preserving guest checkout.

**Architecture:** Node Commerce uses a separate Better Auth identity and session namespace for customers. Orders store a nullable customer ID. The shared storefront runtime renders account controls for both export formats, with configuration and email delivery owned by the host.

## Implementation and acceptance

- [x] Append the customer identity and ownership migration. Test upgrading a database with guest orders and verify that the migration assigns no historical owner.
- [x] Implement registration, verification, sign-in, sign-out, and password reset with an injected email sender and an SMTP adapter for standalone deployment. Verify that unverified and reset sessions cannot view history and that customer credentials cannot access staff APIs.
- [x] Link signed-in orders using the server session inside checkout. Add paginated order history and an explicit guest claim that requires a verified matching email and the full confirmation number. Verify account isolation and checkout retries.
- [x] Connect the shared account interface to the packaged API. Verify the deployed HTML and Vue exports with guest checkout and the complete account flow. Document SMTP configuration and the one-time export upgrade.

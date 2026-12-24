# Nuxt and NestJS Export Implementation Plan

**Goal:** Export the same Builder project to either one Nuxt server or a Nuxt frontend and a NestJS API with SQLite.

**Design:** The existing Rust binary selects a target before emitting the ZIP. Both targets share page templates, record validation, and SQL migrations. In the two-layer target Nuxt forwards records requests to a local NestJS server.

- [x] Expose the target in the editor and validate it at the local export endpoint and Rust CLI.
- [x] Emit two independently runnable apps. Keep SQLite and record operations in NestJS and Vue rendering in Nuxt.
- [x] Verify both builds with one Tasks project, including edits, validation, retries, and persistence after a backend restart.
- [x] Remove generated build and verification directories after checks.

# Full-stack Scaffold Implementation Plan

**Goal:** Design a database and page flows in UI Builder and export a working Nuxt and SQLite application through native Rust.

**Architecture:** An optional, independently versioned application section in the Builder project stores tables, fields, exposed operations, and flow bindings. The Vue editor owns editing and simulation. The Rust CLI validates the document and emits the complete source ZIP. A same-origin editor endpoint runs the CLI.

**Approval:** Phases 1–3 of the plan approved in chat.

- [x] Add the application schema to core and round-trip it through project import, storage, and history.
- [x] Add Data and Flow views with an editable schema, operation bindings, diagnostics, and simulated states.
- [x] Add a native Rust compiler with validated layout and flow targets, SQLite migrations, a Nuxt shell and API, and a streamed source ZIP.
- [x] Wire Full-stack app into the export dialog. Ship the CLI and local setup instructions.
- [x] Verify the editor, ZIP, generated application CRUD, persistence, and compile time and peak memory separately from framework build time.

# Guided Flow builder implementation plan

**Goal** — Make page triggers, database actions, and page results visible and editable on a simple drag-and-drop canvas.

**Architecture** — Derive connected lanes from the existing page bindings. Keep partially assembled lanes in editor state and save each complete connection through the existing project history. Resolve imported list references to the data layer when a table has been expanded into a panel.

- [x] Add a project import regression for both Tasks pages, then restore their list bindings when the data table is wrapped.
- [x] Extend the browser regression to assemble a list with drag and click, add a form with a preset, and verify undo, reload, response preview, and both ZIP targets.
- [x] Implement the guided canvas, contextual settings, accessible controls, and responsive layout using Vue and browser drag events.
- [x] Update the walkthrough. Run the repository, browser, and generated application checks, then clean the workspace build output.

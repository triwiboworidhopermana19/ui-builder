---
name: builder-extensions
description: Use when contributing a feature package or registering component fields, Vue rendering, web markup, styles, or export behavior with UI Builder.
---

# Contribute a Builder Extension

Read the [extension guide](../../../docs/extensions.md) and the `AGENTS.md` of the package you are changing. Register a feature at the host's [extension list](../../../src/features/editor/builder-extensions.ts) through its public package entry point.

- Keep stable feature IDs and component names. The namespaced key is part of saved project JSON. Author the field definitions and Vue component together. Declare every persisted field and keep its value serializable.
- Supply shared web markup through the renderer contract. Treat saved props as data. Declare image fields so the export can bundle them and pass URLs through the renderer's `asset` helper. Bind runtime listeners to the provided abort signal and include behavior only for components that use it.
- Import platform APIs from their public package exports. Put feature-specific validation, styles, and behavior with the feature. Changes to the shared contract belong in the package that owns it and must remain compatible with existing extensions.
- Verify Library insertion, inspector editing, save and reopen, and both web exports for the contributed component. Use the extension integration test as a starting point for cross-target verification. Run `npm run check` from the monorepo root.

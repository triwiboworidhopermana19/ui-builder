---
name: ui-builder-core
description: Use when changing @ui-builder/core document schemas, saved-project migrations, layout operations, component metadata, or reusable components.
---

# Maintain Core

- Start with the [project schema](../../../src/project/project-schema.ts), [restore path](../../../src/project/project-restore.ts), and [layout validation](../../../src/layout/layout-validation.ts) for document changes. Validate imported data at the boundary. Keep saved component keys, node IDs, and shared component references compatible when changing their representation.
- Check page import and [reusable components](../../../src/library/reusable-components.ts) when changing references. Page import must remap references without altering the source project. Preserve the effect of instance overrides after a JSON round trip.
- Keep document operations independent of Vue, the editor, and export targets. Core owns basic components and document validation. Pass the layout profile and feature data reader from the composing package.
- Use [the extension contract](../../../src/components/extensions.ts) for new component definitions. Keep extension registries scoped to the caller, retain existing saved keys, and pass the registry through page, shared-section, and reusable-component validation.
- Run `npm test -w @ui-builder/core` after building the workspace packages. Run the Project Preset suite for changes to saved-document handling. Exercise a saved project when changing a migration.

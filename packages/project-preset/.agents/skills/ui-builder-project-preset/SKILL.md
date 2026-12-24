---
name: ui-builder-project-preset
description: Use when changing @ui-builder/project-preset and working on the standard project reader, saved compatibility, and shipped Library composition.
---

# Maintain Project Preset

- Use the [layout profile](../../../src/layout/layout.ts) to assemble the installed component definitions. Keep Core’s plain reader independent of that composition.
- Preserve saved IDs, keys, project versions, and routes. Keep the old document conversions in the [project reader](../../../src/project/project-restore.ts) and the preset’s composite expansion.
- Exercise project imports, existing fixtures, and both web exports when changing the preset.

---
name: ui-builder-dashboard
description: Use when changing @ui-builder/dashboard and working on analytics data, dashboard component definitions, reporting themes, and starter layouts.
---

# Maintain Dashboard

- Keep reporting data and component definitions portable so both the editor and exported sites can consume them.
- Preserve established record formats and dashboard container keys. Coordinate schema changes with the [dashboard container schema](../../../src/reporting/dashboard-container.ts) and the project preset.
- Check dashboard presentation and export tests when changing dates, derived metrics, chart values, or table formats.

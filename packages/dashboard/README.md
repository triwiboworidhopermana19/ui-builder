# @ui-builder/dashboard

Provides dashboard data, reporting calculations, component definitions, and starter layouts. The editor and web exporters use it to read records, derive metrics, and format reporting tables and charts. The Vue views are in `@ui-builder/dashboard-ui`.

Use `@ui-builder/dashboard/dashboardData` to validate records and prepare reports, `@ui-builder/dashboard/recordFormat` for record formatting, and `@ui-builder/dashboard/storeDashboardTemplate` for the Store dashboard starter layout.

From the monorepo root, build the workspace packages and run `npm test -w @ui-builder/dashboard`. See the [maintenance guide](AGENTS.md) for changes to reporting data and starter layouts.

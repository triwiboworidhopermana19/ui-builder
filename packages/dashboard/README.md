# @ui-builder/dashboard

Provides dashboard data, reporting calculations, component definitions, and starter layouts. The editor and web exporters use it to read records, derive metrics, and format reporting tables and charts. The Vue views are in `@ui-builder/dashboard-ui`.

Use `@ui-builder/dashboard/dashboardData` to validate records and prepare reports, `@ui-builder/dashboard/recordFormat` for record formatting, and `@ui-builder/dashboard/storeDashboardTemplate` for the Store dashboard starter layout.

### Filter a table by a date range

Add a **Table date range picker** inside the table’s **Table panel**, next to its **Table data** layer. Set **Table column** to the corresponding displayed table header and choose a **Calendar time zone** such as `Asia/Jakarta` or `UTC`. Unrecognized time zones use UTC.

The range includes both dates. Use `YYYY-MM-DD` for calendar dates or ISO timestamps with a UTC offset for times. Builder reads timestamps in the configured time zone. **Clear** removes the range while keeping the search and status filters.

From the monorepo root, build the workspace packages and run `npm test -w @ui-builder/dashboard`. See the [maintenance guide](AGENTS.md) for changes to reporting data and starter layouts.

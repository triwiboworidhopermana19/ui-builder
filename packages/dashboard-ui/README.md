# @ui-builder/dashboard-ui

Renders UI Builder’s dashboard, table, and chart blocks in Vue. It uses `@ui-builder/dashboard` for report data and formatting and ECharts for chart rendering.

The `@ui-builder/dashboard-ui/editor` entry exposes `dashboardBlockComponents`, the Vue component map used by the editor. Other public entries include table and dashboard scopes, chart export support, and the block stylesheets.

The monorepo’s Vue app builds this package. Run `npm test -w @ui-builder/dashboard-ui` from the monorepo root. See the [maintenance guide](AGENTS.md) for dashboard browser checks.

# @ui-builder/vue-runtime

Provides shared Vue controls, composables, and page behavior for the editor and feature packages. It covers page links and scrolling, workspace icons, debounced search, stored preferences, and theme styles.

Use `@ui-builder/vue-runtime/page-runtime` for Vue page navigation and `@ui-builder/vue-runtime/search` for debounced search. Component authors can use `VueExtensionComponent` from `@ui-builder/vue-runtime/extensions` to pair a Vue view with its Core definition.

The monorepo’s Vue app builds this package. Run `npm test -w @ui-builder/vue-runtime` from the monorepo root. See the [maintenance guide](AGENTS.md) for the corresponding browser checks.

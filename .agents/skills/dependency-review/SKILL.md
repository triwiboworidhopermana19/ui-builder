---
name: dependency-review
description: Review or update this project's npm dependencies and assess security advisories.
---

# Dependency review

1. Check package metadata and publisher advisories before selecting a version. Verify framework, Node, and peer compatibility.
2. Run `npm install --package-lock-only --ignore-scripts --no-audit` to resolve changes without executing dependency lifecycle scripts.
3. Review the lockfile diff and run `npm run security` to audit the full tree, including development dependencies. Review publisher advisories for affected versions because registry audits can lag.
4. After review, run `npm ci --ignore-scripts` and `npm run check`. Investigate any lifecycle script required by a new dependency before enabling it.

Keep the development server on loopback.

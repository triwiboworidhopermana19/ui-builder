---
name: ui-builder-landing-pages
description: Use when changing @ui-builder/landing-pages and working on marketing page templates, feature grids, and testimonial sections.
---

# Maintain Landing Pages

- Define reusable marketing sections as editable trees of basic components in the [landing templates](../../../src/library/landing-templates.ts). Keep testimonials in their own module.
- Leave layer identities to the caller when a block is inserted. The project preset assembles the Library and keeps its established keys stable.
- Check Library insertion and undo in the editor when changing a starter section.

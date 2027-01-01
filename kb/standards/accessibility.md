---
id: standards.accessibility
title: Accessibility standard
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [standards.definition-of-done, standards.interface]
---

# Accessibility standard (WCAG 2.1 AA)

- Every input has a visible `<label>`; groups of radios use `<fieldset>` and `<legend>`.
- Errors use `role="alert"`; success messages use `role="status"`.
- Tables have a caption (can be visually hidden) and `scope` on header cells.
- Everything works with the keyboard; focus is visible.
- Use the Standard UI colour tokens (`standards.interface`); they meet contrast in light and dark mode.
- E2E tests call `expectAccessible(page)` on every new or changed page. Serious and critical axe violations fail CI.

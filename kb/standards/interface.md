---
id: standards.interface
title: Interface standard (Standard UI)
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-31
related: [standards.accessibility, standards.definition-of-done]
---

# Interface standard (Standard UI)

Every screen is drawn with Standard UI, the design shared by all our projects.

- `src/standard-ui/` is a copy of the shared `standard-ui` repository (tokens, Tailwind theme, component classes).
  Never edit it here: the design changes in that repository and is copied in with that repository's sync script.
- Colours are tokens: `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary text-primary-foreground`,
  `text-destructive`, `var(--primary)`. No raw colours and no Tailwind palette classes such as `bg-blue-600`; those
  produce no CSS at all with this theme.
- Buttons: `sui-btn sui-btn-primary` (one per view), `sui-btn sui-btn-outline` beside it, `sui-btn-highlight` for the one
  thing to notice, `sui-btn-sm` and `sui-btn-lg` for size. Fields, cards, labels, pills and badges keep the classes in
  `src/app/globals.css` (`field`, `card`, `label`, `pill`, `badge`).
- The page follows the device's light or dark setting (`data-theme="system"` on `<html>`).
- Check: `node src/standard-ui/check.mjs src` lists anything that is not a token. Keep it at 0 errors.

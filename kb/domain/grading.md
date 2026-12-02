---
id: domain.grading
title: Device grading
audience: internal
module: grading
owner: operations-team
status: current
updated: 2026-12-01
related: [domain.trade-in-quotes, support.faq-trade-in, glossary]
---

# Device grading

| Grade | Label                 | Definition                                                                | Default multiplier |
| ----- | --------------------- | ------------------------------------------------------------------------- | ------------------ |
| A     | Like new              | No visible scratches, battery health ≥ 85%, everything works              | 100%               |
| B     | Light wear            | Light scratches on body or screen, everything works                       | 80%                |
| C     | Heavy wear            | Deep scratches, dents or chipped corners, everything works                | 55%                |
| D     | Damaged / not working | Cracked screen or back, or any function fails (camera, Face ID, charging) | 20%                |

- Multipliers are configurable by the pricing team in the **pricing admin** (`features/admin-pricing.md`).
  Stored in basis points (`grade_multipliers.multiplier_bps`, 10000 = 100%). Admin edits whole percentages 0–100.
- Grade definitions shown to customers (quote form, home page condition guide) come from `GRADE_DEFINITIONS` in
  `src/domain/pricing.ts`; keep them the same as the table above.
- Grade labels shown to customers come from `GRADE_LABELS` in `src/domain/pricing.ts`. The quote form and the
  wholesale lots table (`formatGradeWithLabel`, e.g. "C – Heavy wear") both use it, so they cannot differ.
- Devices that are activation-locked or reported stolen are **not graded**. They are rejected and returned.

---
id: domain.payouts
title: Payouts
audience: internal
module: payouts
owner: finance-team
status: current
updated: 2026-12-01
related: [domain.trade-in-quotes, support.faq-payouts]
---

# Payouts

Payouts are made after the device is received and inspected. The customer chooses the method when accepting the
quote; Operations marks the trade-in **paid** in the staff portal (`/admin/trade-ins`) once finance has sent it.

| Rule                     | Value                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| Methods                  | Bank transfer (ACH) or cheque (`payout_method`: `bank_transfer`, `cheque`)                               |
| Timing                   | Within 2 business days of inspection                                                                     |
| Minimum payout           | $5 (below this the trade-in is recycle only)                                                             |
| Daily limit per customer | $2,000; above this needs finance approval                                                                |
| Fraud hold               | Payouts are held when the device is reported lost or stolen, or the customer's details fail verification |

## Not yet built

- Store-credit option (proposed: +10% bonus versus cash). Money-related: high risk.
- Enforcing the $2,000 daily limit per customer in the app.
- Fraud hold as a status in the app.

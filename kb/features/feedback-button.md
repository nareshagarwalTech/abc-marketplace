---
id: features.feedback-button
title: "Feature: Send feedback button"
audience: internal
module: platform
owner: product-team
status: current
updated: 2026-12-03
related: [support.faq-account-and-privacy, standards.security]
---

# Feature: Send feedback button

**What it does.** Every customer page has a **Send feedback** button (bottom right). It opens a short form: what kind
of feedback it is (an idea, a problem, something else), the message, and an optional email for a reply. There is no
chatbot: customers don't get automated answers. The message goes to the delivery console, where similar feedback is
grouped and the product owner decides whether to turn it into a request (a story) or dismiss it.

| Item          | Location                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------- |
| Button + form | `src/app/feedback-widget.tsx` (mounted in `src/app/layout.tsx`)                              |
| Server Action | `src/app/feedback-actions.ts` (`sendFeedbackAction`)                                         |
| Forwarding    | `src/server/feedback.ts` (`feedbackSchema`, `forwardFeedback`)                               |
| Config        | `FEEDBACK_TOKEN` (posts to `CONSOLE_URL` + `/api/feedback`) in `src/lib/env.ts`, server only |
| Unit tests    | `src/server/feedback.test.ts`                                                                |
| E2E tests     | `e2e/feedback.spec.ts`                                                                       |

**Behaviour**

- Not shown in the staff portal (`/admin`); staff raise requests in the console instead.
- Validation: the message needs at least 10 characters and at most 2,000; the email, if given, must be valid.
- The page the customer was on is sent with the message (a site path only).
- The marketplace stores nothing. It forwards the message server to server with a shared key; the browser never
  talks to the console. The console removes personal details from the message text, refuses anything that looks like
  a password or key, and limits how much feedback one visitor (and everyone together, per day) can send.
- When the console isn't configured, production shows "Feedback isn't available right now"; local runs and the e2e
  suite accept the message and only log that it wasn't forwarded.
- Messages from the console for a rate limit or a rejected message are shown to the customer as they are; anything
  else shows a generic "couldn't send" message.

## Not yet built

- Replying to the customer from the console (the email is stored for a person to answer by hand).
- Attaching a screenshot.

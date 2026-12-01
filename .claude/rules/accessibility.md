# Accessibility (WCAG 2.1 AA)

Full standard: `kb/standards/accessibility.md`.

- Visible `<label>` for every input; radio/checkbox groups in `<fieldset>` + `<legend>`.
- Errors `role="alert"`, confirmations `role="status"`.
- Tables: `<caption>` (may be `sr-only`), `<th scope="col">`.
- Buttons are `<button>`, links are `<Link>`/`<a>`; never clickable `<div>`s.
- Every new or changed page gets `expectAccessible(page)` in its e2e test.

/** An expected business error whose message is safe to show to the user. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

/** Turns any thrown value into a user-safe message; unexpected errors are logged, not shown. */
export function toUserMessage(error: unknown, context: string): string {
  if (error instanceof DomainError) return error.message;
  if (isZodError(error)) return error.issues[0]?.message ?? "Please check your input.";
  console.error(JSON.stringify({ level: "error", context, message: String(error) }));
  return "Something went wrong. Please try again.";
}

function isZodError(error: unknown): error is { issues: Array<{ message: string }> } {
  return typeof error === "object" && error !== null && "issues" in error && Array.isArray(error.issues);
}

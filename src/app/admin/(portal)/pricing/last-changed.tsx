import { formatDateTime } from "@/lib/money";

/** When a value was last changed: a machine-readable <time> in US Central, or plain text if we have no date. */
export function LastChanged({ updatedAt }: { updatedAt: Date | null | undefined }) {
  if (!updatedAt || Number.isNaN(updatedAt.getTime()))
    return <span className="text-muted-foreground">Not recorded</span>;
  return <time dateTime={updatedAt.toISOString()}>{formatDateTime(updatedAt)}</time>;
}

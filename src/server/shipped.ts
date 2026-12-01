import "server-only";
import { z } from "zod";
import { getEnv } from "@/lib/env";

/**
 * What Claude shipped for ABC Co, read from the Citizen Development console's public feed (`/api/shipped`).
 * Best effort: if the console can't be reached the app still works and says so.
 */
const shippedItem = z.object({
  key: z.string().nullable(),
  title: z.string(),
  risk: z.enum(["low", "medium", "high"]).nullable(),
  modules: z.array(z.string()),
  requestedBy: z.string(),
  approvedBy: z.string().nullable(),
  planApprovedBy: z.string().nullable(),
  mergedAt: z.string().nullable(),
  pullRequest: z.string().nullable(),
});
export type ShippedItem = z.infer<typeof shippedItem>;

export async function getShipped(): Promise<{ items: ShippedItem[]; error?: string }> {
  try {
    const res = await fetch(new URL("/api/shipped", getEnv().CONSOLE_URL), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return { items: [], error: `The console answered ${res.status}.` };
    return { items: z.array(shippedItem).parse(await res.json()) };
  } catch {
    return { items: [], error: "The Citizen Development console couldn't be reached." };
  }
}

/** Which story modules belong to which staff screen, for "Built by Claude" notes. */
export const SCREEN_MODULES: Record<string, string[]> = {
  "/admin/pricing": ["pricing"],
  "/admin/quotes": ["quotes"],
  "/admin/trade-ins": ["grading", "payouts"],
  "/admin/lots": ["wholesale"],
};

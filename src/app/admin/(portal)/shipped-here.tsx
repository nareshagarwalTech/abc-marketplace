import { connection } from "next/server";
import { formatDate } from "@/lib/money";
import { SCREEN_MODULES, getShipped } from "@/server/shipped";

/** "Built by Claude" note on a staff screen: recently shipped stories that touched this screen's modules. */
export async function ShippedHere({ screen }: { screen: string }) {
  await connection();
  const modules = SCREEN_MODULES[screen] ?? [];
  const { items } = await getShipped();
  const here = items.filter((i) => i.modules.some((m) => modules.includes(m))).slice(0, 3);
  if (!here.length) return null;
  return (
    <aside
      className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-muted"
      data-testid="built-by-claude"
    >
      <span className="font-medium text-foreground">Built by Claude on this screen: </span>
      {here.map((i, n) => (
        <span key={i.key ?? i.title}>
          {n ? " · " : ""}
          <span className="font-mono">{i.key}</span> {i.title} (asked by {i.requestedBy}
          {i.mergedAt ? `, shipped ${formatDate(new Date(i.mergedAt))}` : ""})
        </span>
      ))}
    </aside>
  );
}

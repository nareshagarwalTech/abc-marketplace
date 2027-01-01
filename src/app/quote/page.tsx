import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { deviceLabel, getGradeMultipliers, listActiveDevices } from "@/server/catalog";
import { QuoteForm } from "./quote-form";

export const metadata: Metadata = { title: "Get a quote" };

export default function QuotePage({ searchParams }: PageProps<"/quote">) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="badge bg-primary-soft text-primary">Instant price · no sign-up</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Get an instant quote</h1>
        <p className="max-w-2xl text-muted-foreground">
          Pick your phone and how it looks today. Your price updates as you go, and it&apos;s locked for 14 days once
          you press Get my price.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading devices…</p>}>
        <QuoteFormWithDevices searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function QuoteFormWithDevices({ searchParams }: Pick<PageProps<"/quote">, "searchParams">) {
  await connection();
  const db = await getDb();
  const [devices, multipliers, sp] = await Promise.all([listActiveDevices(db), getGradeMultipliers(db), searchParams]);
  // ?device=<id> preselects a phone (from the home page's popular phones).
  const wanted = Number(Array.isArray(sp.device) ? sp.device[0] : sp.device);
  return (
    <QuoteForm
      devices={devices.map((d) => ({
        id: d.id,
        label: deviceLabel(d),
        brand: d.brand,
        basePriceCents: d.basePriceCents,
      }))}
      multipliers={multipliers}
      initialDeviceId={Number.isInteger(wanted) ? wanted : undefined}
    />
  );
}

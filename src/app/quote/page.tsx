import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { deviceLabel, listActiveDevices } from "@/server/catalog";
import { QuoteForm } from "./quote-form";

export const metadata: Metadata = { title: "Get a quote" };

export default function QuotePage() {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Get an instant quote</h1>
      <Suspense fallback={<p className="text-muted">Loading devices…</p>}>
        <QuoteFormWithDevices />
      </Suspense>
    </div>
  );
}

async function QuoteFormWithDevices() {
  await connection();
  const devices = await listActiveDevices(await getDb());
  return <QuoteForm devices={devices.map((d) => ({ id: d.id, label: deviceLabel(d) }))} />;
}

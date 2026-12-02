import { ArrowRight, Banknote, Boxes, ShieldCheck, Smartphone, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { QUOTE_VALIDITY_DAYS } from "@/domain/pricing";

const STEPS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: Smartphone, title: "1. Quote", body: "Pick your device and condition. The price shows instantly." },
  { icon: Truck, title: "2. Send", body: "Ship it free or drop it at a partner store within the quote window." },
  { icon: Banknote, title: "3. Get paid", body: "We check the grade and pay out, usually within 2 business days." },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-line bg-surface p-8 sm:p-10">
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative space-y-4">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-medium text-brand">
            <ShieldCheck size={14} aria-hidden="true" /> Price locked for {QUOTE_VALIDITY_DAYS} days
          </p>
          <h1 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Turn your old phone into cash</h1>
          <p className="max-w-2xl text-muted">
            Tell us your model and its condition and get an instant price. Your quote is locked for{" "}
            {QUOTE_VALIDITY_DAYS} days.
          </p>
          <Link href="/quote" className="btn">
            Get a quote <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3" aria-label="How it works">
        {STEPS.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card flex gap-4">
            <span className="icon-tile" aria-hidden="true">
              <Icon size={20} />
            </span>
            <div>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          </div>
        ))}
      </section>
      <section className="card flex flex-wrap items-center gap-4">
        <span className="icon-tile" aria-hidden="true">
          <Boxes size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">Buying in bulk?</h2>
          <p className="mt-1 text-sm text-muted">Wholesale buyers can browse graded lots.</p>
        </div>
        <Link href="/listings" className="btn-secondary">
          Browse wholesale lots <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

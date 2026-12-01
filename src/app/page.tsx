import Link from "next/link";
import { QUOTE_VALIDITY_DAYS } from "@/domain/pricing";

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Turn your old phone into cash</h1>
        <p className="max-w-2xl text-muted">
          Tell us your model and its condition and get an instant price. Your quote is locked for {QUOTE_VALIDITY_DAYS}{" "}
          days.
        </p>
        <Link href="/quote" className="btn">
          Get a quote
        </Link>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["1. Quote", "Pick your device and condition. The price shows instantly."],
          ["2. Send", "Ship it free or drop it at a partner store within the quote window."],
          ["3. Get paid", "We check the grade and pay out, usually within 2 business days."],
        ].map(([title, body]) => (
          <div key={title} className="card">
            <h2 className="font-medium">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </div>
        ))}
      </section>
      <section className="card">
        <h2 className="font-medium">Buying in bulk?</h2>
        <p className="mt-1 text-sm text-muted">Wholesale buyers can browse graded lots.</p>
        <Link href="/listings" className="btn-secondary mt-3">
          Browse wholesale lots
        </Link>
      </section>
    </div>
  );
}

import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Boxes,
  ChevronDown,
  Clock,
  Landmark,
  Mail,
  PackageCheck,
  Recycle,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SmartphoneNfc,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import {
  GRADES,
  GRADE_DEFINITIONS,
  GRADE_LABELS,
  QUOTE_VALIDITY_DAYS,
  bestOfferCents,
  type Grade,
} from "@/domain/pricing";
import { deviceLabel, getGradeMultipliers, listActiveDevices } from "@/server/catalog";
import { QuoteForm } from "./quote/quote-form";

const dollars = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);

const PROMISES: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Clock,
    title: `${QUOTE_VALIDITY_DAYS}-day price lock`,
    body: "Your price holds while you get your phone ready.",
  },
  { icon: Truck, title: "Free shipping", body: "Or drop it at a partner store if that's easier." },
  { icon: Banknote, title: "Paid in 2 business days", body: "From when we inspect it, by bank transfer or cheque." },
  { icon: Recycle, title: "Nothing goes to waste", body: "Phones under $5 are recycled responsibly, for free." },
];

const STEPS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Smartphone,
    title: "Get your price",
    body: "Pick your phone and its condition. The price shows instantly and is locked for 14 days.",
  },
  {
    icon: PackageCheck,
    title: "Send it free",
    body: "Accept online, then ship it free or drop it at a partner store within the quote window.",
  },
  {
    icon: ScanSearch,
    title: "We check it",
    body: "We inspect your phone. If the condition is different, you choose: new price, or your phone back free.",
  },
  {
    icon: Banknote,
    title: "Get paid",
    body: "Money arrives within 2 business days of inspection. Track every step online.",
  },
];

const GRADE_ICON: Record<Grade, LucideIcon> = { A: Sparkles, B: Smartphone, C: SmartphoneNfc, D: Wrench };

/** Same answers as kb/support/faq-trade-in.md and faq-payouts.md. */
const FAQ: Array<[string, string]> = [
  [
    "How long is my quote valid?",
    "14 days from when you get it. Your quote page shows the exact date and how many days are left.",
  ],
  [
    "What if your inspection finds a different condition?",
    "We recalculate the price for the condition we find. You can accept the new price or ask for your phone back for free.",
  ],
  [
    "When do I get paid?",
    "Usually within 2 business days after we receive and inspect your phone, by bank transfer or cheque.",
  ],
  [
    'Why does my quote say "Free recycling"?',
    "Some older or heavily damaged phones are worth less than our $5 minimum payout. We still recycle them responsibly, free of charge.",
  ],
  [
    "How do I track my trade-in?",
    "Go to Track my trade-in and enter your quote reference and the email you used when you accepted.",
  ],
];

export default function HomePage() {
  return (
    <div className="-mt-8 space-y-16">
      {/* Hero: full-bleed deep green band */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-primary text-primary-foreground">
        <div
          className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-primary/40 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1.1fr_440px] lg:py-16">
          <div className="space-y-6">
            <p className="badge bg-highlight text-highlight-foreground">
              <Clock size={14} aria-hidden="true" /> Price locked for {QUOTE_VALIDITY_DAYS} days
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
              Turn your old phone{" "}
              <span className="underline decoration-highlight decoration-4 underline-offset-8">into cash</span>
            </h1>
            <p className="max-w-xl text-lg text-primary-foreground">
              Tell us your model and its condition and get an instant price. Ship it free, and get paid within 2
              business days.
            </p>
            <ul className="grid max-w-xl gap-3 text-sm sm:grid-cols-2">
              {[
                "No sign-up to see your price",
                "Free shipping or partner drop-off",
                "Fair re-check if the condition differs",
                "Track every step online",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2 text-primary-foreground">
                  <BadgeCheck size={18} className="shrink-0" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-card p-6 text-foreground shadow-lg">
            <h2 className="mb-1 text-xl font-bold">What&apos;s my phone worth?</h2>
            <p className="mb-4 text-sm text-muted-foreground">Two quick choices. No sign-up.</p>
            <Suspense fallback={<p className="text-sm text-muted-foreground">Loading phones…</p>}>
              <HeroQuote />
            </Suspense>
          </div>
        </div>
      </section>

      <section aria-label="Our promises" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex gap-3">
            <span className="icon-tile size-11 rounded-xl" aria-hidden="true">
              <Icon size={20} />
            </span>
            <div>
              <h2 className="text-base font-bold">{title}</h2>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </section>

      <Suspense fallback={null}>
        <PopularPhones />
      </Suspense>

      <section id="how-it-works" className="scroll-mt-24 space-y-6">
        <SectionHead eyebrow="How it works" title="Four steps from drawer to bank account" />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="card relative space-y-3">
              <span
                className="absolute right-5 top-4 font-sans text-4xl font-extrabold text-primary/15"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span className="icon-tile size-11 rounded-xl" aria-hidden="true">
                <Icon size={20} />
              </span>
              <h3 className="font-bold">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="conditions" className="scroll-mt-24 space-y-6">
        <SectionHead
          eyebrow="Condition guide"
          title="Which condition is my phone?"
          body="Choose honestly: we check every phone, and if we find a different condition you decide what happens next."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GRADES.map((g) => {
            const Icon = GRADE_ICON[g];
            return (
              <div key={g} className="card space-y-2">
                <span className={`grade-chip grade-${g} size-10 rounded-xl`} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <h3 className="font-bold">{GRADE_LABELS[g]}</h3>
                <p className="text-sm text-muted-foreground">{GRADE_DEFINITIONS[g]}.</p>
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="payouts"
        className="scroll-mt-24 grid items-center gap-6 rounded-xl bg-primary-soft p-8 lg:grid-cols-[1fr_1fr]"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">Getting paid</p>
          <h2 className="text-2xl font-extrabold">Your money, your way</h2>
          <p className="text-muted-foreground">
            Choose when you accept your quote. Payment is sent within 2 business days of inspection.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { icon: Landmark, title: "Bank transfer", body: "Straight to your account." },
            { icon: Mail, title: "Cheque", body: "Posted to you." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex items-center gap-3 rounded-xl bg-card p-4 shadow-sm">
              <span className="icon-tile" aria-hidden="true">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <SectionHead eyebrow="Questions" title="Good to know" body="The answers customers ask for most." />
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {q}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-card p-8">
        <span className="icon-tile size-14 rounded-xl" aria-hidden="true">
          <Boxes size={26} />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-xl font-extrabold">Buying in bulk?</h2>
          <p className="text-muted-foreground">Wholesale buyers can browse graded lots and enquire online.</p>
        </div>
        <Link href="/listings" className="sui-btn sui-btn-outline">
          Browse wholesale lots <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-primary p-8 text-primary-foreground">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold">Ready to see what your phone is worth?</h2>
          <p className="opacity-85">It takes less than a minute, and the price is yours for 14 days.</p>
        </div>
        <Link href="/quote" className="sui-btn sui-btn-highlight sui-btn-lg">
          <ShieldCheck size={18} aria-hidden="true" /> Get my price
        </Link>
      </section>
    </div>
  );
}

function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
      <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
      {body ? <p className="max-w-xl text-muted-foreground">{body}</p> : null}
    </div>
  );
}

async function catalogue() {
  await connection();
  const db = await getDb();
  const [devices, multipliers] = await Promise.all([listActiveDevices(db), getGradeMultipliers(db)]);
  return { devices, multipliers };
}

async function HeroQuote() {
  const { devices, multipliers } = await catalogue();
  return (
    <QuoteForm
      compact
      devices={devices.map((d) => ({
        id: d.id,
        label: deviceLabel(d),
        brand: d.brand,
        basePriceCents: d.basePriceCents,
      }))}
      multipliers={multipliers}
    />
  );
}

/** The phones we pay most for right now, with their "up to" price (grade A, same rule as a real quote). */
async function PopularPhones() {
  const { devices, multipliers } = await catalogue();
  const offers = devices
    .map((d) => ({ d, upTo: bestOfferCents(d.basePriceCents, multipliers) }))
    .filter((o) => o.upTo > 0)
    .sort((a, b) => b.upTo - a.upTo)
    .slice(0, 8);
  if (!offers.length) return null;
  return (
    <section className="space-y-6" aria-labelledby="popular">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">Top prices today</p>
          <h2 id="popular" className="text-2xl font-extrabold sm:text-3xl">
            Popular phones we buy
          </h2>
        </div>
        <Link
          href="/quote"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          See every phone <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {offers.map(({ d, upTo }) => (
          <li key={d.id}>
            <Link
              href={`/quote?device=${d.id}`}
              aria-label={`Get a price for ${deviceLabel(d)}, up to ${dollars(upTo)}`}
              className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
            >
              <span
                className="flex h-20 items-center justify-center rounded-xl bg-primary-soft text-primary"
                aria-hidden="true"
              >
                <Smartphone size={40} strokeWidth={1.5} />
              </span>
              <span className="space-y-0.5">
                <span className="block text-xs font-semibold text-muted-foreground">{d.brand}</span>
                <span className="block font-bold">
                  {d.model} {d.storageGb}GB
                </span>
              </span>
              <span className="mt-auto flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Up to{" "}
                  <span className="font-sans text-lg font-extrabold text-foreground tabular-nums">{dollars(upTo)}</span>
                </span>
                <ArrowRight
                  size={18}
                  className="text-primary transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

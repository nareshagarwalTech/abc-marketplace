"use client";

import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  Clock,
  Recycle,
  ShieldCheck,
  Sparkles,
  Smartphone,
  SmartphoneNfc,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import {
  GRADES,
  GRADE_DEFINITIONS,
  GRADE_LABELS,
  QUOTE_VALIDITY_DAYS,
  applyPromoBonus,
  bestOfferCents,
  calculateQuotePriceCents,
  isPromoCode,
  normalizePromoCode,
  type Grade,
} from "@/domain/pricing";
import { formatCents } from "@/lib/money";
import { createQuoteAction, type QuoteFormState } from "./actions";

const GRADE_ICON: Record<Grade, LucideIcon> = { A: Sparkles, B: Smartphone, C: SmartphoneNfc, D: Wrench };

export type QuoteDevice = { id: number; label: string; brand: string; basePriceCents: number };

const dollars = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);

/**
 * The instant quote. As the customer picks a phone and a condition, the price updates live, using the same rule
 * the server uses (calculateQuotePriceCents), so what they see is what the quote will say. "Get my price" creates
 * the quote and locks it for 14 days. `compact` is the version in the home page hero.
 */
export function QuoteForm({
  devices,
  multipliers,
  initialDeviceId,
  compact = false,
}: {
  devices: QuoteDevice[];
  multipliers: Record<Grade, number>;
  initialDeviceId?: number;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState<QuoteFormState, FormData>(createQuoteAction, {});
  const brands = useMemo(() => [...new Set(devices.map((d) => d.brand))], [devices]);
  const initial = devices.find((d) => d.id === initialDeviceId);
  const [brand, setBrand] = useState<string>(initial?.brand ?? "");
  const [deviceId, setDeviceId] = useState<string>(initial ? String(initial.id) : "");
  const [grade, setGrade] = useState<Grade | "">("");
  // Controlled, so the entered code is kept after the server rejects it (the form is reset after each action).
  const [promoInput, setPromoInput] = useState<string>("");

  const shown = brand ? devices.filter((d) => d.brand === brand) : devices;
  const device = devices.find((d) => String(d.id) === deviceId);
  const basePrice = device && grade ? calculateQuotePriceCents(device.basePriceCents, multipliers[grade] ?? 0) : null;
  // The same shared rule createQuote uses, so "Your price" equals the quote. Unknown codes add nothing live;
  // the server rejects them on submit.
  const enteredCode = normalizePromoCode(promoInput);
  const promo =
    basePrice !== null
      ? applyPromoBonus(basePrice, enteredCode !== null && isPromoCode(enteredCode) ? enteredCode : null)
      : null;
  const price = promo ? promo.totalCents : null;
  const hasBonus = promo !== null && promo.bonusCents > 0;
  const idPrefix = compact ? "hero-" : "";
  const promoErrorId = `${idPrefix}promoCode-error`;
  const promoBonusId = `${idPrefix}promoCode-bonus`;
  const promoDescribedBy = [state.promoError ? promoErrorId : null, hasBonus ? promoBonusId : null]
    .filter(Boolean)
    .join(" ");
  const upTo = device ? bestOfferCents(device.basePriceCents, multipliers) : null;

  function chooseBrand(b: string) {
    setBrand(b);
    if (device && b && device.brand !== b) setDeviceId("");
  }

  const priceBox = (
    <div
      className={`rounded-xl p-5 ${compact ? "bg-primary-soft" : "bg-primary text-primary-foreground"}`}
      aria-live="polite"
      data-testid="live-price"
    >
      <p
        className={`text-xs font-semibold tracking-wide uppercase ${compact ? "text-primary" : "text-primary-foreground"}`}
      >
        Your price
      </p>
      {price !== null ? (
        price === 0 ? (
          <p className="font-sans mt-1 flex items-center gap-2 text-2xl font-extrabold">
            <Recycle size={22} aria-hidden="true" /> Free recycling
          </p>
        ) : (
          <p className="font-sans mt-1 text-4xl font-extrabold tabular-nums">
            {hasBonus ? formatCents(price) : dollars(price)}
          </p>
        )
      ) : upTo ? (
        <p className="font-sans mt-1 text-2xl font-extrabold">
          Up to <span className="tabular-nums">{dollars(upTo)}</span>
        </p>
      ) : (
        <p className={`mt-1 text-sm ${compact ? "text-muted-foreground" : "text-primary-foreground"}`}>
          Choose your phone and its condition.
        </p>
      )}
      {promo && hasBonus && promo.code ? (
        <p
          id={promoBonusId}
          className={`mt-1 text-sm font-semibold ${compact ? "text-primary" : "text-primary-foreground"}`}
          data-testid="live-bonus"
        >
          Includes {promo.code} bonus: +{formatCents(promo.bonusCents)}
        </p>
      ) : null}
      {device ? (
        <p className={`mt-1 text-sm ${compact ? "text-muted-foreground" : "text-primary-foreground"}`}>
          {device.label}
          {grade ? ` · ${GRADE_LABELS[grade]}` : ""}
        </p>
      ) : null}
    </div>
  );

  const errorText = state.error ? (
    <p role="alert" className="text-sm text-destructive">
      {state.error}
    </p>
  ) : null;

  const promoField = (
    <div>
      <label htmlFor={`${idPrefix}promoCode`} className="label">
        Promo code (optional)
      </label>
      <input
        id={`${idPrefix}promoCode`}
        name="promoCode"
        type="text"
        className="field"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={promoInput}
        onChange={(e) => setPromoInput(e.target.value)}
        aria-invalid={state.promoError ? true : undefined}
        aria-describedby={promoDescribedBy || undefined}
      />
      {state.promoError ? (
        <p id={promoErrorId} role="alert" className="mt-1 text-sm text-destructive">
          {state.promoError}
        </p>
      ) : null}
    </div>
  );

  const submit = (
    <button
      type="submit"
      className={`sui-btn sui-btn-primary w-full ${compact ? "" : "sui-btn-lg"}`}
      disabled={pending}
    >
      <Calculator size={18} aria-hidden="true" />
      {pending ? "Locking in your price…" : "Get my price"}
      {pending ? null : <ArrowRight size={18} aria-hidden="true" />}
    </button>
  );

  const deviceSelect = (
    <div>
      <label htmlFor={compact ? "hero-deviceId" : "deviceId"} className="label">
        Device
      </label>
      <select
        id={compact ? "hero-deviceId" : "deviceId"}
        name="deviceId"
        className="field"
        value={deviceId}
        onChange={(e) => setDeviceId(e.target.value)}
        required
      >
        <option value="" disabled>
          {brand ? `Choose your ${brand}` : "Choose your device"}
        </option>
        {shown.map((d) => (
          <option key={d.id} value={d.id}>
            {d.label}
          </option>
        ))}
      </select>
    </div>
  );

  if (compact) {
    return (
      <form action={formAction} className="space-y-4" noValidate aria-label="Instant price">
        {deviceSelect}
        <fieldset>
          <legend className="label">Condition</legend>
          <div className="grid grid-cols-2 gap-2">
            {GRADES.map((g) => (
              <label
                key={g}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-primary-soft"
                title={GRADE_DEFINITIONS[g]}
              >
                <input
                  type="radio"
                  name="grade"
                  value={g}
                  className="accent-[var(--primary)]"
                  onChange={() => setGrade(g)}
                />
                {GRADE_LABELS[g]}
              </label>
            ))}
          </div>
        </fieldset>
        {promoField}
        {priceBox}
        {errorText}
        {submit}
      </form>
    );
  }

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" noValidate>
      <div className="space-y-6">
        <section className="card space-y-4" aria-labelledby="step-phone">
          <h2 id="step-phone" className="flex items-center gap-3 text-lg font-bold">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
              1
            </span>
            Your phone
          </h2>
          <div role="group" aria-label="Brand" className="flex flex-wrap gap-2">
            {["", ...brands].map((b) => (
              <button
                key={b || "all"}
                type="button"
                aria-pressed={brand === b}
                onClick={() => chooseBrand(b)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  brand === b
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                {b || "All brands"}
              </button>
            ))}
          </div>
          {deviceSelect}
        </section>

        <section className="card space-y-4" aria-labelledby="step-condition">
          <h2 id="step-condition" className="flex items-center gap-3 text-lg font-bold">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
              2
            </span>
            Its condition
          </h2>
          <fieldset>
            <legend className="sr-only">Condition</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {GRADES.map((g) => {
                const Icon = GRADE_ICON[g];
                const gradePrice = device ? calculateQuotePriceCents(device.basePriceCents, multipliers[g] ?? 0) : null;
                return (
                  <label
                    key={g}
                    className="flex cursor-pointer gap-3 rounded-xl border border-border p-4 text-sm transition-colors hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:ring-2 has-[:checked]:ring-primary/20"
                  >
                    <input
                      type="radio"
                      name="grade"
                      value={g}
                      className="mt-1 accent-[var(--primary)]"
                      onChange={() => setGrade(g)}
                    />
                    <span className={`grade-chip grade-${g} size-9 rounded-lg`} aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="flex items-baseline justify-between gap-2">
                        <span>
                          <strong>Grade {g}</strong> — {GRADE_LABELS[g]}
                        </span>
                        {gradePrice !== null ? (
                          <span className="font-semibold tabular-nums text-primary" aria-hidden="true">
                            {gradePrice === 0 ? "Recycle" : dollars(gradePrice)}
                          </span>
                        ) : null}
                      </span>
                      <span className="block text-muted-foreground">{GRADE_DEFINITIONS[g]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>

        <section className="card space-y-4" aria-labelledby="step-promo">
          <h2 id="step-promo" className="flex items-center gap-3 text-lg font-bold">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
              3
            </span>
            Got an offer?
          </h2>
          {promoField}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {priceBox}
        {errorText}
        {submit}
        <ul className="card space-y-2.5 p-5 text-sm">
          <PromiseItem icon={Clock} text={`Price locked for ${QUOTE_VALIDITY_DAYS} days`} />
          <PromiseItem icon={Truck} text="Free shipping, or drop it at a partner store" />
          <PromiseItem icon={BadgeCheck} text="Paid within 2 business days of inspection" />
          <PromiseItem
            icon={ShieldCheck}
            text="Different condition? Accept the new price or get your phone back free"
          />
        </ul>
      </aside>
    </form>
  );
}

function PromiseItem({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
      <span>{text}</span>
    </li>
  );
}

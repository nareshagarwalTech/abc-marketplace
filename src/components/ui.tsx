import {
  Ban,
  BadgeCheck,
  Banknote,
  BellDot,
  Calculator,
  CircleCheck,
  ClipboardCheck,
  PackageOpen,
  PhoneCall,
  ScanSearch,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  SmartphoneNfc,
  Sparkles,
  Store,
  TimerOff,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { formatGradeWithLabel, type Grade } from "@/domain/pricing";

/*
 * Shared visual pieces for customer pages and the staff portal. Icons are decoration only (aria-hidden), so link,
 * button and cell names stay exactly the text you see, and screen readers read the same words as before.
 */

/** Page title with an icon tile, an optional description and optional actions on the right. */
export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="icon-tile" aria-hidden="true">
          <Icon size={20} />
        </span>
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** A section heading with a small icon. */
export function SectionHeading({ icon: Icon, id, children }: { icon: LucideIcon; id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2 text-lg font-medium">
      <span className="icon-tile size-8" aria-hidden="true">
        <Icon size={16} />
      </span>
      {children}
    </h2>
  );
}

/** Same icons as the customer quote form, so a grade looks the same everywhere. */
export const GRADE_ICON: Record<Grade, LucideIcon> = { A: Sparkles, B: Smartphone, C: SmartphoneNfc, D: Wrench };

/**
 * A grade with its colour-coded icon. The visible text (and so the accessible name) is the grade text alone:
 * "A – Like new" by default, or whatever `children` says.
 */
export function GradeBadge({ grade, children }: { grade: Grade; children?: ReactNode }) {
  const Icon = GRADE_ICON[grade];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={`grade-chip grade-${grade}`} aria-hidden="true">
        <Icon size={12} />
      </span>
      {children ?? formatGradeWithLabel(grade)}
    </span>
  );
}

export type Tone = "brand" | "info" | "warning" | "danger" | "neutral";

/** A small status pill: tinted background, coloured icon, text in the normal text colour (AA contrast). */
export function StatusPill({ tone, icon: Icon, children }: { tone: Tone; icon: LucideIcon; children: ReactNode }) {
  return (
    <span className={`pill pill-${tone}`}>
      <Icon size={12} aria-hidden="true" />
      {children}
    </span>
  );
}

const QUOTE_STATUS: Record<string, { tone: Tone; icon: LucideIcon }> = {
  quoted: { tone: "info", icon: Calculator },
  accepted: { tone: "warning", icon: ClipboardCheck },
  received: { tone: "warning", icon: PackageOpen },
  graded: { tone: "info", icon: ScanSearch },
  paid: { tone: "brand", icon: Banknote },
  expired: { tone: "neutral", icon: TimerOff },
};

/** Trade-in status, with the same icons as the customer's tracking stepper. */
export function QuoteStatus({ status }: { status: string }) {
  const s = QUOTE_STATUS[status] ?? { tone: "neutral" as const, icon: Calculator };
  return (
    <StatusPill tone={s.tone} icon={s.icon}>
      {status}
    </StatusPill>
  );
}

const ENQUIRY_STATUS: Record<string, { tone: Tone; icon: LucideIcon }> = {
  new: { tone: "warning", icon: BellDot },
  contacted: { tone: "info", icon: PhoneCall },
  closed: { tone: "neutral", icon: CircleCheck },
};

export function EnquiryStatus({ status }: { status: string }) {
  const s = ENQUIRY_STATUS[status] ?? ENQUIRY_STATUS.closed;
  return (
    <StatusPill tone={s.tone} icon={s.icon}>
      {status}
    </StatusPill>
  );
}

const LOT_STATUS: Record<string, { tone: Tone; icon: LucideIcon }> = {
  open: { tone: "brand", icon: Store },
  sold: { tone: "neutral", icon: BadgeCheck },
  withdrawn: { tone: "neutral", icon: Ban },
};

export function LotStatus({ status }: { status: string }) {
  const s = LOT_STATUS[status] ?? LOT_STATUS.withdrawn;
  return (
    <StatusPill tone={s.tone} icon={s.icon}>
      {status}
    </StatusPill>
  );
}

const RISK: Record<string, { tone: Tone; icon: LucideIcon }> = {
  low: { tone: "brand", icon: ShieldCheck },
  medium: { tone: "warning", icon: Shield },
  high: { tone: "danger", icon: ShieldAlert },
};

export function RiskPill({ risk }: { risk: string }) {
  const s = RISK[risk] ?? RISK.low;
  return (
    <StatusPill tone={s.tone} icon={s.icon}>
      {risk} risk
    </StatusPill>
  );
}

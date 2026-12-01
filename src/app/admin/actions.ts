"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import { ConfirmationRequiredError, toUserMessage } from "@/lib/errors";
import { setEnquiryStatus, setLotStatus } from "@/server/enquiries";
import { updateBasePrice, updateGradeMultiplier } from "@/server/pricing-admin";
import { gradeTradeIn, markPaid, markReceived } from "@/server/trade-ins";

export type PriceConfirmation = { oldCents: number; newCents: number; percent?: number };
export type AdminFormState = { error?: string; ok?: string; confirm?: PriceConfirmation };

export async function loginAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const passcode = String(formData.get("passcode") ?? "");
  const staffId = String(formData.get("staffId") ?? "");
  if (!(await startAdminSession(passcode, staffId))) return { error: "That passcode is not correct." };
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}

export async function updateBasePriceAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  try {
    await updateBasePrice(await getDb(), {
      deviceId: formData.get("deviceId") as string,
      basePriceDollars: formData.get("basePriceDollars") as string,
      confirmed: formData.get("confirm") === "true",
    });
  } catch (error) {
    if (error instanceof ConfirmationRequiredError) {
      const { oldCents, newCents, percent } = error.details;
      return { confirm: { oldCents, newCents, percent } };
    }
    return { error: toUserMessage(error, "updateBasePriceAction") };
  }
  revalidatePath("/admin/pricing");
  return { ok: "Saved" };
}

export async function updateMultiplierAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  try {
    await updateGradeMultiplier(await getDb(), {
      grade: formData.get("grade") as "A",
      percent: formData.get("percent") as string,
    });
  } catch (error) {
    return { error: toUserMessage(error, "updateMultiplierAction") };
  }
  revalidatePath("/admin/pricing");
  return { ok: "Saved" };
}

// ---------------------------------------------------------------------------- operations, support, wholesale

export type RowActionState = { error?: string; ok?: boolean };

async function run(paths: string[], work: () => Promise<unknown>, context: string): Promise<RowActionState> {
  await requireAdmin();
  try {
    await work();
  } catch (error) {
    return { error: toUserMessage(error, context) };
  }
  for (const p of paths) revalidatePath(p);
  return { ok: true };
}

const TRADE_IN_PATHS = ["/admin/trade-ins", "/admin/quotes", "/admin"];

export async function markReceivedAction(_prev: RowActionState, formData: FormData): Promise<RowActionState> {
  return run(TRADE_IN_PATHS, async () => markReceived(await getDb(), String(formData.get("id"))), "markReceivedAction");
}

export async function gradeAction(_prev: RowActionState, formData: FormData): Promise<RowActionState> {
  return run(
    TRADE_IN_PATHS,
    async () =>
      gradeTradeIn(await getDb(), String(formData.get("id")), {
        finalGrade: String(formData.get("finalGrade")) as "A",
        reason: String(formData.get("reason") ?? "") || undefined,
      }),
    "gradeAction",
  );
}

export async function markPaidAction(_prev: RowActionState, formData: FormData): Promise<RowActionState> {
  return run(TRADE_IN_PATHS, async () => markPaid(await getDb(), String(formData.get("id"))), "markPaidAction");
}

export async function enquiryStatusAction(_prev: RowActionState, formData: FormData): Promise<RowActionState> {
  return run(
    ["/admin/lots", "/admin"],
    async () =>
      setEnquiryStatus(await getDb(), Number(formData.get("id")), String(formData.get("status")) as "contacted"),
    "enquiryStatusAction",
  );
}

export async function lotStatusAction(_prev: RowActionState, formData: FormData): Promise<RowActionState> {
  return run(
    ["/admin/lots", "/listings", "/admin"],
    async () => setLotStatus(await getDb(), Number(formData.get("id")), String(formData.get("status")) as "sold"),
    "lotStatusAction",
  );
}

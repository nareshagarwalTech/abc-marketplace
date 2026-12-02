"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import { ConfirmationRequiredError, toUserMessage } from "@/lib/errors";
import { updateBasePrice, updateGradeMultiplier } from "@/server/pricing-admin";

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

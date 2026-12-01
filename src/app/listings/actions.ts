"use server";

import { getDb } from "@/db/client";
import { toUserMessage } from "@/lib/errors";
import { createEnquiry } from "@/server/enquiries";

export type EnquiryState = { error?: string; sent?: boolean };

export async function enquireAction(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  try {
    await createEnquiry(await getDb(), Number(formData.get("listingId")), {
      company: String(formData.get("company") ?? ""),
      email: String(formData.get("email") ?? ""),
      quantity: String(formData.get("quantity") ?? ""),
      message: String(formData.get("message") ?? "") || undefined,
    });
  } catch (error) {
    return { error: toUserMessage(error, "enquireAction") };
  }
  return { sent: true };
}

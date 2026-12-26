"use server";

import { revalidatePath } from "next/cache";

import { getAdminUser } from "@/server/auth/session";
import { issueOtp, setStatus } from "@/server/customers";

async function assertAdmin() {
  if (!(await getAdminUser())) throw new Error("Not allowed.");
}

export async function approve(uid: string) {
  await assertAdmin();
  try {
    const { otp, phone, name } = await issueOtp(uid);
    const text = `Assalam o alaikum ${name}, your Label Works verification code is ${otp}. It is valid for 24 hours.`;
    revalidatePath("/dashboard/customers", "layout");
    return { otp, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(text)}` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not approve." };
  }
}

export async function changeStatus(uid: string, status: "pending" | "rejected" | "suspended") {
  await assertAdmin();
  if (!["pending", "rejected", "suspended"].includes(status)) throw new Error("Invalid status.");
  await setStatus(uid, status);
  revalidatePath("/dashboard/customers", "layout");
}

"use server";

import { redirect } from "next/navigation";

import { DEV_OTP } from "@/lib/dev-otp";
import { normalizePhone } from "@/lib/phone";
import { getSessionUser } from "@/server/auth/session";
import { ensureProfile, verifyOtp } from "@/server/customers";

export async function submitOtp(_: string | null, form: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const otp = String(form.get("otp") ?? "").trim();
  if (otp !== DEV_OTP && !/^\d{6}$/.test(otp)) return "Enter the 6-digit code.";
  const error = await verifyOtp(user.uid, otp);
  if (error) return error;
  redirect("/dashboard/default");
}

export async function savePhone(_: string | null, form: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!phone) return "Enter a valid WhatsApp number, e.g. 03001234567.";
  await ensureProfile(user.uid, { email: user.email, name: user.name, phone });
  redirect("/verify");
}

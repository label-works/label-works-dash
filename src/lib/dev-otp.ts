/** Fixed code for local testing. Null in production builds, so it can never verify a real account. */
export const DEV_OTP = process.env.NODE_ENV === "development" ? "00000" : null;

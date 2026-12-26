/** Accepts 03XXXXXXXXX, +92..., 0092... and returns digits with country code, or null. */
export function normalizePhone(input: string) {
  let digits = input
    .replace(/[\s\-()]/g, "")
    .replace(/^\+/, "")
    .replace(/^00/, "");
  if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

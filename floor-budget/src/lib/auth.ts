import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "floor_budget_session";

const sha = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

const password = () => process.env.APP_PASSWORD;

/** Changing APP_PASSWORD changes this value, which logs out every device. */
export const sessionToken = () =>
  createHmac("sha256", password() ?? "").update("floor-budget-session").digest("hex");

export const checkPassword = (input: string) => !!password() && same(input, password()!);

/** Without a password the app is open locally but locked in production. */
export function isAuthed(cookie: string | undefined) {
  if (!password()) return process.env.NODE_ENV !== "production";
  return !!cookie && same(cookie, sessionToken());
}

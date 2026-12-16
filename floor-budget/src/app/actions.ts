"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE, isAuthed } from "@/lib/auth";
import { CATEGORIES, CUSTOM_CATEGORY, MAX_CATEGORY_LENGTH } from "@/lib/budget";
import { findCategory, insertExpense, removeExpense, upsertPlan } from "@/lib/db";

async function requireAuth() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isAuthed(session)) throw new Error("Unauthorized");
}

export type FormResult = { error: string | null; ok: boolean };

const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

const positive = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export async function savePlan(_: FormResult, form: FormData): Promise<FormResult> {
  await requireAuth();
  const budget = positive(form.get("budget"));
  const months = positive(form.get("months"));
  const start = form.get("start");
  if (!budget) return { ok: false, error: "Enter an estimate above zero." };
  if (!months) return { ok: false, error: "Enter a duration above zero." };
  if (!isDate(start)) return { ok: false, error: "Pick a valid start date." };
  await upsertPlan({ budget, months, start });
  refresh();
  return { ok: true, error: null };
}

export async function addExpense(_: FormResult, form: FormData): Promise<FormResult> {
  await requireAuth();
  const amount = positive(form.get("amount"));
  const date = form.get("date");
  const picked = String(form.get("category") ?? "");
  const typed = picked === CUSTOM_CATEGORY ? String(form.get("customCategory") ?? "") : picked;
  const name = typed.trim().replace(/\s+/g, " ");
  if (!amount) return { ok: false, error: "Enter an amount above zero." };
  if (!isDate(date)) return { ok: false, error: "Pick a valid date." };
  if (!name) return { ok: false, error: "Enter a category name." };
  if (name.length > MAX_CATEGORY_LENGTH)
    return { ok: false, error: `Keep the category under ${MAX_CATEGORY_LENGTH} characters.` };

  // Reuse an existing spelling so "labour" doesn't split from "Labour".
  const builtIn = CATEGORIES.find((c) => c.toLowerCase() === name.toLowerCase());
  await insertExpense({ amount, date, category: builtIn ?? (await findCategory(name)) ?? name });
  refresh();
  return { ok: true, error: null };
}

export async function deleteExpense(id: number) {
  await requireAuth();
  await removeExpense(id);
  refresh();
}

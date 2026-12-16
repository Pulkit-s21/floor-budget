"use client";

import { useActionState } from "react";
import { Card, Field, buttonClass, inputClass } from "@/components/ui";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="mx-auto mt-[12vh] w-full max-w-sm px-4">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Floor Budget</h1>
      <Card>
        <form action={action} className="grid gap-4">
          <Field label="Password">
            <input name="password" type="password" required autoFocus autoComplete="current-password" className={inputClass} />
          </Field>
          {error && <p className="text-sm text-bad">{error}</p>}
          <button disabled={pending} className={buttonClass}>Unlock</button>
        </form>
      </Card>
    </main>
  );
}

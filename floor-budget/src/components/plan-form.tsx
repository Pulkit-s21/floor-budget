"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { savePlan } from "@/app/actions";
import type { Plan } from "@/lib/budget";
import { Card, Field, buttonClass, inputClass } from "./ui";

function PlanForm({ plan, today, onSaved }: { plan?: Plan; today: string; onSaved?: () => void }) {
  const [state, action, pending] = useActionState(savePlan, { ok: false, error: null });

  useEffect(() => {
    if (state.ok) onSaved?.();
  }, [state, onSaved]);

  return (
    <form action={action} className="grid gap-3">
      <Field label="Total estimate (₹)">
        <input name="budget" type="number" min="1" step="any" required defaultValue={plan?.budget} className={inputClass} />
      </Field>
      <Field label="Expected duration (months)">
        <input name="months" type="number" min="0.5" step="0.5" required defaultValue={plan?.months} className={inputClass} />
      </Field>
      <Field label="Work start date">
        <input name="start" type="date" required defaultValue={plan?.start ?? today} className={inputClass} />
      </Field>
      {state.error && <p className="text-sm text-bad">{state.error}</p>}
      <button disabled={pending} className={buttonClass}>Save plan</button>
    </form>
  );
}

export function FirstPlan({ today }: { today: string }) {
  return (
    <div className="mx-auto mt-[8vh] max-w-md">
      <h1 className="text-3xl font-bold tracking-tight">Floor Budget</h1>
      <p className="mt-2 mb-6 text-mute">
        Set the estimate and timeline once, then log each expense as it happens.
      </p>
      <Card>
        <PlanForm today={today} />
      </Card>
    </div>
  );
}

export function EditPlan({ plan, today }: { plan: Plan; today: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => ref.current?.close(), []);

  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
        className="min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-line bg-card px-3 text-sm font-medium text-mute transition hover:text-ink"
      >
        Edit plan
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-card p-6 text-ink"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Edit plan</h2>
          <button aria-label="Close" onClick={close} className="cursor-pointer px-2 text-mute hover:text-ink">
            ✕
          </button>
        </div>
        {open && <PlanForm plan={plan} today={today} onSaved={close} />}
      </dialog>
    </>
  );
}

"use client";

import { useActionState, useState } from "react";
import { addExpense } from "@/app/actions";
import { CUSTOM_CATEGORY, MAX_CATEGORY_LENGTH, money } from "@/lib/budget";
import { Field, buttonClass, categoryBg, inputClass } from "./ui";

export function ExpenseForm({ today, categories }: { today: string; categories: string[] }) {
  const [state, action, pending] = useActionState(addExpense, { ok: false, error: null });
  const [amount, setAmount] = useState("");
  const [selected, setSelected] = useState(categories[0]);
  const value = Number(amount);
  const radio = "peer sr-only";
  const chip =
    "flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm transition peer-checked:border-accent peer-checked:bg-accent/10 peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40";

  return (
    <form action={action} onReset={() => {
        setAmount("");
        setSelected(categories[0]);
      }} className="grid gap-4">
      <Field label="Amount">
        <input
          name="amount"
          type="number"
          min="0.01"
          step="any"
          required
          inputMode="decimal"
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={`${inputClass} text-xl font-semibold tabular-nums`}
        />
        <span className="h-5 tabular-nums">{value > 0 ? money(value) : ""}</span>
      </Field>

      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm text-mute">Category</legend>
        <div className="grid grid-cols-2 gap-2">
          {categories.map((c) => (
            <label key={c} className="min-w-0 cursor-pointer">
              <input
                type="radio"
                name="category"
                value={c}
                checked={selected === c}
                onChange={() => setSelected(c)}
                className={radio}
              />
              <span className={chip}>
                <span className={`size-2.5 shrink-0 rounded-full ${categoryBg(c)}`} />
                <span className="truncate">{c}</span>
              </span>
            </label>
          ))}
          <label className="min-w-0 cursor-pointer">
            <input
              type="radio"
              name="category"
              value={CUSTOM_CATEGORY}
              checked={selected === CUSTOM_CATEGORY}
              onChange={() => setSelected(CUSTOM_CATEGORY)}
              className={radio}
            />
            <span className={chip}>+ Custom</span>
          </label>
        </div>
        {selected === CUSTOM_CATEGORY && (
          <input
            name="customCategory"
            required
            autoFocus
            maxLength={MAX_CATEGORY_LENGTH}
            aria-label="Custom category name"
            placeholder="e.g. Electrician"
            className={`${inputClass} mt-1`}
          />
        )}
      </fieldset>

      <Field label="Date">
        <input name="date" type="date" required defaultValue={today} className={inputClass} />
      </Field>

      {state.error && <p className="text-sm text-bad">{state.error}</p>}
      <button disabled={pending} className={buttonClass}>
        {pending ? "Adding…" : "Add expense"}
      </button>
    </form>
  );
}

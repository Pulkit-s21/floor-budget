"use client";

import { useTransition } from "react";
import { deleteExpense } from "@/app/actions";

export function DeleteButton({ id, label }: { id: number; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      aria-label={`Delete ${label}`}
      disabled={pending}
      onClick={() => {
        if (confirm(`Delete ${label}?`)) start(() => deleteExpense(id));
      }}
      className="cursor-pointer px-2 text-mute hover:text-bad disabled:opacity-50"
    >
      ✕
    </button>
  );
}

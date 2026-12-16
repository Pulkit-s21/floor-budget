import type { ReactNode } from "react";

export const inputClass =
  "w-full min-h-11 rounded-lg border border-line bg-canvas px-3 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";
export const buttonClass =
  "min-h-11 cursor-pointer rounded-lg bg-accent px-5 font-semibold text-card transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50";

const builtInBg: Record<string, string> = {
  Labour: "bg-cat-labour",
  Products: "bg-cat-products",
  Food: "bg-cat-food",
  Misc: "bg-cat-misc",
};

export const categoryBg = (category: string) => builtInBg[category] ?? "bg-mute";

export function Card({
  title,
  aside,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
      {title && (
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-semibold">{title}</h2>
          {aside && <span className="text-sm text-mute">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm text-mute">
      {label}
      {children}
    </label>
  );
}

const tones = {
  good: "bg-good-soft text-good",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-track text-mute",
};

export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

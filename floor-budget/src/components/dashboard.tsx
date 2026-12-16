import { getBudget } from "@/lib/db";
import { MIN_FORECAST_DAYS, allCategories, forecast, money, niceDate, todayIso } from "@/lib/budget";
import type { Expense, Plan } from "@/lib/budget";
import { DeleteButton } from "./delete-button";
import { ExpenseForm } from "./expense-form";
import { EditPlan, FirstPlan } from "./plan-form";
import { Badge, Card, categoryBg } from "./ui";

export async function Dashboard() {
  const { plan, expenses } = await getBudget();
  const today = todayIso();

  if (!plan) return <FirstPlan today={today} />;

  const spent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const f = forecast(plan, spent, today);

  return (
    <>
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Floor Budget</h1>
          <p className="text-sm text-mute">
            Started {niceDate(plan.start)} · {plan.months} month{plan.months === 1 ? "" : "s"} planned
          </p>
        </div>
        <EditPlan plan={plan} today={today} />
      </header>

      {/* Phone order: summary, add, expenses, categories. Desktop: two columns. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr] lg:gap-6">
        <div className="grid gap-4 lg:gap-6">
          <Status plan={plan} spent={spent} timeUsedPct={f.timeUsedPct} />
          <Forecast plan={plan} spent={spent} f={f} />
        </div>
        <div className="grid gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-6">
          <Card title="Add expense">
            <ExpenseForm today={today} categories={allCategories(expenses)} />
          </Card>
          <ExpenseList expenses={expenses} />
        </div>
        <Categories expenses={expenses} spent={spent} />
      </div>
    </>
  );
}

function Meter({ label, pct, detail, tone }: { label: string; pct: number; detail: string; tone: string }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-mute tabular-nums">{detail}</span>
      </div>
      <div className="h-2.5 rounded-full bg-track">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

function Status({ plan, spent, timeUsedPct }: { plan: Plan; spent: number; timeUsedPct: number }) {
  const left = plan.budget - spent;
  const over = left < 0;
  const spentPct = (spent / plan.budget) * 100;
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-mute">
            {over ? "Over the estimate by" : `Remaining of ${money(plan.budget)}`}
          </p>
          <p className={`mt-1 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl ${over ? "text-bad" : ""}`}>
            {money(Math.abs(left))}
          </p>
        </div>
        <Badge tone={over ? "bad" : "good"}>{over ? "OVER BUDGET" : "UNDER BUDGET"}</Badge>
      </div>
      <div className="mt-6 grid gap-4">
        <Meter
          label="Money used"
          pct={spentPct}
          detail={`${money(spent)} · ${Math.round(spentPct)}%`}
          tone={over ? "bg-bad" : "bg-accent"}
        />
        <Meter label="Time used" pct={timeUsedPct} detail={`${Math.round(timeUsedPct)}%`} tone="bg-mute" />
      </div>
    </Card>
  );
}

function Forecast({ plan, spent, f }: { plan: Plan; spent: number; f: ReturnType<typeof forecast> }) {
  const alreadyOver = spent > plan.budget;
  const projected = alreadyOver ? Math.max(spent, f.projected ?? 0) : f.projected;
  const diff = projected === null ? 0 : projected - plan.budget;

  let note = `Needs at least one expense and ${MIN_FORECAST_DAYS} days since the start date.`;
  if (alreadyOver) note = `Already past the estimate. Expected overrun: ${money(diff)}.`;
  else if (projected !== null && f.finished) note = "Planned time is over, so this is the final spend so far.";
  else if (projected !== null)
    note = `At the current pace you finish ${money(Math.abs(diff))} ${diff > 0 ? "over" : "under"} the estimate.`;

  return (
    <Card title="Forecast at completion">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-3xl font-bold tracking-tight tabular-nums">{projected === null ? "—" : money(projected)}</p>
        {projected === null ? (
          <Badge tone="neutral">TOO EARLY</Badge>
        ) : diff > 0 ? (
          <Badge tone="bad">WILL GO OVER</Badge>
        ) : (
          <Badge tone="good">WILL STAY UNDER</Badge>
        )}
      </div>
      <p className="mt-1 text-sm text-mute">{note}</p>
      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-3">
        <Stat label="Spending / month" value={money(f.monthlyRate)} />
        <Stat
          label="Can spend / month"
          value={f.monthlyAllowance === null ? "—" : money(Math.max(0, f.monthlyAllowance))}
        />
        <Stat label="Months left" value={f.monthsLeft.toFixed(1)} />
      </dl>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function Categories({ expenses, spent }: { expenses: Expense[]; spent: number }) {
  return (
    <Card title="By category">
      <div className="grid gap-3">
        {allCategories(expenses).map((c) => {
          const total = expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0);
          const pct = spent ? (total / spent) * 100 : 0;
          return (
            <div key={c} className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate" title={c}>{c}</span>
              <div className="h-2 rounded-full bg-track">
                <div className={`h-full rounded-full ${categoryBg(c)}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="min-w-28 text-right tabular-nums">
                {money(total)} <span className="text-mute">· {Math.round(pct)}%</span>
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ExpenseList({ expenses }: { expenses: Expense[] }) {
  const months = Map.groupBy(expenses, (e) => e.date.slice(0, 7));
  return (
    <Card title="Expenses" aside={expenses.length ? `${expenses.length} total` : undefined}>
      {expenses.length === 0 ? (
        <p className="py-6 text-center text-sm text-mute">Nothing logged yet. Add your first expense above.</p>
      ) : (
        <div className="grid gap-5">
          {[...months].map(([month, items]) => (
            <div key={month}>
              <div className="mb-1 flex justify-between text-sm text-mute">
                <span>{niceDate(`${month}-01`).replace(/^\d+ /, "")}</span>
                <span className="tabular-nums">{money(items.reduce((s, e) => s + e.amount, 0))}</span>
              </div>
              <ul className="divide-y divide-line">
                {items.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <span className={`size-2.5 shrink-0 rounded-full ${categoryBg(e.category)}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{e.category}</p>
                      <p className="text-xs text-mute">{niceDate(e.date)}</p>
                    </div>
                    <span className="font-semibold tabular-nums">{money(e.amount)}</span>
                    <DeleteButton id={e.id} label={`${money(e.amount)} (${e.category})`} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

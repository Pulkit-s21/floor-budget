import "server-only"
import fs from "node:fs"
import path from "node:path"
import { createClient, type Client } from "@libsql/client"
import { connection } from "next/server"
import type { Expense, Plan } from "./budget"

function connect() {
  if (process.env.TURSO_DATABASE_URL) {
    return createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    })
  }
  if (process.env.VERCEL) throw new Error("TURSO_DATABASE_URL is not set.")
  const file =
    process.env.DB_PATH ?? path.join(process.cwd(), "data", "budget.db")
  fs.mkdirSync(path.dirname(file), { recursive: true })
  return createClient({ url: `file:${file}` })
}

let ready: Promise<Client> | undefined

function db() {
  ready ??= (async () => {
    const client = connect()
    await client.batch([
      `CREATE TABLE IF NOT EXISTS plan (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        budget REAL NOT NULL,
        months REAL NOT NULL,
        start TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        category TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS processed_tool_calls (
        id TEXT PRIMARY KEY,
        tool_name TEXT NOT NULL,
        result TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
    ])
    return client
  })().catch((error) => {
    ready = undefined // let the next request retry
    throw error
  })
  return ready
}

export async function getBudget() {
  await connection()
  const client = await db()
  const [plans, rows] = await client.batch([
    "SELECT budget, months, start FROM plan WHERE id = 1",
    "SELECT id, amount, date, category FROM expenses ORDER BY date DESC, id DESC",
  ])
  const p = plans.rows[0]
  const plan: Plan | null = p
    ? {
        budget: Number(p.budget),
        months: Number(p.months),
        start: String(p.start),
      }
    : null
  const expenses: Expense[] = rows.rows.map((r) => ({
    id: Number(r.id),
    amount: Number(r.amount),
    date: String(r.date),
    category: String(r.category),
  }))
  return { plan, expenses }
}

export async function upsertPlan({ budget, months, start }: Plan) {
  await (
    await db()
  ).execute({
    sql: `INSERT INTO plan (id, budget, months, start) VALUES (1, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET budget = excluded.budget, months = excluded.months, start = excluded.start`,
    args: [budget, months, start],
  })
}

export async function insertExpense({
  amount,
  date,
  category,
}: Omit<Expense, "id">) {
  await (
    await db()
  ).execute({
    sql: "INSERT INTO expenses (amount, date, category) VALUES (?, ?, ?)",
    args: [amount, date, category],
  })
}

export async function findCategory(name: string) {
  const { rows } = await (
    await db()
  ).execute({
    sql: "SELECT category FROM expenses WHERE category = ? COLLATE NOCASE LIMIT 1",
    args: [name],
  })
  return rows[0] ? String(rows[0].category) : undefined
}

export async function removeExpense(id: number) {
  await (
    await db()
  ).execute({ sql: "DELETE FROM expenses WHERE id = ?", args: [id] })
}

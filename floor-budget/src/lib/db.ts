import "server-only"
import fs from "node:fs"
import path from "node:path"
import { createClient, type Client } from "@libsql/client"
import { connection } from "next/server"
import type { Expense, Plan } from "./budget"
let ready: Promise<Client> | undefined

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
      `CREATE TABLE IF NOT EXISTS pending_actions (
        id TEXT PRIMARY KEY,
        tool_name TEXT NOT NULL,
        arguments TEXT NOT NULL,
        expires_at TEXT NOT NULL,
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
  const existingCategory = await findCategory(category)

  const finalCategory = existingCategory ?? category.trim()

  await (
    await db()
  ).execute({
    sql: "INSERT INTO expenses (amount, date, category) VALUES (?, ?, ?)",
    args: [amount, date, finalCategory],
  })
}

export async function getProcessedToolCalls(id: string) {
  const client = await db()

  const result = await client.execute({
    sql: "SELECT tool_name, result from processed_tool_calls WHERE id = ?",
    args: [id],
  })

  const row = result.rows[0]

  if (!row) return null

  return {
    toolName: String(row.tool_name),
    result: JSON.parse(String(row.result)),
  }
}

export async function saveProcessedToolCalls(
  id: string,
  toolName: string,
  result: unknown,
) {
  const client = await db()

  await client.execute({
    sql: "INSERT INTO processed_tool_calls (id, tool_name, result) VALUES (?, ?, ?)",
    args: [id, toolName, JSON.stringify(result)],
  })
}

export async function createPendingAction(
  id: string,
  toolName: string,
  args: unknown,
) {
  const client = await db()

  await client.execute({
    sql: "INSERT INTO pending_actions (id, tool_name, arguments, expires_at) VALUES (?,?,?,?)",
    args: [
      id,
      toolName,
      JSON.stringify(args),
      new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    ],
  })
}

export async function getPendingAction(id: string) {
  const client = await db()

  const result = await client.execute({
    sql: "SELECT * FROM pending_actions WHERE id = ?",
    args: [id],
  })

  const row = result.rows[0]

  if (!row) return null

  return {
    id: String(row.id),
    toolName: String(row.tool_name),
    arguments: JSON.parse(String(row.arguments)),
    expiresAt: String(row.expires_at),
  }
}

export async function deletePendingAction(id: string) {
  const client = await db()

  await client.execute({
    sql: "DELETE FROM pending_actions WHERE id = ?",
    args: [id],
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

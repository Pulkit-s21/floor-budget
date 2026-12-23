import { createClient } from "@libsql/client"
import path from "node:path"

const local = createClient({
  url: `file:${path.resolve("data/budget-backup.db")}`,
})

const remote = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
})

async function migrate() {
  if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error("Turso environment variables are missing.")
  }

  try {
    // Read data from the local backup
    const { rows: plans } = await local.execute(
      "SELECT id, budget, months, start FROM plan WHERE id = 1",
    )

    const { rows: expenses } = await local.execute(
      "SELECT id, amount, date, category FROM expenses ORDER BY id",
    )

    console.log(
      `Found ${plans.length} plan and ${expenses.length} expenses locally.`,
    )

    // Create tables in Turso if they don't exist
    await remote.execute(`
      CREATE TABLE IF NOT EXISTS plan (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        budget REAL NOT NULL,
        months REAL NOT NULL,
        start TEXT NOT NULL
      )
    `)

    await remote.execute(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        category TEXT NOT NULL
      )
    `)

    await remote.execute(`
      CREATE TABLE IF NOT EXISTS processed_tool_calls (
        id TEXT PRIMARY KEY,
        tool_name TEXT NOT NULL,
        result TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)

    await remote.execute(`
      CREATE TABLE IF NOT EXISTS pending_actions (
        id TEXT PRIMARY KEY,
        tool_name TEXT NOT NULL,
        arguments TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Never overwrite existing remote data
    const { rows: existing } = await remote.execute(`
      SELECT
        (SELECT COUNT(*) FROM plan) AS plan_count,
        (SELECT COUNT(*) FROM expenses) AS expense_count
    `)

    if (
      Number(existing[0].plan_count) > 0 ||
      Number(existing[0].expense_count) > 0
    ) {
      throw new Error(
        "Turso already contains budget data. Migration stopped to prevent overwriting it.",
      )
    }

    // Preserve original IDs
    const statements = []

    for (const plan of plans) {
      statements.push({
        sql: "INSERT INTO plan (id, budget, months, start) VALUES (?, ?, ?, ?)",
        args: [
          Number(plan.id),
          Number(plan.budget),
          Number(plan.months),
          String(plan.start),
        ],
      })
    }

    for (const expense of expenses) {
      statements.push({
        sql: "INSERT INTO expenses (id, amount, date, category) VALUES (?, ?, ?, ?)",
        args: [
          Number(expense.id),
          Number(expense.amount),
          String(expense.date),
          String(expense.category),
        ],
      })
    }

    if (statements.length > 0) {
      await remote.batch(statements, "write")
    }

    // Verify migrated data
    const { rows: migratedExpenses } = await remote.execute(
      "SELECT COUNT(*) AS total FROM expenses",
    )

    const { rows: migratedPlan } = await remote.execute(
      "SELECT * FROM plan WHERE id = 1",
    )

    console.log("\nMigration completed.")
    console.log("Expenses migrated:", Number(migratedExpenses[0].total))
    console.log("Plan:", migratedPlan[0] ?? "No plan found")
  } finally {
    await local.close()
    await remote.close()
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error.message)
  process.exitCode = 1
})

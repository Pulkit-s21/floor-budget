import { randomUUID } from "crypto"
import { MAX_CATEGORY_LENGTH } from "../budget"
import { createPendingAction, getBudget, insertExpense } from "../db"

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string") return false

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [year, month, day] = value.split("-").map(Number)

  const parsed = new Date(Date.UTC(year, month - 1, day))

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

export async function handleAddExpense(args: {
  amount: number
  category: string
  date?: string
}) {
  const { amount, category, date } = args

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid expense amount")
  }

  if (
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > MAX_CATEGORY_LENGTH
  ) {
    throw new Error("Invalid expense category")
  }

  const expenseDate =
    date ??
    new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    })

  if (!isValidDate(expenseDate))
    throw new Error("Invalid expense date. Expected YYYY-MM-DD")

  return insertExpense({
    amount,
    category: category.trim(),
    date: expenseDate,
  })
}

export async function handleGetExpenses(args: {
  minAmount?: number
  maxAmount?: number
  category?: string
  startDate?: string
  endDate?: string
}) {
  const budget = await getBudget()

  console.log("Expenses fetched from DB:", budget.expenses)
  const { minAmount, maxAmount, category, startDate, endDate } = args

  for (const amount of [minAmount, maxAmount]) {
    if (amount !== undefined && (!Number.isFinite(amount) || amount < 0)) {
      throw new Error("Invalid amount filter")
    }
  }

  if (
    minAmount !== undefined &&
    maxAmount !== undefined &&
    minAmount > maxAmount
  ) {
    throw new Error("Minimum amount cannot exceed maximum amount")
  }

  if (
    category !== undefined &&
    (typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > MAX_CATEGORY_LENGTH)
  ) {
    throw new Error("Invalid category filter")
  }

  if (startDate !== undefined && !isValidDate(startDate)) {
    throw new Error("Invalid start date")
  }

  if (endDate !== undefined && !isValidDate(endDate)) {
    throw new Error("Invalid end date")
  }

  if (startDate !== undefined && endDate !== undefined && startDate > endDate) {
    throw new Error("Start date cannot be after end date")
  }

  const { expenses } = await getBudget()

  const filteredExpenses = expenses.filter((expense) => {
    if (minAmount !== undefined && expense.amount < minAmount) {
      return false
    }
    if (maxAmount !== undefined && expense.amount > maxAmount) {
      return false
    }
    if (
      category !== undefined &&
      expense.category.toLowerCase() !== category.toLowerCase()
    ) {
      return false
    }
    if (startDate !== undefined && expense.date < startDate) {
      return false
    }
    if (endDate !== undefined && expense.date > endDate) {
      return false
    }

    return true
  })

  const total = filteredExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  )

  return {
    expenses: filteredExpenses,
    count: filteredExpenses.length,
    total,
  }
}

export async function handleDeleteExpense(args: { id: number }) {
  const confirmationId = randomUUID()

  await createPendingAction(confirmationId, "delete_expense", args)

  return {
    requiresConfirmation: true,
    confirmationId,
    message: `Are you sure you want to delete expense ${args.id}`,
  }
}

export const toolHandlers = {
  add_expense: handleAddExpense,
  get_expenses: handleGetExpenses,
  delete_expense: handleDeleteExpense,
}

export type Message = {
  role: "user" | "assistant"
  content: string
}

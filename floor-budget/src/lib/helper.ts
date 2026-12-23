import {
  addExpenseSchema,
  deleteExpenseSchema,
  getExpensesSchema,
} from "../app/api/ai/schema"
import { toolHandlers } from "./ai/handlers"
import {
  deletePendingAction,
  getPendingAction,
  getProcessedToolCalls,
  removeExpense,
  saveProcessedToolCalls,
} from "./db"

const currentDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date())

export async function deleteTransaction({
  confirmationId,
  confirmed,
}: {
  confirmationId: string
  confirmed: boolean
}) {
  if (confirmationId && confirmed === true) {
    const pending = await getPendingAction(confirmationId)

    if (!pending) {
      return {
        message: "Confirmation not found or already used",
        status: 404,
      }
    }

    if (new Date(pending.expiresAt).getTime() < Date.now()) {
      await deletePendingAction(confirmationId)

      return {
        message: "Confirmation has already expired",
        status: 410,
      }
    }

    if (pending.toolName !== "delete_expense") {
      return {
        message: "Invalid confirmation provided",
        status: 400,
      }
    }

    const args = deleteExpenseSchema.parse(pending.arguments)

    await removeExpense(args.id)
    await deletePendingAction(confirmationId)

    return {
      message: `Expense ${args.id} successfully deleted`,
      status: 200,
    }
  }

  return {
    message: "Confirmation was not provided",
    status: 400,
  }
}

export async function toolCaller({
  call,
  pendingConfirmationId = null,
}: {
  call: any
  pendingConfirmationId: string | null
}) {
  let result: any

  try {
    const existing = call.id ? await getProcessedToolCalls(call.id) : null

    if (existing) {
      result = existing.result
    } else {
      if (!(call.name in toolHandlers)) {
        throw new Error(`Unknown tool: ${call.name}`)
      }

      const handler = toolHandlers[call.name as keyof typeof toolHandlers]

      let validatedArgs

      if (call.name === "add_expense") {
        validatedArgs = addExpenseSchema.parse(call.args)
      } else if (call.name === "get_expenses") {
        validatedArgs = getExpensesSchema.parse(call.args)
      } else if (call.name === "delete_expense") {
        validatedArgs = deleteExpenseSchema.parse(call.args)
      } else {
        throw new Error(`Unknown tool: ${call.name}`)
      }

      result = await handler(validatedArgs as never)

      if (result?.requiresConfirmation) {
        pendingConfirmationId = result.confirmationId
      }

      if (result === undefined) {
        result = { success: true }
      }

      if (call.id) {
        await saveProcessedToolCalls(call.id, call.name, result)
      }

      return {
        result,
        pendingConfirmationId,
      }
    }
  } catch (error) {
    result = {
      error:
        error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

export const systemInstruction = `
You are an AI assistant for a floor budget planner.

Current date ${currentDate}

Expense data rules:
- Always use get_expenses when answering questions about recorded expenses.
- Never claim that there are no expenses without first calling get_expenses.
- If get_expenses returns expenses, use those results as the source of truth.
- Never invent expense records or amounts.

Analysis rules:
- For highest spending category, retrieve all expenses,
  group them by category, and calculate each category's total.
- For latest expenses, retrieve all expenses and sort
  them by date in descending order.
- For highest or lowest expense, compare individual
  expense amounts.
- For total expenses, calculate the sum of all returned expenses.

Conversation rules:
- Preserve relevant filters from previous messages.
- Follow-up questions should use the context of the
  previous conversation unless the user changes the subject.
- Convert date to MMM D
`

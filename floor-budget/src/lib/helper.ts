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
      return Response.json(
        { message: "Confirmation not found or already used" },
        { status: 404 },
      )
    }

    if (new Date(pending.expiresAt).getTime() < Date.now()) {
      await deletePendingAction(confirmationId)

      return Response.json(
        { message: "Confirmation has already expired" },
        { status: 410 },
      )
    }

    if (pending.toolName !== "delete_expense") {
      return Response.json(
        { message: "Invalid confirmation provided" },
        { status: 400 },
      )
    }

    const args = deleteExpenseSchema.parse(pending.arguments)

    await removeExpense(args.id)
    await deletePendingAction(confirmationId)

    return Response.json(
      { message: `Expense ${args.id} successfully deleted` },
      { status: 200 },
    )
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

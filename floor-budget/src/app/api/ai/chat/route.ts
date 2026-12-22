import { NextResponse } from "next/server"
import { geminiAi } from "../../../../lib/geminiai"
import {
  addExpenseTool,
  deleteExpenseTool,
  getExpensesTool,
} from "../../../../lib/ai/tools"
import { toolHandlers } from "../../../../lib/ai/handlers"
import {
  deletePendingAction,
  getPendingAction,
  getProcessedToolCalls,
  removeExpense,
  saveProcessedToolCalls,
} from "../../../../lib/db"
import type { Part } from "@google/genai"
import {
  addExpenseSchema,
  deleteExpenseSchema,
  getExpensesSchema,
} from "../schema"

export async function POST(req: Request) {
  const body = await req.json()
  const message = body.message
  const confirmationId = body.confirmationId
  const confirmed = body.confirmed

  let iterations = 0
  const MAX_ITERATIONS = 5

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

  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 })
  }

  const contents = [
    {
      role: "user" as const,
      parts: [{ text: message }],
    },
  ]

  let currentRes = await geminiAi.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents,
    config: {
      tools: [
        {
          functionDeclarations: [
            addExpenseTool,
            getExpensesTool,
            deleteExpenseTool,
          ],
        },
      ],
    },
  })

  let pendingConfirmationId: string | null = null

  while (currentRes.functionCalls?.length && iterations < MAX_ITERATIONS) {
    iterations++
    const modelContent = currentRes.candidates?.[0]?.content

    if (!modelContent) throw new Error("Gemini did not return model content")
    contents.push(modelContent)

    const functionResponses: Part[] = []

    for (const call of currentRes.functionCalls) {
      if (!call.name) continue

      let result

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
        }
      } catch (error) {
        result = {
          error:
            error instanceof Error
              ? error.message
              : "An unexpected error occurred",
        }
      }

      functionResponses.push({
        functionResponse: {
          name: call.name,
          response: { result },
          id: call.id,
        },
      })
    }

    // Append the results of tool execution
    contents.push({
      role: "user",
      parts: functionResponses,
    })

    // Ask Gemini what to do next
    currentRes = await geminiAi.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: {
        tools: [
          {
            functionDeclarations: [
              addExpenseTool,
              getExpensesTool,
              deleteExpenseTool,
            ],
          },
        ],
      },
    })
  }

  if (currentRes.functionCalls?.length) {
    return NextResponse.json(
      { error: "Agent reached its maximum tool-call limit." },
      { status: 500 },
    )
  }

  return NextResponse.json({
    response: currentRes.text,
    confirmationId: pendingConfirmationId,
  })
}

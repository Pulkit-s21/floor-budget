import { NextResponse } from "next/server"
import { geminiAi } from "../../../../lib/geminiai"
import {
  addExpenseTool,
  deleteExpenseTool,
  getExpensesTool,
} from "../../../../lib/ai/tools"
import type { Part } from "@google/genai"
import { deleteTransaction, toolCaller } from "../../../../lib/helper"

export async function POST(req: Request) {
  const body = await req.json()
  const message = body.message
  const confirmationId = body.confirmationId
  const confirmed = body.confirmed

  let iterations = 0
  const MAX_ITERATIONS = 5

  let result

  // delete message
  if (confirmationId) {
    const result = await deleteTransaction({
      confirmationId,
      confirmed,
    })

    return NextResponse.json({ result })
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

  let toolResult
  let pendingConfirmationId: string | null = null

  while (currentRes.functionCalls?.length && iterations < MAX_ITERATIONS) {
    iterations++
    const modelContent = currentRes.candidates?.[0]?.content

    if (!modelContent) throw new Error("Gemini did not return model content")
    contents.push(modelContent)

    const functionResponses: Part[] = []

    for (const call of currentRes.functionCalls) {
      if (!call.name) continue

      // tool calling
      toolResult = await toolCaller({ call, pendingConfirmationId })

      result = toolResult?.result

      if (toolResult?.pendingConfirmationId) {
        pendingConfirmationId = toolResult?.pendingConfirmationId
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

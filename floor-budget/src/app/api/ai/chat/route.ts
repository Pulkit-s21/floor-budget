import { NextResponse } from "next/server"
import { geminiAi } from "../../../../lib/geminiai"
import {
  addExpenseTool,
  deleteExpenseTool,
  getExpensesTool,
} from "../../../../lib/ai/tools"
import { GoogleGenAI, type Content, type Part } from "@google/genai"
import {
  deleteTransaction,
  systemInstruction,
  toolCaller,
} from "../../../../lib/helper"

export async function POST(req: Request) {
  const body = await req.json()
  const message = body.message
  const confirmationId = body.confirmationId
  const confirmed = body.confirmed
  const rawHistory = body.history
  const history: {
    role: "user" | "model"
    content: string
  }[] = []

  if (rawHistory !== undefined) {
    if (!Array.isArray(rawHistory)) {
      return NextResponse.json(
        { error: "Invalid conversation history" },
        { status: 400 },
      )
    }

    for (const item of rawHistory) {
      if (
        !item ||
        !["user", "model"].includes(item.role) ||
        typeof item.content !== "string" ||
        !item.content.trim()
      ) {
        return NextResponse.json(
          { error: "Invalid conversation history" },
          { status: 400 },
        )
      }

      history.push({
        role: item.role,
        content: item.content,
      })
    }
  }

  let iterations = 0
  const MAX_ITERATIONS = 5

  let result

  // delete message
  if (confirmationId) {
    const result = await deleteTransaction({
      confirmationId,
      confirmed,
    })

    return NextResponse.json({
      response: result.message,
      status: result.status,
    })
  }

  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 })
  }

  const contents: Content[] = []

  contents.push(
    ...history.slice(-20).map((item) => ({
      role: item.role,
      parts: [{ text: item.content }],
    })),
  )

  contents.push({
    role: "user",
    parts: [{ text: message }],
  })

  let currentRes = await geminiAi.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents,
    config: {
      systemInstruction: systemInstruction,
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

      console.log("Tool called:", call.name)
      console.log("Tool arguments:", call.args)
      console.log("Tool result:", result)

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
        systemInstruction: systemInstruction,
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

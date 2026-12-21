import { NextResponse } from "next/server"
import { geminiAi } from "../../../../lib/geminiai"
import { addExpenseTool, getExpensesTool } from "../../../../lib/ai/tools"
import { toolHandlers } from "../../../../lib/ai/handlers"

export async function POST(req: Request) {
  const body = await req.json()
  const message = body.message
  let iterations = 0
  const MAX_ITERATIONS = 5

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
          functionDeclarations: [addExpenseTool, getExpensesTool],
        },
      ],
    },
  })

  while (currentRes.functionCalls?.length && iterations < MAX_ITERATIONS) {
    iterations++
    const modelContent = currentRes.candidates?.[0]?.content

    if (!modelContent) throw new Error("Gemini did not return model content")
    contents.push(modelContent)

    const functionResponses = []

    for (const call of currentRes.functionCalls) {
      if (!call.name) continue

      const handler = toolHandlers[call.name as keyof typeof toolHandlers]

      if (!handler) {
        throw new Error(`Unknown tool: ${call.name}`)
      }

      try {
        const result = await handler(call.args as never)

        functionResponses.push({
          functionResponse: {
            name: call.name,
            response: { result },
            id: call.id,
          },
        })
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "An unexpected error occurred"

        functionResponses.push({
          functionResponse: {
            name: call.name,
            response: {
              error: errorMessage,
            },
            id: call.id,
          },
        })
      }
    }

    // Append the results of tool execution
    contents.push({
      role: "user",
      parts: functionResponses,
    })

    // Ask Gemini what to do next
    currentRes = await geminiAi.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        tools: [
          {
            functionDeclarations: [addExpenseTool, getExpensesTool],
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
  })
}

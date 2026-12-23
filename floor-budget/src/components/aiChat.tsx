"use client"

import type { Message } from "../lib/ai/handlers"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ChatHistory } from "./chatHistory"
import { ConfirmSection } from "./confirmArea"
import { Prompts } from "./Prompts"
import { ChatForm } from "./ChatForm"

export function AiChat() {
  const router = useRouter()

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [confirmationId, setConfirmationId] = useState<string | null>(null)

  async function sendMessage(messageOverride?: string) {
    const message = (messageOverride ?? input).trim()

    if (!message || loading) return

    setMessages((prev) => [...prev, { role: "user", content: message }])
    setInput("")
    setLoading(true)

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({
          message,
          history: messages.map((msg) => ({
            role: msg.role === "assistant" ? "model" : "user",
            content: msg.content,
          })),
        }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Something went wrong")

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ])

      setConfirmationId(data.confirmationId ?? null)

      router.refresh()
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Request Failed",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function confirmDelete(confirmed: boolean) {
    if (!confirmationId || loading) return
    setLoading(true)

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({ confirmationId, confirmed }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Something went wrong")

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ])

      setConfirmationId(null)

      router.refresh()
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Request Failed",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-line bg-card p-4 sm:p-6">
      <h2 className="text-lg md:text-xl font-bold">AI Budget Assistant</h2>
      <p className="mb-4 text-sm md:text-base text-mute">
        Ask questions, add expenses or manage your expense records.
      </p>

      <ChatHistory loading={loading} messages={messages} />

      <ConfirmSection
        loading={loading}
        confirmationId={confirmationId}
        confirmDelete={confirmDelete}
      />

      {/* Quick Prompts */}
      <Prompts loading={loading} sendMessage={sendMessage} />

      <ChatForm
        loading={loading}
        input={input}
        sendMessage={sendMessage}
        setInput={setInput}
      />
    </section>
  )
}

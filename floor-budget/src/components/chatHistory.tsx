"use client"

import type { Message } from "../lib/ai/handlers"
import { useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

export function ChatHistory({
  messages,
  loading,
}: {
  loading: boolean
  messages: Message[]
}) {
  const [thinkingIndex, setThinkingIndex] = useState(0)
  const chatContainerRef = useRef<HTMLDivElement>(null)

  const CATEGORIES = [
    "Plumbing",
    "Thekedar",
    "Labour",
    "Bricks",
    "Cement",
    "Sariya",
    "Reta",
    "Bajri",
    "Malba Extraction",
  ]

  const AI_THINK = [
    "Thinking",
    "Building the answer",
    "Fighting the black dragon",
    "Driving curvv",
    "Tea break",
  ]

  const [randomNum, setRandomNum] = useState<number | null>(null)

  useEffect(() => {
    setRandomNum(Math.floor(Math.random() * CATEGORIES.length))
  }, [])

  useEffect(() => {
    const container = chatContainerRef.current
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      })
    }
  }, [messages, loading])

  useEffect(() => {
    if (!loading) return

    const interval = setInterval(() => {
      setThinkingIndex((prev) => {
        const next = Math.floor(Math.random() * AI_THINK.length)

        return next === prev ? (next + 1) % AI_THINK.length : next
      })
    }, 2000)

    return () => clearInterval(interval)
  }, [loading, AI_THINK.length])

  return (
    <div
      ref={chatContainerRef}
      className="mb-4 grid max-h-96 gap-3 overflow-y-auto"
    >
      <p className="py-8 text-center text-sm md:text-lg text-mute">
        {`Try asking: Show me all expenses for ${
          randomNum !== null ? CATEGORIES[randomNum] : "any"
        } Category...`}
      </p>

      {messages.map((message, i) => (
        <div
          key={i}
          className={`max-w-[90%] rounded-xl px-4 py-3 text-sm md:text-base leading-6 ${
            message.role === "user"
              ? "ml-auto bg-accent text-white"
              : "mr-auto bg-track"
          }`}
        >
          {message.role === "assistant" ? (
            <div
              className="prose prose-sm max-w-none wrap-break-word
                        prose-p:my-2
                        prose-strong:font-semibold
                        prose-ul:my-2 prose-ul:list-disc prose-ul:pl-5
                        prose-ol:my-2 prose-ol:list-decimal prose-ol:pl-5
                        prose-li:my-1
                        prose-headings:font-semibold
                        prose-table:w-full
                        prose-th:border prose-th:border-line prose-th:p-2
                        prose-td:border prose-td:border-line prose-td:p-2"
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="whitespace-pre-wrap">{message.content}</p>
          )}
        </div>
      ))}

      {loading && (
        <p className="text-mute text-sm md:text-base">{`${AI_THINK[thinkingIndex]}...`}</p>
      )}
    </div>
  )
}

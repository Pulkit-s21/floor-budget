export function Prompts({
  loading,
  sendMessage,
}: {
  loading: boolean
  sendMessage: (messageOverride?: string | undefined) => void
}) {
  return (
    <div className="mb-3">
      <div className="flex flex-wrap gap-2">
        {[
          "Show my total expenses",
          "Show this month's expenses",
          "Which category has the highest spending?",
          "Show my latest expenses",
        ].map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
            className="rounded-full border border-line px-3 py-2 text-xs md:text-sm transition hover:border-accent hover:bg-track disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ChatForm({
  input,
  setInput,
  loading,
  sendMessage,
}: {
  loading: boolean
  input: string
  setInput: (value: React.SetStateAction<string>) => void
  sendMessage: (messageOverride?: string | undefined) => void
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        sendMessage()
      }}
      className="flex gap-2"
    >
      <input
        placeholder="Ask your budget assistant"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={loading}
        className="min-w-0 flex-1 rounded-lg border border-line bg-transparent px-3 py-2 text-sm md:text-base outline-none focus:border-accent"
      />
      <button
        className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
        disabled={loading || !input.trim()}
        type="submit"
      >
        Send
      </button>
    </form>
  )
}

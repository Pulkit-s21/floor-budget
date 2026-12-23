import { Suspense } from "react"
import { Dashboard } from "@/components/dashboard"
import { AiChat } from "../components/aiChat"

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-12 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-4">
        <AiChat />

        <Suspense fallback={<p className="text-mute">Loading…</p>}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  )
}

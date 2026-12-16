import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-12 sm:px-6 lg:py-10">
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(
      JSON.stringify({
        action: "app.error_boundary",
        digest: error.digest,
        error: {
          message: error.message,
          name: error.name,
        },
        level: "error",
        service: "etika-flow-ai",
        timestamp: new Date().toISOString(),
      }),
    );
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#070B14] p-4 text-white">
      <section className="panel max-w-xl p-6">
        <p className="eyebrow">System Recovery</p>
        <h1 className="text-3xl font-semibold text-white">Something needs attention</h1>
        <p className="mt-3 text-sm leading-6 text-[#9CA3AF]">
          The workspace hit an unexpected state. Your session is still protected; retry the view or return to the login screen if the issue persists.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button className="primary-button h-11" onClick={reset}>
            Try again
          </button>
          <a className="secondary-button h-11" href="/login">
            Back to login
          </a>
        </div>
      </section>
    </main>
  );
}

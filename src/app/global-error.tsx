"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error(
    JSON.stringify({
      action: "app.global_error",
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

  return (
    <html lang="en">
      <body>
        <main style={{ background: "#070B14", color: "#F9FAFB", display: "grid", minHeight: "100vh", placeItems: "center", padding: 24 }}>
          <section style={{ border: "1px solid rgba(255,255,255,.12)", borderRadius: 8, maxWidth: 560, padding: 24 }}>
            <p style={{ color: "#43B8BA", fontSize: 12, fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>ETIKA Flow AI</p>
            <h1 style={{ fontSize: 32, margin: "12px 0" }}>Workspace recovery</h1>
            <p style={{ color: "#9CA3AF", lineHeight: 1.6 }}>A critical UI boundary failed. Retry the workspace to recover the session.</p>
            <button
              onClick={reset}
              style={{ background: "#43B8BA", border: 0, borderRadius: 8, color: "#041316", fontWeight: 700, marginTop: 20, padding: "12px 16px" }}
            >
              Retry workspace
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}

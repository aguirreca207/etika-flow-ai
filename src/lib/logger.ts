type LogLevel = "info" | "warn" | "error";

type LogPayload = {
  action: string;
  context?: Record<string, unknown>;
  error?: unknown;
  level?: LogLevel;
};

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV === "production" ? undefined : error.stack,
    };
  }

  return error;
}

export function logEvent({ action, context, error, level = "info" }: LogPayload) {
  const payload = {
    action,
    context,
    error: error ? normalizeError(error) : undefined,
    level,
    service: "etika-flow-ai",
    timestamp: new Date().toISOString(),
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(payload));
    return;
  }

  console.info(JSON.stringify(payload));
}

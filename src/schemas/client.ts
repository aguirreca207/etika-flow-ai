export const clientRequiredFields = [
  "name",
  "email",
  "phone",
  "product",
  "immigrationStatus",
  "owner",
] as const;

export function validateClientInput(input: Record<string, unknown>) {
  const missing = clientRequiredFields.filter((field) => !input[field]);
  return {
    ok: missing.length === 0,
    missing,
  };
}

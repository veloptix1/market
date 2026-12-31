export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object") {
    const { message, details, hint } = e as { message?: string; details?: string; hint?: string };
    return [message, details, hint].filter(Boolean).join(" · ") || "Erreur inconnue";
  }
  return "Erreur inconnue";
}

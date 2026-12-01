export const jsonError = (status: number, error: string) => Response.json({ error }, { status });

export const unauthorized = () => jsonError(401, 'Not signed in.');

/** Parses a JSON object body; anything else becomes an empty object. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

const apiOrigin = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:4317";

/** Load a reader payload on the server so the first page does not wait for a second browser request. */
export async function loadReaderJson(path: string): Promise<unknown> {
  try {
    const response = await fetch(`${apiOrigin}${path}`, { cache: "no-store" });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

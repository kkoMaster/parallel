const TRACKING = new Set(["fbclid", "gclid", "mc_cid", "mc_eid"]);

export function canonicalUrl(raw: string): string {
  const url = new URL(raw);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  const kept = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    const name = key.toLowerCase();
    if (name.startsWith("utm_") || TRACKING.has(name)) continue;
    kept.append(key, value);
  }
  const query = kept.toString();
  url.search = query ? `?${query}` : "";
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.slice(0, -1);
  }
  return url.toString();
}

export function assertHttpUrl(value: string, label: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an http(s) URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${label} must be an http(s) URL`);
  }
  if (url.username || url.password) {
    throw new Error(`${label} must not include a username or password`);
  }
}

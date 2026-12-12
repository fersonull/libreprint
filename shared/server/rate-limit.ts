// shortcut: in-memory, so limits reset on restart and only work with one server process; move to the DB if the shop ever runs several.
const hits = new Map<string, number[]>();

/** Records one attempt under `key` and reports whether it is over `limit` within `windowMs`. */
export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (times.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return recent.length > limit;
}

/** Clears a key, e.g. after a successful sign-in. */
export function resetRateLimit(key: string) {
  hits.delete(key);
}

const PRIVATE_IP = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|::ffff:127\.|f[cd][0-9a-f]{2}:|fe80:)/i;

/**
 * The visitor's IP, for rate limits. Through a tunnel every request arrives from localhost, so only
 * x-forwarded-for tells visitors apart. A visitor can put anything at its start; the proxy appends
 * the real address (zrok then adds its own private one), so take the last public entry.
 * shortcut: someone on the shop Wi-Fi with no proxy can still fake it; needs the socket address to fix.
 */
export function clientIp(headers: Headers): string {
  const chain = headers.get("x-forwarded-for")?.split(",").map((ip) => ip.trim()) ?? [];
  return chain.findLast((ip) => !PRIVATE_IP.test(ip)) ?? chain.at(-1) ?? "local";
}

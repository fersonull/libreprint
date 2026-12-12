// Self-check: bun run shared/server/rate-limit.check.ts
import assert from "node:assert/strict";
import { clientIp } from "./rate-limit";

const ip = (forwarded: string, extra: Record<string, string> = {}) => clientIp(new Headers({ "x-forwarded-for": forwarded, ...extra }));

assert.equal(ip("203.0.113.5, 10.0.0.2"), "203.0.113.5", "through zrok");
assert.equal(ip("198.51.100.9, 203.0.113.5, 172.20.1.4"), "203.0.113.5", "a faked first entry is ignored");
assert.equal(ip("203.0.113.5, 10.0.0.2", { "cf-connecting-ip": "198.51.100.9", "x-real-ip": "198.51.100.9" }), "203.0.113.5", "faked headers are ignored");
assert.equal(ip("192.168.1.20"), "192.168.1.20", "shop Wi-Fi");
assert.equal(clientIp(new Headers()), "local");
console.log("client ip ok");

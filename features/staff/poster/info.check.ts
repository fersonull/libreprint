// Run: bun features/staff/poster/info.check.ts
import assert from "node:assert/strict";
import { fullUrl, lanAddress, sameHost, shortUrl } from "./info";

const ip = (address: string, internal = false) => [{ family: "IPv4", address, internal }];
const adapters = { "Loopback": ip("127.0.0.1", true), "vEthernet (WSL)": ip("172.20.0.1"), Ethernet: ip("10.0.0.5"), "Wi-Fi": ip("192.168.100.49") };

assert.equal(lanAddress(adapters), "192.168.100.49");
assert.equal(lanAddress(adapters, "10.0.0.5:3000"), "10.0.0.5");
assert.equal(lanAddress(adapters, "localhost:3000"), "192.168.100.49");
assert.equal(lanAddress(adapters, "name.shares.zrok.io"), "192.168.100.49");
assert.equal(lanAddress({ "vEthernet (WSL)": ip("172.20.0.1"), "Wi-Fi": ip("8.8.8.8") }), "");
assert.equal(shortUrl(" https://a.example/upload?shop=x "), "a.example/upload?shop=x");
assert.equal(shortUrl("192.168.1.2:3000/upload"), "192.168.1.2:3000/upload");
assert.equal(fullUrl("192.168.1.2:3000/upload", "http"), "http://192.168.1.2:3000/upload");
assert.equal(fullUrl(" HTTPS://a.example/upload", "http"), "HTTPS://a.example/upload");
assert.ok(sameHost("http://192.168.0.79:3000/upload", "192.168.0.79:3000"));
assert.ok(!sameHost("http://192.168.100.49:3000/upload", "http://192.168.0.79:3000/upload"));
assert.ok(!sameHost("http://192.168.0.79:3001/upload", "http://192.168.0.79:3000/upload"));
console.log("poster info ok");

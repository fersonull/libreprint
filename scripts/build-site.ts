// Builds the static customer site into web/out. Run: bun scripts/build-site.ts
import { spawnSync } from "node:child_process";
import { cpSync } from "node:fs";

// The site shares these with the shop app; Next only picks them up from the project being built.
cpSync("public/sw.js", "web/public/sw.js");
for (const icon of ["icon.svg", "apple-icon.png", "favicon.ico"]) cpSync(`app/${icon}`, `web/app/${icon}`);

process.exit(spawnSync(process.execPath, ["x", "next", "build", "web"], { stdio: "inherit" }).status ?? 1);

import { createHash } from "node:crypto";
import { mkdir, writeFile, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const path = await realpath("dist/extension");
const id =
  process.argv[2] ||
  createHash("sha256")
    .update(path)
    .digest("hex")
    .slice(0, 32)
    .replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));
if (!/^[a-p]{32}$/.test(id)) throw Error("Expected Chrome extension ID");
if (process.platform !== "linux") throw Error("This installer targets Linux Chrome.");
const host = "app.leetnudge.coach";
const dir = join(homedir(), ".config/google-chrome/NativeMessagingHosts");
const launcher = join(dir, host);
const codex = execFileSync("which", ["codex"], { encoding: "utf8" }).trim();
const quote = (s) => "'" + s.replaceAll("'", "'\\''") + "'";
await mkdir(dir, { recursive: true });
const script = await realpath("scripts/coach-host.mjs");
await writeFile(
  launcher,
  "#!/usr/bin/env sh\nexec " + [process.execPath, script, codex].map(quote).join(" ") + "\n",
  { mode: 0o700 },
);
await writeFile(
  launcher + ".json",
  JSON.stringify(
    {
      name: host,
      description: "LeetNudge Codex tutor",
      path: launcher,
      type: "stdio",
      allowed_origins: ["chrome-extension://" + id + "/"],
    },
    null,
    2,
  ),
);
console.log("Registered", launcher, "for", id);

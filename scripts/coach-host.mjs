import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { messagesFor } from "../extension/coach.js";

async function coach(message) {
  const messages = messagesFor(message);
  const cwd = await mkdtemp(join(tmpdir(), "leetnudge-"));
  try {
    return await new Promise((resolve, reject) => {
      const cli = spawn(
        process.argv[2] || "codex",
        [
          "exec",
          "--ephemeral",
          "--skip-git-repo-check",
          "--ignore-user-config",
          "--sandbox",
          "read-only",
          "--disable",
          "shell_tool",
          "--disable",
          "unified_exec",
          "--no-subagents",
          "--no-read-memories",
          "--web-search",
          "disabled",
          "-",
        ],
        { cwd, timeout: 90000, stdio: ["pipe", "pipe", "ignore"] },
      );
      let output = "";
      cli.stdout.setEncoding("utf8").on("data", (s) => (output += s));
      cli.once("error", reject);
      cli.once("close", (code) =>
        code === 0 && output.trim()
          ? resolve(output.trim().slice(0, message.task === "trace" ? 40_000 : 5000))
          : reject(Error("Codex unavailable. Check codex login status and your usage limit.")),
      );
      cli.stdin.on("error", reject);
      cli.stdin.end(messages.map((m) => m.content).join("\n\n"));
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

// Chrome sends one length-prefixed message per sendNativeMessage call.
let data = Buffer.alloc(0);
for await (const chunk of process.stdin) {
  data = Buffer.concat([data, chunk]);
  if (data.length < 4) continue;
  const size = data.readUInt32LE();
  if (size > 150000) break;
  if (data.length < size + 4) continue;
  let result;
  try {
    result = { answer: await coach(JSON.parse(data.subarray(4, 4 + size))) };
  } catch (error) {
    result = { error: error.message };
  }
  const body = Buffer.from(JSON.stringify(result));
  const header = Buffer.alloc(4);
  header.writeUInt32LE(body.length);
  process.stdout.write(Buffer.concat([header, body]));
  break;
}

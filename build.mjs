import { cp, mkdir, readFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
await mkdir("dist", { recursive: true });
for (const folder of ["extension", "site"]) {
  for (const file of await readdir(folder)) {
    if (!file.endsWith(".js")) continue;
    const check = spawnSync(process.execPath, ["--check", `${folder}/${file}`], { stdio: "inherit" });
    if (check.status !== 0) process.exit(check.status ?? 1);
  }
  await cp(folder, "dist/" + folder, { recursive: true });
}
await mkdir("dist/site/_trace", { recursive: true });
for (const asset of ["trace.js", "trace-view.js", "trace.css"]) {
  await cp("extension/" + asset, "dist/site/_trace/" + asset);
}
console.log(`Built LeetNudge ${manifest.version} into dist/extension and dist/site.`);

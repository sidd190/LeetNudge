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
for (const asset of ["trace.js", "trace-view.js", "trace.css", "hint-library.js","course.js","catalog.js","notes.js","pond.js"]) {
  await cp("extension/" + asset, "dist/site/_trace/" + asset);
}
console.log(`Built LeetNudge ${manifest.version} into dist/extension and dist/site.`);

import { writeFile } from "node:fs/promises";
import { zipSync } from "fflate";
await cp("extension/hop.svg","dist/site/_trace/hop.svg");
for (const font of ["bricolage-grotesque","manrope"]) {
  const base = "node_modules/@fontsource-variable/" + font;
  for (const path of ["dist/extension", "dist/site/_trace"]) {
    await cp(base + "/files/" + font + "-latin-wght-normal.woff2", path + "/" + font + ".woff2");
    await cp(base + "/LICENSE", path + "/" + font + ".txt");
  }
}
for (const file of ["gsap/dist/gsap.min.js","gsap/dist/ScrollTrigger.min.js","lenis/dist/lenis.min.js"]) {
  await cp("node_modules/" + file, "dist/site/" + file.split("/").at(-1));
}
const files = {};
for (const file of await readdir("extension")) files[file] = await readFile("extension/" + file);
for (const font of ["bricolage-grotesque","manrope"]) {
  for (const suffix of [".woff2",".txt"]) files[font+suffix] = await readFile("dist/extension/" + font + suffix);
}
await writeFile("dist/site/LeetNudge.zip", zipSync(files));

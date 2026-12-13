#!/usr/bin/env node
// Render one edit to MP4.
//
//   npm run render -- projects/my-video.json
//   npm run render -- projects/my-video.json out/custom-name.mp4
//   npm run render -- projects/my-video.json out/test.mp4 --frames=0-150   (extra flags go to `remotion render`)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const [config, ...rest] = process.argv.slice(2);
if (!config) {
  console.error("Usage: npm run render -- projects/<name>.json [out/<name>.mp4] [--remotion-flags]");
  process.exit(1);
}
if (!existsSync(config)) {
  console.error(`Config not found: ${config}`);
  process.exit(1);
}

let cfg;
try {
  cfg = JSON.parse(readFileSync(config, "utf8"));
} catch (e) {
  console.error(`${config} is not valid JSON: ${e.message}`);
  process.exit(1);
}

// Catch the most common mistake (file not copied into public/) before Remotion starts.
const local = (p) => p && !/^(https?:|data:|blob:)/.test(p);
for (const [label, p] of [
  ["video.src", cfg?.video?.src],
  ["music.src", cfg?.music?.src],
  ["captions.srt", cfg?.captions?.srt],
]) {
  if (local(p) && !existsSync(path.join("public", p))) {
    console.error(`${label}: public/${p} does not exist. Put the file in public/ (e.g. public/media/).`);
    process.exit(1);
  }
}

const outArg = rest[0] && !rest[0].startsWith("--") ? rest.shift() : undefined;
const out = outArg ?? path.join("out", `${path.basename(config, ".json")}.mp4`);

const args = [
  "remotion",
  "render",
  "ShortFormEdit",
  out,
  `--props=${config}`,
  "--codec=h264",
  "--crf=18",
  ...rest,
];
console.log(`> npx ${args.join(" ")}`);
const res = spawnSync("npx", args, { stdio: "inherit" });
process.exit(res.status ?? 1);

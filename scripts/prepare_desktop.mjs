import { cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "data"), { recursive: true });

for (const file of ["index.html", "app.js", "styles.css", "manifest.webmanifest", "sw.js", "app-icon.svg", "favicon.svg", "favicon.png"]) {
  await cp(resolve(root, file), resolve(dist, file));
}
await cp(resolve(root, "data/menu.json"), resolve(dist, "data/menu.json"));
console.log("Desktop frontend prepared in dist/.");

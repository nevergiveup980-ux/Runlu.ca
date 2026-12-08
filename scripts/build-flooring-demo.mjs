import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = new URL("../flooring-demo/", import.meta.url);
const output = resolve(process.argv[2] || "/tmp/runlu-flooring-demo");
const load = path => readFile(new URL(path, root), "utf8");
const digest = content => "'sha256-" + createHash("sha256").update(content).digest("base64") + "'";
let html = await load("index.html");
const scripts = await Promise.all(["language.js", "model.js", "demo.js"].map(load));
const style = await load("demo.css");
html = html.replace("script-src 'self'", "script-src " + scripts.map(digest).join(" "));
html = html.replace("style-src 'self'", "style-src " + digest(style));
html = html.replace('<link rel="stylesheet" href="./demo.css">', () => "<style>" + style + "</style>");
["language.js", "model.js", "demo.js"].forEach((path, index) => {
  html = html.replace('<script src="./' + path + '" defer></script>', "");
  html = html.replace("</body>", () => "<script>" + scripts[index] + "</script>\n</body>");
});
await mkdir(output, { recursive: true });
await writeFile(resolve(output, "index.html"), html);

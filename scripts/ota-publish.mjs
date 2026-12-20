// Uploads an `expo export --platform android` directory to the updates server for one channel.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const [dist, channel, runtimeVersion, label] = process.argv.slice(2);
if (!dist || !channel || !runtimeVersion || !label) {
  console.error("usage: ota-publish.mjs <dist> <channel> <runtimeVersion> <label>");
  process.exit(2);
}
const server = process.env.UPDATES_SERVER_URL ?? "http://127.0.0.1:3100";
const token = process.env.UPDATES_ADMIN_TOKEN ?? "local-admin-token";

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const metadata = JSON.parse(readFileSync(join(dist, "metadata.json"), "utf8"));
const norm = (p) => p.split("\\").join("/");
for (const meta of Object.values(metadata.fileMetadata)) {
  meta.bundle = norm(meta.bundle);
  meta.assets = meta.assets.map((a) => ({ ...a, path: norm(a.path) }));
}
const files = {};
for (const f of walk(dist)) {
  const rel = relative(dist, f).split(sep).join("/");
  if (rel !== "metadata.json") files[rel] = readFileSync(f).toString("base64");
}
const res = await fetch(`${server}/api/publish`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({ channel, runtimeVersion, label, metadata, files }),
});
const body = await res.text();
console.log(`publish ${channel} ${label} -> HTTP ${res.status} ${body}`);
if (!res.ok) process.exit(1);

import { createVerify } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/server.ts";
import { FsStore } from "../src/store.ts";

const privateKey = readFileSync(process.env.CODE_SIGNING_KEY_FILE ?? "../.local/keys/private-key.pem", "utf8");
const publicKey = readFileSync(process.env.CODE_SIGNING_PUBLIC_FILE ?? "../.local/keys/public-key.pem", "utf8");
const RUNTIME = "rt-aaaa";

let server: ReturnType<Awaited<ReturnType<typeof createApp>>["listen"]>;
let base: string;
const admin = { authorization: "Bearer t", "content-type": "application/json" };

const bundle = (text: string) => ({
  metadata: { fileMetadata: { android: { bundle: "_expo/static/js/android/entry.hbc", assets: [{ path: "assets/a1", ext: "png" }] } } },
  files: { "_expo/static/js/android/entry.hbc": Buffer.from(text).toString("base64"), "assets/a1": Buffer.from("png-bytes").toString("base64") },
});
const publish = (channel: string, label: string, runtimeVersion = RUNTIME) =>
  fetch(`${base}/api/publish`, { method: "POST", headers: admin, body: JSON.stringify({ channel, runtimeVersion, label, ...bundle(label) }) }).then((r) => r.json() as Promise<{ id: string }>);

async function manifest(channel: string, runtime = RUNTIME, currentId?: string) {
  const res = await fetch(`${base}/api/manifest`, {
    headers: { "expo-channel-name": channel, "expo-runtime-version": runtime, "expo-platform": "android", "expo-expect-signature": "true", ...(currentId ? { "expo-current-update-id": currentId } : {}) },
  });
  const text = await res.text();
  const part = text.match(/name="(manifest|directive)"[\s\S]*?(?:expo-signature: (.*)\r\n)?\r\n(\{[\s\S]*?\})\r\n--/);
  const sig = text.match(/expo-signature: (.*)\r\n/)?.[1];
  return { res, name: part?.[1], body: part?.[3] ?? "", sig, json: part ? JSON.parse(part[3]) : null };
}

before(async () => {
  const app = await createApp(new FsStore(mkdtempSync(join(tmpdir(), "ota-"))), privateKey, "t");
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

describe("expo-updates protocol contract", () => {
  it("returns the protocol headers and a signed manifest with the required fields", async () => {
    const { id } = await publish("production", "1.4.0");
    const m = await manifest("production");
    assert.equal(m.res.headers.get("expo-protocol-version"), "1");
    assert.match(m.res.headers.get("content-type") ?? "", /^multipart\/mixed; boundary=/);
    assert.equal(m.name, "manifest");
    for (const field of ["id", "createdAt", "runtimeVersion", "launchAsset", "assets", "metadata", "extra"]) assert.ok(field in m.json, field);
    assert.equal(m.json.id, id);
    for (const f of ["hash", "key", "contentType", "url"]) assert.ok(m.json.launchAsset[f], `launchAsset.${f}`);
    const sig = m.sig?.match(/sig=:([^:]+):/)?.[1] ?? "";
    assert.ok(createVerify("RSA-SHA256").update(m.body).verify(publicKey, sig, "base64"), "manifest signature verifies");
    const asset = await fetch(m.json.launchAsset.url);
    assert.equal(await asset.text(), "1.4.0");
  });

  it("replies noUpdateAvailable when the device already runs the served update", async () => {
    const first = await manifest("production");
    const again = await manifest("production", RUNTIME, first.json.id);
    assert.equal(again.json.type, "noUpdateAvailable");
  });
});

describe("channels, promote and rollback (headline)", () => {
  it("serves an experiment update only to the experiment channel, then promotes and rolls back", async () => {
    const prod0 = (await manifest("production")).json.id;
    const exp = await publish("experiment", "1.4.1-exp");
    assert.equal((await manifest("experiment")).json.id, exp.id, "experiment device gets the new bundle");
    assert.equal((await manifest("production")).json.id, prod0, "production device keeps the old bundle");

    await fetch(`${base}/admin/promote`, { method: "POST", headers: admin, body: JSON.stringify({ from: "experiment", to: "production", runtimeVersion: RUNTIME }) });
    assert.equal((await manifest("production")).json.id, exp.id, "production follows after promote");

    await fetch(`${base}/admin/rollback`, { method: "POST", headers: admin, body: JSON.stringify({ channel: "production", runtimeVersion: RUNTIME }) });
    assert.equal((await manifest("production")).json.id, prod0, "production is back on the old bundle after rollback");
  });

  it("never serves an update to a different runtime version", async () => {
    await publish("experiment", "1.4.2-exp", "rt-other");
    const m = await manifest("experiment", "rt-bbbb");
    assert.equal(m.json.type, "noUpdateAvailable");
    const matching = await manifest("experiment", RUNTIME);
    assert.equal(matching.json.runtimeVersion, RUNTIME);
  });

  it("rejects admin calls without the token", async () => {
    const res = await fetch(`${base}/admin/rollback`, { method: "POST", body: "{}" });
    assert.equal(res.status, 401);
  });
});

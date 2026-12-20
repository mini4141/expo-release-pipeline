import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { log } from "./log.ts";
import { type Store } from "./store.ts";
import {
  assetRef, emptyState, manifestFor, multipart, pointerFor, rollback, setCurrent, sign,
  type State, type UpdateRecord,
} from "./protocol.ts";

const STATE_KEY = "state.json";

export async function createApp(store: Store, privateKeyPem: string, adminToken: string) {
  const loadState = async (): Promise<State> => {
    const raw = await store.get(STATE_KEY);
    return raw ? (JSON.parse(raw.toString()) as State) : emptyState();
  };
  const saveState = (s: State) => store.put(STATE_KEY, Buffer.from(JSON.stringify(s, null, 2)));

  const readBody = async (req: IncomingMessage): Promise<Buffer> => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    return Buffer.concat(chunks);
  };
  const json = (res: ServerResponse, code: number, obj: unknown) => {
    res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(obj));
  };
  const baseUrl = (req: IncomingMessage) => {
    const proto = (req.headers["x-forwarded-proto"] as string) ?? "http";
    return `${proto}://${req.headers.host}`;
  };

  async function manifest(req: IncomingMessage, res: ServerResponse, url: URL) {
    const platform = (req.headers["expo-platform"] as string) ?? url.searchParams.get("platform") ?? "android";
    const runtime = (req.headers["expo-runtime-version"] as string) ?? url.searchParams.get("runtime-version") ?? "";
    const channel = (req.headers["expo-channel-name"] as string) ?? url.searchParams.get("channel") ?? "production";
    const currentId = req.headers["expo-current-update-id"] as string | undefined;
    const wantsSignature = Boolean(req.headers["expo-expect-signature"]);
    const state = await loadState();
    const ptr = pointerFor(state, channel, runtime);
    const update = ptr?.current ? state.updates[ptr.current] : undefined;

    let part;
    if (!update) {
      const body = JSON.stringify({ type: "noUpdateAvailable" });
      part = { name: "directive", body, signature: wantsSignature ? sign(body, privateKeyPem) : undefined };
    } else if (update.id === currentId) {
      const body = JSON.stringify({ type: "noUpdateAvailable" });
      part = { name: "directive", body, signature: wantsSignature ? sign(body, privateKeyPem) : undefined };
    } else {
      const m = manifestFor(update, platform, baseUrl(req), channel);
      if (!m) return json(res, 404, { error: `no ${platform} bundle` });
      const body = JSON.stringify(m);
      part = { name: "manifest", body, signature: wantsSignature ? sign(body, privateKeyPem) : undefined };
    }
    const { boundary, body } = multipart([part, { name: "extensions", body: JSON.stringify({ assetRequestHeaders: {} }) }]);
    res.writeHead(200, {
      "expo-protocol-version": "1",
      "expo-sfv-version": "0",
      "cache-control": "private, max-age=0",
      "content-type": `multipart/mixed; boundary=${boundary}`,
    }).end(body);
    log("info", "manifest", { channel, runtime, platform, served: update?.id ?? null, directive: part.name });
  }

  async function asset(res: ServerResponse, url: URL) {
    const id = url.searchParams.get("update") ?? "";
    const platform = url.searchParams.get("platform") ?? "";
    const path = url.searchParams.get("path") ?? "";
    const state = await loadState();
    const p = state.updates[id]?.platforms[platform];
    const ref = p && [p.launchAsset, ...p.assets].find((a) => a.path === path);
    const data = ref ? await store.get(`updates/${id}/${path}`) : null;
    if (!ref || !data) return json(res, 404, { error: "asset not found" });
    res.writeHead(200, { "content-type": ref.contentType, "cache-control": "public, max-age=31536000" }).end(data);
  }

  async function publish(req: IncomingMessage, res: ServerResponse) {
    const body = JSON.parse((await readBody(req)).toString()) as {
      channel: string; runtimeVersion: string; label: string;
      metadata: { fileMetadata: Record<string, { bundle: string; assets: { path: string; ext: string }[] }> };
      files: Record<string, string>;
    };
    if (!body.channel || !body.runtimeVersion) return json(res, 400, { error: "channel and runtimeVersion required" });
    const id = randomUUID();
    const platforms: UpdateRecord["platforms"] = {};
    for (const [platform, meta] of Object.entries(body.metadata.fileMetadata)) {
      const fileBuf = (p: string) => Buffer.from(body.files[p] ?? "", "base64");
      const launch = assetRef(meta.bundle, null, fileBuf(meta.bundle));
      const assets = meta.assets.map((a) => assetRef(a.path, a.ext, fileBuf(a.path)));
      platforms[platform] = { launchAsset: launch, assets };
    }
    for (const [path, b64] of Object.entries(body.files)) await store.put(`updates/${id}/${path}`, Buffer.from(b64, "base64"));
    const state = await loadState();
    state.updates[id] = { id, createdAt: new Date().toISOString(), runtimeVersion: body.runtimeVersion, label: body.label, platforms };
    setCurrent(state, body.channel, body.runtimeVersion, id);
    await saveState(state);
    log("info", "publish", { id, channel: body.channel, runtimeVersion: body.runtimeVersion, label: body.label });
    json(res, 200, { id, channel: body.channel, runtimeVersion: body.runtimeVersion });
  }

  async function admin(req: IncomingMessage, res: ServerResponse, path: string) {
    const body = JSON.parse((await readBody(req)).toString() || "{}") as Record<string, string>;
    const state = await loadState();
    if (path === "/admin/promote") {
      const from = pointerFor(state, body.from, body.runtimeVersion);
      if (!from?.current) return json(res, 404, { error: "nothing to promote" });
      setCurrent(state, body.to, body.runtimeVersion, from.current);
      await saveState(state);
      log("info", "promote", { from: body.from, to: body.to, id: from.current });
      return json(res, 200, { channel: body.to, current: from.current });
    }
    if (path === "/admin/rollback") {
      const id = rollback(state, body.channel, body.runtimeVersion);
      await saveState(state);
      log("info", "rollback", { channel: body.channel, now: id });
      return json(res, 200, { channel: body.channel, current: id });
    }
    return json(res, 404, { error: "unknown admin route" });
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-headers", "*");
    if (req.method === "OPTIONS") return void res.writeHead(204).end();
    try {
      if (url.pathname === "/healthz") return json(res, 200, { status: "ok" });
      if (url.pathname === "/api/manifest") return await manifest(req, res, url);
      if (url.pathname === "/api/assets") return await asset(res, url);
      if (url.pathname === "/api/state") {
        const s = await loadState();
        return json(res, 200, { channels: s.channels, updates: Object.keys(s.updates).length });
      }
      if (url.pathname === "/api/publish" || url.pathname.startsWith("/admin/")) {
        if (req.method !== "POST") return json(res, 405, { error: "POST only" });
        if (req.headers.authorization !== `Bearer ${adminToken}`) return json(res, 401, { error: "unauthorized" });
        return url.pathname === "/api/publish" ? await publish(req, res) : await admin(req, res, url.pathname);
      }
      json(res, 404, { error: "not found" });
    } catch (err) {
      log("error", "request failed", { path: url.pathname, error: String(err) });
      json(res, 500, { error: "internal error" });
    }
  });
}

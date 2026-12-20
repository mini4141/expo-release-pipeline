import { createHash, createSign, randomUUID } from "node:crypto";

export interface AssetRef {
  key: string;
  hash: string;
  contentType: string;
  fileExtension: string;
  path: string;
}

export interface UpdateRecord {
  id: string;
  createdAt: string;
  runtimeVersion: string;
  label: string;
  platforms: Record<string, { launchAsset: AssetRef; assets: AssetRef[] }>;
}

export interface Pointer {
  current: string | null;
  history: string[];
}

export interface State {
  updates: Record<string, UpdateRecord>;
  channels: Record<string, Record<string, Pointer>>; // channel -> runtimeVersion -> pointer
}

export const emptyState = (): State => ({ updates: {}, channels: {} });

const MIME: Record<string, string> = {
  hbc: "application/javascript",
  js: "application/javascript",
  png: "image/png",
  jpg: "image/jpeg",
  ttf: "font/ttf",
  json: "application/json",
};

export function assetRef(path: string, ext: string | null, data: Buffer): AssetRef {
  const fileExtension = ext ? `.${ext}` : "";
  return {
    path,
    key: createHash("md5").update(data).digest("hex"),
    hash: createHash("sha256").update(data).digest("base64url"),
    contentType: MIME[ext ?? "hbc"] ?? "application/octet-stream",
    fileExtension,
  };
}

export function pointerFor(state: State, channel: string, runtimeVersion: string): Pointer | undefined {
  return state.channels[channel]?.[runtimeVersion];
}

export function setCurrent(state: State, channel: string, runtimeVersion: string, id: string): void {
  const ch = (state.channels[channel] ??= {});
  const p = (ch[runtimeVersion] ??= { current: null, history: [] });
  if (p.current && p.current !== id) p.history.push(p.current);
  p.current = id;
}

export function rollback(state: State, channel: string, runtimeVersion: string): string | null {
  const p = pointerFor(state, channel, runtimeVersion);
  if (!p) throw new Error(`no pointer for ${channel}/${runtimeVersion}`);
  p.current = p.history.pop() ?? null;
  return p.current;
}

export function sign(body: string, privateKeyPem: string): string {
  const sig = createSign("RSA-SHA256").update(body).sign(privateKeyPem, "base64");
  return `sig=:${sig}:, keyid="main", alg="rsa-v1_5-sha256"`;
}

export function manifestFor(update: UpdateRecord, platform: string, baseUrl: string, channel: string) {
  const p = update.platforms[platform];
  if (!p) return null;
  const toAsset = (a: AssetRef) => ({
    hash: a.hash,
    key: a.key,
    fileExtension: a.fileExtension,
    contentType: a.contentType,
    url: `${baseUrl}/api/assets?update=${update.id}&platform=${platform}&path=${encodeURIComponent(a.path)}`,
  });
  return {
    id: update.id,
    createdAt: update.createdAt,
    runtimeVersion: update.runtimeVersion,
    launchAsset: toAsset(p.launchAsset),
    assets: p.assets.map(toAsset),
    metadata: { channel },
    extra: { expoClient: { extra: { releaseLabel: update.label } } },
  };
}

export interface Part {
  name: string;
  body: string;
  signature?: string;
}

export function multipart(parts: Part[]): { boundary: string; body: string } {
  const boundary = `----expo-${randomUUID()}`;
  let body = "";
  for (const part of parts) {
    body += `--${boundary}\r\ncontent-disposition: form-data; name="${part.name}"\r\ncontent-type: application/json; charset=utf-8\r\n`;
    if (part.signature) body += `expo-signature: ${part.signature}\r\n`;
    body += `\r\n${part.body}\r\n`;
  }
  body += `--${boundary}--\r\n`;
  return { boundary, body };
}

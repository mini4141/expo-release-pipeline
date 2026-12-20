export interface UpdateInfo {
  channel: string;
  updateId: string | null;
  label: string;
  source: "embedded" | "ota";
}

const EMBEDDED_LABEL = "1.4.0 (embedded)";

/** Reads the manifest part of an expo-updates multipart response. */
export function parseManifest(multipart: string): { id: string; label: string } | null {
  const match = multipart.match(/name="manifest"[\s\S]*?\r\n\r\n(\{[\s\S]*?\})\r\n--/);
  if (!match) return null;
  const manifest = JSON.parse(match[1]);
  return { id: manifest.id, label: manifest.extra?.expoClient?.extra?.releaseLabel ?? manifest.id };
}

/** Web build stand-in for expo-updates: asks the updates server what this channel would receive. */
export async function checkChannel(opts: {
  serverUrl: string;
  channel: string;
  runtimeVersion: string;
  fetchImpl?: typeof fetch;
}): Promise<UpdateInfo> {
  const f = opts.fetchImpl ?? fetch;
  const url = `${opts.serverUrl}/api/manifest?channel=${opts.channel}&runtime-version=${opts.runtimeVersion}&platform=android`;
  const res = await f(url);
  const parsed = res.ok ? parseManifest(await res.text()) : null;
  return parsed
    ? { channel: opts.channel, updateId: parsed.id, label: parsed.label, source: "ota" }
    : { channel: opts.channel, updateId: null, label: EMBEDDED_LABEL, source: "embedded" };
}

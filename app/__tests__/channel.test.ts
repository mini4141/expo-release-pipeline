import { checkChannel, parseManifest } from "../src/lib/channel";

const manifestBody = (id: string, label: string) =>
  `--b\r\ncontent-disposition: form-data; name="manifest"\r\ncontent-type: application/json\r\n\r\n${JSON.stringify({ id, extra: { expoClient: { extra: { releaseLabel: label } } } })}\r\n--b--\r\n`;

describe("channel check", () => {
  it("reads the label of the update served for the channel", async () => {
    const f = jest.fn().mockResolvedValue({ ok: true, text: async () => manifestBody("abc12345-0000", "1.4.1-exp") });
    const info = await checkChannel({ serverUrl: "http://x", channel: "experiment", runtimeVersion: "r1", fetchImpl: f as never });
    expect(info).toMatchObject({ channel: "experiment", label: "1.4.1-exp", source: "ota" });
    expect(f.mock.calls[0][0]).toContain("channel=experiment");
  });

  it("falls back to the embedded bundle when the server only sends a directive", async () => {
    const f = jest.fn().mockResolvedValue({ ok: true, text: async () => `--b\r\ncontent-disposition: form-data; name="directive"\r\n\r\n{"type":"noUpdateAvailable"}\r\n--b--` });
    const info = await checkChannel({ serverUrl: "http://x", channel: "production", runtimeVersion: "r1", fetchImpl: f as never });
    expect(info.source).toBe("embedded");
    expect(parseManifest("nothing")).toBeNull();
  });
});

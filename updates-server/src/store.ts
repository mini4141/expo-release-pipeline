import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { BlobServiceClient } from "@azure/storage-blob";

export interface Store {
  get(key: string): Promise<Buffer | null>;
  put(key: string, data: Buffer): Promise<void>;
}

export class FsStore implements Store {
  private readonly root: string;
  constructor(root: string) {
    this.root = root;
  }
  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(join(this.root, key));
    } catch {
      return null;
    }
  }
  async put(key: string, data: Buffer): Promise<void> {
    const file = join(this.root, key);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, data);
  }
}

export class BlobStore implements Store {
  private readonly container: ReturnType<BlobServiceClient["getContainerClient"]>;
  private constructor(container: ReturnType<BlobServiceClient["getContainerClient"]>) {
    this.container = container;
  }
  static async open(connectionString: string, container: string): Promise<BlobStore> {
    const client = BlobServiceClient.fromConnectionString(connectionString).getContainerClient(container);
    await client.createIfNotExists();
    return new BlobStore(client);
  }
  async get(key: string): Promise<Buffer | null> {
    const blob = this.container.getBlockBlobClient(key);
    if (!(await blob.exists())) return null;
    return await blob.downloadToBuffer();
  }
  async put(key: string, data: Buffer): Promise<void> {
    await this.container.getBlockBlobClient(key).uploadData(data);
  }
}

export async function openStore(): Promise<Store> {
  if (process.env.UPDATES_STORAGE === "blob") {
    return BlobStore.open(process.env.AZURE_STORAGE_CONNECTION_STRING ?? "", process.env.BUNDLE_CONTAINER ?? "bundles");
  }
  return new FsStore(process.env.UPDATES_DATA_DIR ?? "ota-data");
}

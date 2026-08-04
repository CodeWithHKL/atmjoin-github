import { randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// Files live outside the web root and are only reachable through the authorised download
// route. The key is random and generated here, so a user-supplied name never reaches the disk path.
const KEY_PATTERN = /^[a-f0-9]{32}$/;

function baseDirectory(): string {
  return path.resolve(process.env.STORAGE_DIR ?? "./storage", "documents");
}

function pathFor(key: string): string {
  if (!KEY_PATTERN.test(key)) throw new Error("Invalid storage key");
  return path.join(baseDirectory(), key);
}

export function newStorageKey(): string {
  return randomBytes(16).toString("hex");
}

/** Writes to a temporary name first so a crash never leaves a half-written file under its real key. */
export async function saveFile(key: string, bytes: Uint8Array): Promise<void> {
  const target = pathFor(key);
  await mkdir(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp`;
  await writeFile(temporary, bytes, { mode: 0o600 });
  await rename(temporary, target);
}

export async function removeFile(key: string): Promise<void> {
  await rm(pathFor(key), { force: true });
}

export async function fileExists(key: string): Promise<boolean> {
  try {
    return (await stat(pathFor(key))).isFile();
  } catch {
    return false;
  }
}

export function openFile(key: string) {
  return createReadStream(pathFor(key));
}

import type { Attempt } from "./sw-exam";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("qenglishit-toeic-sw", 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("attempts")) db.createObjectStore("attempts", { keyPath: "id" });
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
      db.createObjectStore("nativeAttempts");
      db.createObjectStore("nativeAudio");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function read<T>(store: string, key?: IDBValidKey): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const objectStore = db.transaction(store, "readonly").objectStore(store);
      const request = key === undefined ? objectStore.getAll() : objectStore.get(key);
      request.onsuccess = () => resolve(request.result as T);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
export async function listAttempts(slug: string, revision: string) {
  const items = await read<Attempt[]>("attempts");
  return items.filter(a => a.slug === slug && a.revision === revision && !a.manifestSha256).sort((a, b) => b.createdAt - a.createdAt);
}
export function loadAudio(id: string, slug: string) {
  return read<Blob | undefined>("audio", [id, slug]);
}
export type NativeBackup = { state: Attempt; base: Attempt };
export function loadNativeBackup(userId: string, id: string) {
  return read<NativeBackup | undefined>("nativeAttempts", [userId, id]);
}
export function loadNativeAudio(userId: string, id: string, slug: string) {
  return read<Blob | undefined>("nativeAudio", [userId, id, slug]);
}
export async function saveNativeBackup(userId: string, state: Attempt, base: Attempt, recordings: { slug: string; blob: Blob }[] = []) {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["nativeAttempts", "nativeAudio"], "readwrite");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("Storage aborted"));
      tx.onerror = () => reject(tx.error);
      tx.objectStore("nativeAttempts").put({ state, base }, [userId, state.id]);
      for (const recording of recordings) tx.objectStore("nativeAudio").put(recording.blob, [userId, state.id, recording.slug]);
    });
  } finally { db.close(); }
}
export async function saveAttempt(attempt: Attempt, recording?: { slug: string; blob: Blob }) {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["attempts", "audio"], "readwrite");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("Storage aborted"));
      tx.onerror = () => reject(tx.error);
      tx.objectStore("attempts").put(attempt);
      if (recording) tx.objectStore("audio").put(recording.blob, [attempt.id, recording.slug]);
    });
  } finally { db.close(); }
}

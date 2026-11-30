import { PresetPhotoEntry } from './presetPhotos';
import { POLAROID_CAPTIONS, UploadedPhoto } from './wishes';

const DB_NAME = 'giang_sinh_12a8_db';
const STORE_NAME = 'local_photos';
const DB_VERSION = 1;

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveLocalPhotosToDb(
  entries: PresetPhotoEntry[]
): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or restricted private browsing errors
  }
}

export async function loadLocalPhotosFromDb(): Promise<PresetPhotoEntry[]> {
  try {
    const db = await openPhotoDb();
    const items = await new Promise<PresetPhotoEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as PresetPhotoEntry[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}

export async function clearLocalPhotosDb(): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

export async function compressFileToPresetEntry(
  file: File,
  captionIndex: number
): Promise<PresetPhotoEntry | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    let img: HTMLImageElement;
    try {
      img = await loadImageElement(objectUrl);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    // Max width 900px, JPEG quality 0.72 so baked JSON/TS stays compact & crisp
    const maxWidth = 900;
    const maxHeight = 900;
    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name: file.name,
      caption: POLAROID_CAPTIONS[captionIndex % POLAROID_CAPTIONS.length],
      dataUrl,
    };
  } catch {
    return null;
  }
}

export async function presetEntryToUploadedPhoto(
  entry: PresetPhotoEntry,
  sourceType: 'preset' | 'local'
): Promise<UploadedPhoto | null> {
  try {
    const img = await loadImageElement(entry.dataUrl);
    return {
      id: entry.id,
      name: entry.name,
      caption: entry.caption,
      thumbUrl: entry.dataUrl,
      dataUrl: entry.dataUrl,
      renderSource: img,
      sourceType,
    };
  } catch {
    return null;
  }
}

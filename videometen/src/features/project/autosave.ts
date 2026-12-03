/**
 * Automatisch bewaren van de laatste sessie in de eigen browser, zodat je
 * meting niet weg is als je per ongeluk de pagina verlaat of herlaadt.
 *
 * - De meting (alles behalve de video) staat als project-JSON in
 *   localStorage, in hetzelfde formaat als "Project opslaan".
 * - De video zelf staat in IndexedDB (localStorage is daar te klein voor).
 *   Lukt dat niet, bijvoorbeeld omdat het apparaat vol zit, dan vraagt de
 *   app bij herstellen om dezelfde video opnieuw te kiezen.
 *
 * Alles blijft op het apparaat; er gaat niets naar een server.
 */
import { deserializeProject, type ProjectJSON } from "@/features/project/projectSchema";

const SESSIE_KEY = "nh-videometen-sessie";
const DB_NAAM = "nh-videometen";
const STORE = "video";
const VIDEO_KEY = "laatste";

export interface BewaardeSessie {
  project: ProjectJSON;
  /** Sleutel van de video waar dit project bij hoort (naam + grootte + datum). */
  videoSleutel: string;
}

export function videoSleutelVan(file: File): string {
  return `${file.name}|${file.size}|${file.lastModified}`;
}

export function bewaarSessie(project: ProjectJSON, videoSleutel: string): void {
  try {
    localStorage.setItem(SESSIE_KEY, JSON.stringify({ project, videoSleutel }));
  } catch {
    /* privévenster of opslag vol: dan maar niet */
  }
}

export function leesSessie(): BewaardeSessie | null {
  try {
    const raw = localStorage.getItem(SESSIE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { project: unknown; videoSleutel?: unknown };
    const project = deserializeProject(data.project);
    return {
      project,
      videoSleutel: typeof data.videoSleutel === "string" ? data.videoSleutel : "",
    };
  } catch {
    return null;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("geen IndexedDB"));
      return;
    }
    const req = indexedDB.open(DB_NAAM, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, werk: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = werk(t.objectStore(STORE));
        t.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        t.onerror = () => {
          db.close();
          reject(t.error);
        };
        t.onabort = () => {
          db.close();
          reject(t.error);
        };
      }),
  );
}

interface BewaardeVideo {
  sleutel: string;
  naam: string;
  type: string;
  lastModified: number;
  data: Blob;
}

/** Bewaar de video. Geeft `true` als het lukte. */
export async function bewaarVideo(file: File): Promise<boolean> {
  try {
    const waarde: BewaardeVideo = {
      sleutel: videoSleutelVan(file),
      naam: file.name,
      type: file.type,
      lastModified: file.lastModified,
      data: file,
    };
    await tx("readwrite", (s) => s.put(waarde, VIDEO_KEY));
    return true;
  } catch {
    // Opslag vol of niet beschikbaar: oude video weghalen, zodat die niet
    // bij een nieuwe meting wordt aangeboden.
    await wisVideo();
    return false;
  }
}

/** De bewaarde video, als die bij `sleutel` hoort. */
export async function leesVideo(sleutel: string): Promise<File | null> {
  try {
    const v = (await tx("readonly", (s) => s.get(VIDEO_KEY))) as BewaardeVideo | undefined;
    if (!v || v.sleutel !== sleutel) return null;
    return new File([v.data], v.naam, { type: v.type, lastModified: v.lastModified });
  } catch {
    return null;
  }
}

export async function wisVideo(): Promise<void> {
  try {
    await tx("readwrite", (s) => s.delete(VIDEO_KEY));
  } catch {
    /* niets te wissen */
  }
}

/** Alles weg: meting en video. */
export async function wisSessie(): Promise<void> {
  try {
    localStorage.removeItem(SESSIE_KEY);
  } catch {
    /* geen toegang tot opslag */
  }
  await wisVideo();
}

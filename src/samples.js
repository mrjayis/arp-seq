// Kept in this browser only (IndexedDB): your own drum samples, breaks, scores, the picture,
// and the scenes and worlds (at the end). Nothing is uploaded: it never leaves this machine.

const DB_NAME = 'arp-seq-samples';
const STORE = 'samples';

function openDb(name = DB_NAME) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn, name = DB_NAME) {
  const db = await openDb(name);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(result?.result ?? result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

/** Store one row's sample: {name, data: ArrayBuffer}. */
export function saveSample(slot, sample) {
  return run('readwrite', (store) => store.put(sample, slot));
}

export function deleteSample(slot) {
  return run('readwrite', (store) => store.delete(slot));
}

export function clearSamples() {
  return run('readwrite', (store) => store.clear());
}

/** All stored samples as {slot: {name, data}}; empty if storage is unavailable. */
export async function loadSamples(dbName = DB_NAME) {
  try {
    const db = await openDb(dbName);
    return await new Promise((resolve, reject) => {
      const out = {};
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) { out[cursor.key] = cursor.value; cursor.continue(); }
      };
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return {};
  }
}

// ---- The breakbeat slicer's break, in its own database: {name, data, bars}.
const BREAK_DB = 'arp-seq-breaks';

// ('break' is Break 1's; 'break2' the second break's.)
export function saveBreak(entry, key = 'break') {
  return run('readwrite', (store) => store.put(entry, key), BREAK_DB);
}

export function clearBreak() {
  return run('readwrite', (store) => store.delete('break'), BREAK_DB);
}

export async function loadBreak(key = 'break') {
  try {
    const db = await openDb(BREAK_DB);
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      tx.oncomplete = () => { db.close(); resolve(req.result || null); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return null;
  }
}

// ---- Score player: MIDI files you've loaded, {id: {name, data}}, in their own database.
const SCORE_DB = 'arp-seq-scores';

export function saveScore(id, entry) {
  return run('readwrite', (store) => store.put(entry, id), SCORE_DB);
}

export function deleteScore(id) {
  return run('readwrite', (store) => store.delete(id), SCORE_DB);
}

export function clearScores() {
  return run('readwrite', (store) => store.clear(), SCORE_DB);
}

export async function loadScores() {
  try {
    const db = await openDb(SCORE_DB);
    return await new Promise((resolve, reject) => {
      const out = {};
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) { out[cursor.key] = cursor.value; cursor.continue(); }
      };
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return {};
  }
}

// ---- The breakbeat tracker's sample track: one-shots S1–S8 ({name, data}), in their own database.
const TRACK_DB = 'arp-seq-track-samples';
export const saveTrackSample = (slot, sample) => run('readwrite', (store) => store.put(sample, slot), TRACK_DB);
export const deleteTrackSample = (slot) => run('readwrite', (store) => store.delete(slot), TRACK_DB);
export const loadTrackSamples = () => loadSamples(TRACK_DB);

// ---- The folder your breaks are in (Chrome / Edge: a folder handle, kept so the list comes back).
const FOLDER_DB = 'arp-seq-break-folder';
export const saveBreakFolder = (handle) => run('readwrite', (store) => store.put(handle, 'dir'), FOLDER_DB);
export const clearBreakFolder = () => run('readwrite', (store) => store.delete('dir'), FOLDER_DB);
export async function loadBreakFolder() {
  try {
    const db = await openDb(FOLDER_DB);
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get('dir');
      tx.oncomplete = () => { db.close(); resolve(req.result || null); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return null;
  }
}

// ---- The Image synth's picture (a PNG data URL), in its own database.
const IMAGE_DB = 'arp-seq-image';
export const saveImage = (url) => run('readwrite', (store) => store.put(url, 'image'), IMAGE_DB);
export async function loadImage() {
  try {
    const db = await openDb(IMAGE_DB);
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get('image');
      tx.oncomplete = () => { db.close(); resolve(req.result || null); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return null;
  }
}

// ---- Scenes, the worlds and the scene undo, in their own database: far more room than
// localStorage (whose ~5 MB a few scenes with worlds fill), and no writing on the main thread.
// Each is kept under a key, and moved over from localStorage (`legacy`) the first time it's read.
// Where IndexedDB isn't available (some private windows), localStorage as before.
const DATA_DB = 'arp-seq-data';
const readLegacy = (legacy) => {
  try { const v = legacy && localStorage.getItem(legacy); return v == null ? undefined : JSON.parse(v); } catch { return undefined; }
};
let dataDbOk = null; // whether IndexedDB opens here (null: not tried yet)
async function dataDb() {
  if (dataDbOk === false) throw new Error('no IndexedDB');
  try { const db = await openDb(DATA_DB); dataDbOk = true; return db; } catch (err) { dataDbOk = false; throw err; }
}

/** The value kept under `key` (undefined if none). */
export async function loadData(key, legacy) {
  let value;
  try {
    const db = await dataDb();
    value = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return readLegacy(legacy);
  }
  if (value === undefined && legacy) {
    // The first time here: moved over from localStorage (and taken out of it once it's safe).
    value = readLegacy(legacy);
    if (value !== undefined && !writes[key]) { // (not if something newer is already being kept)
      try { await saveData(key, value); localStorage.removeItem(legacy); } catch { /* still in localStorage: try again next time */ }
    }
  }
  return value;
}

const writes = {}; // key -> the last write's promise (so a key's writes land in order)
/** Keep `value` under `key` (copied when it's written). Rejects if it couldn't be kept. */
export function saveData(key, value, legacy) {
  const write = async () => {
    try {
      const db = await dataDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      });
    } catch (err) {
      if (dataDbOk !== false || !legacy) throw err; // (full, or blocked: say so)
      localStorage.setItem(legacy, JSON.stringify(value)); // no IndexedDB here
    }
  };
  const p = (writes[key] || Promise.resolve()).catch(() => {}).then(write);
  writes[key] = p;
  return p;
}

/** The keys kept in the scenes' database that start with `prefix` (empty if it can't be read). */
export async function listData(prefix = '') {
  try {
    const db = await dataDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAllKeys();
      tx.oncomplete = () => { db.close(); resolve(req.result.filter((k) => typeof k === 'string' && k.startsWith(prefix))); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    return [];
  }
}
/** Forget what's kept under `key`. */
export function deleteData(key) {
  const p = (writes[key] || Promise.resolve()).catch(() => {}).then(async () => {
    const db = await dataDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  });
  writes[key] = p;
  return p;
}

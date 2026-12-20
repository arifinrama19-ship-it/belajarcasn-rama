// Penyimpanan lokal: riwayat latihan (localStorage) dan bank soal impor (IndexedDB).
const HKEY = 'skd.history.v1';
const SKEY = 'skd.session.v1';

function safeGet(key, def) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
}

export const history = {
  all() { return safeGet(HKEY, []); },
  add(rec) { const h = this.all(); h.unshift(rec); return safeSet(HKEY, h.slice(0, 300)); },
  get(id) { return this.all().find(r => r.id === id); },
  remove(id) { safeSet(HKEY, this.all().filter(r => r.id !== id)); },
  clear() { safeSet(HKEY, []); },
  replace(list) { return safeSet(HKEY, list); }
};

// Sesi latihan yang sedang berjalan (agar tidak hilang saat halaman dimuat ulang).
export const session = {
  get() { return safeGet(SKEY, null); },
  set(s) { safeSet(SKEY, s); },
  clear() { try { localStorage.removeItem(SKEY); } catch (e) {} }
};

// IndexedDB untuk bank soal hasil impor (bisa beberapa MB karena gambar).
const DB = 'skd-bank', STORE = 'kv';
function openDb() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('IndexedDB tidak tersedia'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function idbGet(key) {
  try {
    const db = await openDb();
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      t.onsuccess = () => res(t.result || null); t.onerror = () => rej(t.error);
    });
  } catch (e) { return null; }
}
export async function idbSet(key, val) {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error);
  });
}
export async function idbDel(key) {
  try {
    const db = await openDb();
    return await new Promise(res => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key); tx.oncomplete = () => res(true); tx.onerror = () => res(false);
    });
  } catch (e) { return false; }
}

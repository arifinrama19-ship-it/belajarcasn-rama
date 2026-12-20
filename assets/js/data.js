// Memuat kisi-kisi dan bank soal, lalu menyusun paket latihan per kisi.
import { idbGet } from './store.js';

export const PAKET_SIZE = 10;
export const state = { kisi: null, bank: null, items: [], byId: new Map(), bySub: {}, byKisi: {}, paket: {}, source: '' };

export function validateBank(b) {
  const err = [];
  if (!b || !Array.isArray(b.items)) return ['Format tidak dikenal: tidak ada daftar "items".'];
  const seen = new Set();
  b.items.forEach((q, i) => {
    const w = `Soal ke-${i + 1} (${q && q.id})`;
    if (!q || !q.id) return err.push(`Soal ke-${i + 1}: tidak punya id.`);
    if (seen.has(q.id)) err.push(`${w}: id ganda.`); seen.add(q.id);
    if (!['tkp', 'tiu', 'twk'].includes(q.sub)) err.push(`${w}: sub harus tkp, tiu, atau twk.`);
    if (!q.kisi) err.push(`${w}: kisi kosong.`);
    if (!q.stem && !q.img && !q.imgData) err.push(`${w}: tidak ada teks soal atau gambar.`);
    if (q.o && (!Array.isArray(q.o) || q.o.length !== 5)) err.push(`${w}: opsi harus 5.`);
    if (q.sub === 'tkp') {
      if (!Array.isArray(q.sc) || q.sc.length !== 5 || q.sc.some(s => s < 1 || s > 5)) err.push(`${w}: skor TKP harus 5 angka 1–5.`);
    } else if (!Number.isInteger(q.key) || q.key < 0 || q.key > 4) err.push(`${w}: kunci harus 0–4 (A–E).`);
    if (!q.exp) err.push(`${w}: pembahasan kosong.`);
  });
  if (b.tryouts && !Array.isArray(b.tryouts)) err.push('"tryouts" harus berupa daftar.');
  (b.tryouts || []).forEach((t, i) => { if (!t.id || !Array.isArray(t.ids)) err.push(`Tryout ke-${i + 1}: perlu id dan ids.`); });
  return err;
}

async function fetchJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.json();
}

export async function loadAll() {
  state.kisi = await fetchJson('data/kisi.json');
  let bank = null;
  let site = null;
  try { site = await fetchJson('data/bank.json'); } catch (e) { site = null; }
  const imported = await idbGet('bank');
  // Bank di situs dipakai, kecuali bank impor di perangkat ini versinya lebih baru.
  if (imported && (!site || String(imported.version || '') > String(site.version || ''))) {
    bank = imported; state.source = 'impor';
  } else if (site) { bank = site; state.source = 'situs'; }
  if (bank) setBank(bank);
  return !!bank;
}

export function setBank(bank) {
  state.bank = bank; state.items = bank.items;
  state.byId = new Map(bank.items.map(q => [q.id, q]));
  state.bySub = {}; state.byKisi = {};
  for (const q of bank.items) {
    (state.bySub[q.sub] ||= []).push(q);
    (state.byKisi[q.kisi] ||= []).push(q);
  }
  buildPaket();
}

function buildPaket() {
  state.paket = {};
  const allKisi = SUBS.flatMap(sub => (state.kisi[sub]?.kisi || []).map(k => k.id));
  for (const k of allKisi) {
    const all = state.byKisi[k] || [];
    const list = all.filter(q => !q.buatan).concat(all.filter(q => q.buatan));
    const chunks = [];
    for (let i = 0; i < list.length; i += PAKET_SIZE) chunks.push(list.slice(i, i + PAKET_SIZE));
    const out = [];
    chunks.forEach((c, i) => {
      const full = c.length === PAKET_SIZE;
      // Sisa < 5 soal tidak dijadikan paket (masuk ke simulasi saja), kecuali itu satu-satunya.
      if (!full && c.length < 5 && chunks.length > 1) return;
      out.push({ id: `${k}-p${i + 1}`, kisi: k, no: i + 1, ids: c.map(q => q.id), lengkap: full, claude: c.filter(q => q.buatan).length });
    });
    state.paket[k] = out;
  }
}

// Urutan subtes sama dengan urutan di CAT BKN: TWK, TIU, TKP.
export const SUBS = ['twk', 'tiu', 'tkp'];
export function kisiInfo(id) {
  for (const sub of SUBS) { const k = (state.kisi[sub]?.kisi || []).find(x => x.id === id); if (k) return k; }
  return null;
}
export function subOfKisi(id) {
  for (const sub of SUBS) if ((state.kisi[sub]?.kisi || []).some(k => k.id === id)) return sub;
  return null;
}
export function findPaket(pid) {
  for (const k in state.paket) { const p = state.paket[k].find(x => x.id === pid); if (p) return p; }
  return null;
}

// RNG sederhana agar acakan bisa diulang (untuk simulasi).
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
}
export function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Komposisi simulasi: total resmi (TWK 30, TIU 35, TKP 45). Pembagian per sub-kisi adalah perkiraan.
export const KOMPOSISI = {
  tkp: { pelayanan: 8, jejaring: 8, sosbud: 8, tik: 7, prof: 7, antiradikal: 7 },
  tiu: { silogisme: 5, induktif: 0, analitis: 5, berhitung: 4, deret: 5, perbandingan: 3, cerita: 5, serial: 4, analogi: 2, matriks: 2 },
  twk: { nasionalisme: 6, integritas: 6, belanegara: 6, konsensus: 7, bahasa: 5 }
};
export const TARGET = { twk: 30, tiu: 35, tkp: 45 };

// Untuk simulasi/tryout dahulukan soal dari sumber dengan skor lengkap; soal buatan Claude atau TKP
// berkunci tunggal hanya dipakai bila soal lain di kisi itu tidak cukup.
const pref = q => !q.buatan && !q.kt;
function poolOf(k, need) {
  const all = state.byKisi[k] || [];
  const p = all.filter(pref);
  return p.length >= need ? p : all;
}

export function drawSimulasi(parts, seed) {
  const r = rng(seed);
  const ids = []; const kurang = [];
  for (const sub of parts) {
    const komp = KOMPOSISI[sub];
    const target = TARGET[sub];
    let picked = [];
    for (const k in komp) {
      const pool = shuffle(poolOf(k, komp[k]), r);
      picked.push(...pool.slice(0, komp[k]));
      if (pool.length < komp[k]) kurang.push(`${k} kurang ${komp[k] - pool.length}`);
    }
    // Tutup kekurangan dari sisa soal subtes yang sama agar jumlah resmi tetap terpenuhi.
    if (picked.length < target) {
      const have = new Set(picked.map(q => q.id));
      const restAll = (state.bySub[sub] || []).filter(q => !have.has(q.id));
      const rest = shuffle(restAll.filter(pref), r).concat(shuffle(restAll.filter(q => !pref(q)), r));
      picked.push(...rest.slice(0, target - picked.length));
    }
    ids.push(...shuffle(picked, r).map(q => q.id));
  }
  return { ids, kurang };
}

// ------- Tryout: paket tetap 110 soal -------
// Berbeda dari simulasi (acak tiap kali), soal tiap paket tryout selalu sama selama bank tidak berubah,
// sehingga nilai bisa dibandingkan dari percobaan ke percobaan. Soal dibagi bergilir per sub-kisi
// supaya paket yang berbeda sebisa mungkin memakai soal berbeda.
export const TRYOUT_COUNT = 5;
function seedOf(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function buildTryouts() {
  const out = []; const used = new Map();
  // Tryout yang berasal langsung dari paket tryout di sumber (urutan soal sesuai sumber).
  (state.bank.tryouts || []).forEach((t, i) => {
    const ids = t.ids.filter(id => state.byId.has(id));
    if (ids.length) out.push({ id: t.id, no: i + 1, nama: t.nama, sumber: t.sumber, ids, ulang: 0, asal: 'sumber' });
  });
  for (let t = 0; t < TRYOUT_COUNT; t++) {
    const ids = [];
    for (const sub of SUBS) {
      const komp = KOMPOSISI[sub]; const picked = [];
      for (const k in komp) {
        const pool = shuffle(poolOf(k, komp[k] * 2), rng(seedOf('to-' + k)));
        if (!pool.length || !komp[k]) continue;
        for (let i = 0; i < Math.min(komp[k], pool.length); i++) picked.push(pool[(t * komp[k] + i) % pool.length]);
      }
      if (picked.length < TARGET[sub]) {
        const have = new Set(picked.map(q => q.id));
        const rest = shuffle((state.bySub[sub] || []).filter(pref), rng(seedOf('to-rest-' + sub))).concat(shuffle((state.bySub[sub] || []).filter(q => !pref(q)), rng(seedOf('to-rest2-' + sub))));
        const start = (t * 7) % Math.max(rest.length, 1);
        for (let i = 0; i < rest.length && picked.length < TARGET[sub]; i++) {
          const q = rest[(start + i) % rest.length]; if (!have.has(q.id)) { have.add(q.id); picked.push(q); }
        }
      }
      ids.push(...shuffle(picked, rng(seedOf('to' + t + sub))).map(q => q.id));
    }
    const ulang = ids.filter(id => used.has(id)).length;
    ids.forEach(id => used.set(id, true));
    out.push({ id: 'to' + (t + 1), no: t + 1, nama: `Tryout campuran ${t + 1}`, ids, ulang, asal: 'campuran' });
  }
  return out;
}

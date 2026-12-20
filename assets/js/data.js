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
  const imported = await idbGet('bank');
  if (imported) { bank = imported; state.source = 'impor'; }
  if (!bank) {
    try { bank = await fetchJson('data/bank.json'); state.source = 'situs'; } catch (e) { bank = null; }
  }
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
  const allKisi = [...state.kisi.tkp.kisi.map(k => k.id), ...state.kisi.tiu.kisi.map(k => k.id)];
  for (const k of allKisi) {
    const list = state.byKisi[k] || [];
    const chunks = [];
    for (let i = 0; i < list.length; i += PAKET_SIZE) chunks.push(list.slice(i, i + PAKET_SIZE));
    const out = [];
    chunks.forEach((c, i) => {
      const full = c.length === PAKET_SIZE;
      // Sisa < 5 soal tidak dijadikan paket (masuk ke simulasi saja), kecuali itu satu-satunya.
      if (!full && c.length < 5 && chunks.length > 1) return;
      out.push({ id: `${k}-p${i + 1}`, kisi: k, no: i + 1, ids: c.map(q => q.id), lengkap: full });
    });
    state.paket[k] = out;
  }
}

export function kisiInfo(id) {
  return state.kisi.tkp.kisi.find(k => k.id === id) || state.kisi.tiu.kisi.find(k => k.id === id) || null;
}
export function subOfKisi(id) {
  if (state.kisi.tkp.kisi.some(k => k.id === id)) return 'tkp';
  if (state.kisi.tiu.kisi.some(k => k.id === id)) return 'tiu';
  return 'twk';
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
  twk: { twk: 30 }
};

export function drawSimulasi(parts, seed) {
  const r = rng(seed);
  const ids = []; const kurang = [];
  for (const sub of parts) {
    const komp = KOMPOSISI[sub];
    const target = sub === 'tkp' ? 45 : sub === 'tiu' ? 35 : 30;
    let picked = [];
    for (const k in komp) {
      const pool = shuffle(state.byKisi[k] || [], r);
      picked.push(...pool.slice(0, komp[k]));
      if (pool.length < komp[k]) kurang.push(`${k} kurang ${komp[k] - pool.length}`);
    }
    // Tutup kekurangan dari sisa soal subtes yang sama agar jumlah resmi tetap terpenuhi.
    if (picked.length < target) {
      const have = new Set(picked.map(q => q.id));
      const rest = shuffle((state.bySub[sub] || []).filter(q => !have.has(q.id)), r);
      picked.push(...rest.slice(0, target - picked.length));
    }
    ids.push(...shuffle(picked, r).map(q => q.id));
  }
  return { ids, kurang };
}

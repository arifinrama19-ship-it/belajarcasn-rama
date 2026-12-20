// Halaman-halaman aplikasi.
import { state, kisiInfo, subOfKisi, findPaket, drawSimulasi, KOMPOSISI, PAKET_SIZE, setBank, validateBank, SUBS, buildTryouts, TRYOUT_COUNT } from './data.js';
import { history, session, idbSet, idbDel } from './store.js';
import { startSession, hasSession, discardSession, scoreOf, feedback, imgSrc, SEC_PER_Q } from './quiz.js';
import { esc, $, $$, L, fmtTime, fmtDate, pct, modal, toast, mascot, bar } from './ui.js';

const AMBANG = { tkp: [166, 225], tiu: [80, 175], twk: [65, 150] };
const SUBNAMA = { tkp: 'TKP', tiu: 'TIU', twk: 'TWK' };
const COLORS = { pelayanan: '--c-pelayanan', jejaring: '--c-jejaring', sosbud: '--c-sosbud', tik: '--c-tik', prof: '--c-prof', antiradikal: '--c-antiradikal' };
const VKEY = 'skd.visited.v1';

export function markVisited(k) { try { const v = JSON.parse(localStorage.getItem(VKEY) || '{}'); v[k] = 1; localStorage.setItem(VKEY, JSON.stringify(v)); } catch (e) {} }
function visited() { try { return JSON.parse(localStorage.getItem(VKEY) || '{}'); } catch (e) { return {}; } }

// ------- statistik dari riwayat -------
function kisiStats() {
  const st = {};
  for (const r of history.all()) for (const k in r.byKisi) {
    const x = st[k] ||= { s: 0, max: 0, n: 0, att: 0, best: 0 };
    const b = r.byKisi[k]; x.s += b.s; x.max += b.max; x.n += b.n; x.att++;
    x.best = Math.max(x.best, pct(b.s, b.max));
  }
  return st;
}
function paketBest(pid) {
  let best = null;
  for (const r of history.all()) if (r.kind === 'paket' && r.ref === pid) {
    const sub = Object.keys(r.per)[0]; const p = r.per[sub]; const v = pct(p.s, p.max);
    if (best === null || v > best) best = v;
  }
  return best;
}
function lulusText(sub, s, max) {
  const [a, m] = AMBANG[sub]; const need = a / m * max;
  return { ok: s >= need, need: Math.ceil(need) };
}

// ------- Beranda / dashboard -------
export function viewHome(root) {
  const H = history.all(); const st = kisiStats(); const v = visited();
  const done = sub => H.some(r => r.kind === 'paket' && subOfKisi(r.ref.split('-p')[0]) === sub);
  const steps = SUBS.flatMap(sub => [
    [`Daftar materi dan kisi-kisi ${SUBNAMA[sub]}`, `#/${sub}`, v[sub]],
    [`Pendalaman tiap kisi ${SUBNAMA[sub]}`, `#/${sub}`, state.kisi[sub].kisi.some(k => v['k-' + k.id])],
    [`Latihan soal ${SUBNAMA[sub]} dan pembahasan`, `#/${sub}`, done(sub)]]).concat([
    ['Simulasi acak sesuai komposisi resmi', '#/simulasi', H.some(r => r.kind === 'simulasi')],
    ['Tryout paket tetap 110 soal', '#/tryout', H.some(r => r.kind === 'tryout')],
    ['Evaluasi hasil dan pembahasan jawaban', '#/riwayat', v.hasil]]);
  const nDone = steps.filter(s => s[2]).length;
  const lastSim = H.find(r => (r.kind === 'simulasi' && r.ref === 'full') || r.kind === 'tryout');
  const cont = hasSession() ? session.get() : null;
  const tiles = (sub) => state.kisi[sub].kisi.map(k => {
    const x = st[k.id]; const p = x ? pct(x.s, x.max) : 0;
    return `<div><div class="row small"><span>${esc(k.nama)}</span><span class="sp"></span><span class="muted">${x ? p + '%' : 'belum'}</span></div>${bar(p, p >= 74 ? 'g' : p >= 50 ? '' : 'o')}</div>`;
  }).join('');
  root.innerHTML = `
  <section class="hero">
    <div>
      <span class="tag">MODUL BELAJAR CPNS · SKD</span>
      <h1>TWK, TIU, dan TKP per kisi-kisi resmi</h1>
      <p>Materi, latihan per kisi dengan pembahasan, lalu tryout dan simulasi ${state.kisi.meta.skd.twk.n + state.kisi.meta.skd.tiu.n + state.kisi.meta.skd.tkp.n} soal / ${state.kisi.meta.skd.waktu} menit sesuai ${esc(state.kisi.meta.aturan.split(' (')[0])}.</p>
      <div class="row" style="margin-top:10px">
        ${cont ? `<a class="btn orange" href="#/kerjakan">Lanjutkan: ${esc(cont.title)}</a>` : `<a class="btn orange" href="#/twk">Mulai belajar</a>`}
        <a class="btn line" href="#/tryout">Tryout SKD</a>
      </div>
    </div>
    ${mascot}
  </section>
  <div class="grid g4" style="margin-top:14px">
    <div class="card stat"><span class="muted small">Alur belajar</span><b>${nDone}/${steps.length}</b>${bar(nDone / steps.length * 100)}</div>
    <div class="card stat"><span class="muted small">Latihan selesai</span><b>${H.length}</b><span class="small muted">${H.reduce((a, r) => a + r.ids.length, 0)} soal dikerjakan</span></div>
    <div class="card stat"><span class="muted small">Tryout/simulasi lengkap terakhir</span><b>${lastSim ? Object.values(lastSim.per).reduce((a, p) => a + p.s, 0) : '–'}</b><span class="small muted">${lastSim ? fmtDate(lastSim.date) : 'belum ada'}</span></div>
    <div class="card stat"><span class="muted small">Bank soal</span><b>${state.items.length}</b><span class="small muted">TWK ${(state.bySub.twk || []).length} · TIU ${(state.bySub.tiu || []).length} · TKP ${(state.bySub.tkp || []).length}</span></div>
  </div>
  <h2>Alur belajar</h2>
  <div class="steps">${steps.map((s, i) => `<a class="card step ${s[2] ? 'done' : ''}" href="${s[1]}"><span class="n">${s[2] ? '✓' : i + 1}</span><span>${esc(s[0])}</span></a>`).join('')}</div>
  <div class="grid g3" style="margin-top:6px">
    ${SUBS.map(sub => `<div><h2>Progres ${SUBNAMA[sub]}</h2><div class="card grid">${tiles(sub)}</div></div>`).join('')}
  </div>
  <p class="small muted">Persentase = rata-rata skor semua latihan di kisi itu. Hijau ≥ 74% (setara ambang TKP 166/225).</p>`;
}

// ------- Daftar kisi TKP/TIU -------
export function viewIndex(root, sub) {
  markVisited(sub);
  const K = state.kisi[sub]; const st = kisiStats();
  const groups = sub === 'tiu' ? ['Verbal', 'Numerik', 'Figural', ...new Set(K.kisi.map(k => k.grup).filter(g => !['Verbal', 'Numerik', 'Figural'].includes(g)))] : [null];
  root.innerHTML = `
  <h1>${esc(SUBNAMA[sub])}: ${esc(K.judul)}</h1>
  <p class="muted">${esc(K.ringkas)}</p>
  <div class="card"><h3>Cara mengerjakan secara umum</h3><ul class="clean">${K.umum.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="tiny muted">${esc(K.umumSumber)}</p></div>
  ${groups.map(g => `${g ? `<h2>${g}</h2>` : '<h2>Kisi-kisi</h2>'}
  <div class="grid g3">${K.kisi.filter(k => !g || k.grup === g).map(k => {
    const n = (state.byKisi[k.id] || []).length; const pk = state.paket[k.id] || []; const x = st[k.id];
    const col = COLORS[k.id] ? `var(${COLORS[k.id]})` : 'var(--teal)';
    return `<a class="card tile" href="#/${sub}/${k.id}" style="border-top-color:${col}">
      <div class="row">${k.ikon ? `<span class="ic" style="background:${col}" aria-hidden="true">${esc(k.ikon)}</span>` : ''}<h3 style="margin:0">${esc(k.nama)}</h3></div>
      <span class="small muted">${esc(k.tujuan)}</span>
      <div class="row small">${!state.bank ? '<span class="pill">baca materi</span>' : `<span class="pill">${n} soal</span><span class="pill">${pk.length} paket</span>`}${state.bank && n < PAKET_SIZE * 2 ? `<span class="pill warn">${n === 0 ? 'perlu dilengkapi' : 'soal belum cukup'}</span>` : ''}<span class="sp"></span>${x ? `<span class="muted">${pct(x.s, x.max)}%</span>` : ''}</div>
    </a>`; }).join('')}</div>`).join('')}`;
}

// ------- Halaman satu kisi: pendalaman + paket -------
export function viewKisi(root, sub, id) {
  const k = kisiInfo(id); if (!k) return viewNotFound(root);
  markVisited('k-' + id);
  const pk = state.paket[id] || []; const n = (state.byKisi[id] || []).length;
  const sisa = n - pk.reduce((a, p) => a + p.ids.length, 0);
  const lim = p => Math.round(p.ids.length * SEC_PER_Q);
  root.innerHTML = `
  <p class="small"><a href="#/${sub}">‹ ${SUBNAMA[sub]}</a></p>
  <h1>${esc(k.nama)}</h1>
  ${k.tambahan ? `<div class="note"><b>Latihan tambahan.</b> ${esc(k.tujuan)}</div>` : `<div class="info"><b>Tujuan resmi:</b> ${esc(k.tujuan)} <span class="muted tiny">(KepmenPANRB 674/2026, diparafrasakan)</span></div>`}
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><h3>Materi inti</h3><ul class="clean">${k.materi.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Strategi menjawab</h3><ul class="clean">${k.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
  </div>
  <p class="tiny muted">Sumber: ${esc(k.sumber)}</p>
  <h2>Paket latihan</h2>
  ${pk.some(p => p.claude) ? '<p class="small muted">Paket awal berisi soal dari sumber. Paket berlabel <span class="pill claude">buatan Claude</span> berisi soal latihan tambahan yang ditulis Claude.</p>' : ''}
  ${pk.length ? `<div class="grid g3">${pk.map(p => { const b = paketBest(p.id); return `<div class="card">
      <div class="row"><h3 style="margin:0">Paket ${p.no}</h3><span class="sp"></span>${b === null ? '<span class="pill">belum</span>' : `<span class="pill ${b >= 74 ? 'ok' : 'warn'}">terbaik ${b}%</span>`}</div>
      <p class="small muted">${p.ids.length} soal${p.claude ? ` · <span class="pill claude">${p.claude === p.ids.length ? 'buatan Claude' : p.claude + ' buatan Claude'}</span>` : ''}${p.lengkap ? '' : ` · <span class="hl">kurang ${PAKET_SIZE - p.ids.length} soal, perlu dilengkapi</span>`}</p>
      <div class="row"><button class="btn teal sm" data-start="${p.id}" data-mode="latihan">Latihan</button><button class="btn sm" data-start="${p.id}" data-mode="ujian">Mode ujian (${Math.round(lim(p) / 60)} mnt)</button></div>
    </div>`; }).join('')}</div>` : !state.bank ? `<div class="note"><b>Bank soal belum dimuat.</b> Materi di atas bisa dibaca tanpa bank. Untuk latihan, <a href="#/bank">impor bank soal</a> dulu.</div>` : `<div class="note"><b>Perlu dilengkapi.</b> Bank soal Anda belum memuat soal untuk kisi ini, jadi belum ada paket latihan. Tambahkan soal bersumber lewat menu Bank soal.</div>`}
  ${sisa > 0 ? `<p class="small muted">${sisa} soal lain di kisi ini belum cukup untuk satu paket ${PAKET_SIZE} soal, jadi hanya dipakai di simulasi.</p>` : ''}
  <p class="small muted">Latihan: pembahasan muncul setelah tiap jawaban. Mode ujian: waktu ±54 detik per soal (setara 100 menit untuk 110 soal), pembahasan di akhir.</p>`;
  $$('[data-start]', root).forEach(b => b.onclick = () => {
    const p = findPaket(b.dataset.start); const mode = b.dataset.mode;
    go(() => startSession({ title: `${SUBNAMA[sub]} · ${k.nama} · Paket ${p.no}`, kind: 'paket', ref: p.id, ids: p.ids, mode, limit: mode === 'ujian' ? lim(p) : null }));
  });
}

async function go(fn) {
  if (hasSession()) {
    const v = await modal('Ada latihan yang belum selesai', `<p>${esc(session.get().title)}</p><p>Mulai yang baru akan membuang sesi itu.</p>`,
      [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Lanjutkan yang lama', value: 'old' }, { label: 'Buang & mulai baru', value: 'new', cls: 'red' }]);
    if (v === 'old') { location.hash = '#/kerjakan'; return; }
    if (v !== 'new') return;
    discardSession();
  }
  fn();
}

function komposisiRows() {
  return SUBS.map(sub => `<tr><td>${SUBNAMA[sub]} (${state.kisi.meta.skd[sub].n})</td><td>${Object.entries(KOMPOSISI[sub]).filter(([, v]) => v).map(([k, v]) => `${esc(kisiInfo(k)?.nama || k)} ${v}`).join(', ')}${sub === 'tiu' ? '. Penalaran induktif belum ada di bank.' : ''}</td></tr>`).join('');
}

// ------- Simulasi -------
export function viewSimulasi(root) {
  const m = state.kisi.meta.skd;
  const opsi = [
    { id: 'full', nama: 'Simulasi SKD lengkap', parts: ['twk', 'tiu', 'tkp'], n: m.twk.n + m.tiu.n + m.tkp.n, menit: m.waktu },
    { id: 'twk', nama: 'Simulasi TWK', parts: ['twk'], n: m.twk.n, menit: Math.round(m.twk.n * SEC_PER_Q / 60) },
    { id: 'tiu', nama: 'Simulasi TIU', parts: ['tiu'], n: m.tiu.n, menit: Math.round(m.tiu.n * SEC_PER_Q / 60) },
    { id: 'tkp', nama: 'Simulasi TKP', parts: ['tkp'], n: m.tkp.n, menit: Math.round(m.tkp.n * SEC_PER_Q / 60) }];
  root.innerHTML = `
  <h1>Simulasi ujian</h1>
  <p class="muted">Jumlah soal dan waktu mengikuti ${esc(state.kisi.meta.aturan)}: TWK ${m.twk.n}, TIU ${m.tiu.n}, TKP ${m.tkp.n} soal dalam ${m.waktu} menit. Soal diacak dari bank setiap kali mulai. Untuk soal yang tetap dan bisa dibandingkan antarpercobaan, pakai <a href="#/tryout">Tryout</a>.</p>
  <div class="grid g4">${opsi.map(o => `<div class="card"><h3>${o.nama}</h3><p class="small">${o.n} soal · ${o.menit} menit${o.id !== 'full' ? ' (proporsional)' : ''}</p>
     <p class="small muted">${o.parts.map(p => `${SUBNAMA[p]} ambang ${m[p].ambang}/${m[p].maks}`).join(' · ')}</p>
     <button class="btn teal" data-sim="${o.id}">Mulai</button></div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h3>Komposisi per sub-kisi</h3>
   <p class="small">${esc(state.kisi.meta.catatan)}</p>
   <table class="t"><thead><tr><th>Subtes</th><th>Pembagian di simulasi</th></tr></thead><tbody>
   ${komposisiRows()}</tbody></table>
   <p class="small muted">Jika satu sub-kisi kekurangan soal, kekurangannya diisi dari sub-kisi lain di subtes yang sama supaya total tetap sesuai aturan.</p></div>
  <div class="note" style="margin-top:12px">Saran: kerjakan dalam satu duduk tanpa jeda. Timer berhenti bila halaman ditutup, jadi jangan tutup halaman di tengah simulasi.</div>`;
  $$('[data-sim]', root).forEach(b => b.onclick = () => {
    const o = opsi.find(x => x.id === b.dataset.sim);
    const { ids, kurang } = drawSimulasi(o.parts, Date.now() & 0x7fffffff);
    if (!ids.length) return toast('Bank soal kosong untuk simulasi ini.');
    go(() => startSession({ title: o.nama, kind: 'simulasi', ref: o.id, ids, mode: 'ujian', limit: o.menit * 60 }));
    if (kurang.length) toast('Beberapa sub-kisi kurang soal dan diisi dari sub-kisi lain.');
  });
}


// ------- Tryout (paket tetap) -------
export function viewTryout(root) {
  const m = state.kisi.meta.skd; const TO = buildTryouts();
  const H = history.all().filter(r => r.kind === 'tryout');
  const tot = r => Object.values(r.per).reduce((a, p) => a + p.s, 0);
  const lolos = r => SUBS.every(s => r.per[s] && lulusText(s, r.per[s].s, r.per[s].max).ok);
  const chrono = H.slice().reverse();
  const card = t => { const att = H.filter(r => r.ref === t.id); const best = att.length ? Math.max(...att.map(tot)) : null; const last = att[0];
    const per = SUBS.map(s => t.ids.filter(id => state.byId.get(id).sub === s).length);
    return `<div class="card">
      <div class="row"><h3 style="margin:0">${esc(t.nama)}</h3><span class="sp"></span>${last ? `<span class="pill ${lolos(last) ? 'ok' : 'bad'}">${lolos(last) ? 'lolos ambang' : 'belum lolos'}</span>` : '<span class="pill">belum</span>'}</div>
      <p class="small">${t.ids.length} soal (TWK ${per[0]}, TIU ${per[1]}, TKP ${per[2]}) · ${m.waktu} menit</p>
      ${t.asal === 'sumber' ? `<p class="small muted">Sumber: ${esc(t.sumber)}. Urutan soal sesuai sumber${t.ids.length < 110 ? `; ${110 - t.ids.length} soal (bergambar/terpotong) tidak bisa diambil` : ''}.</p>` : ''}
      <p class="small muted">${att.length ? `${att.length}× dikerjakan · terakhir ${tot(last)} · terbaik ${best}` : 'Belum pernah dikerjakan'}${t.ulang ? ` · ${t.ulang} soal juga ada di tryout sebelumnya` : ''}</p>
      <div class="row"><button class="btn teal sm" data-to="${t.id}">${att.length ? 'Ulangi' : 'Mulai'}</button>${last ? `<a class="btn ghost sm" href="#/hasil/${last.id}">Hasil terakhir</a>` : ''}</div>
    </div>`; };
  const src = TO.filter(t => t.asal === 'sumber'), mix = TO.filter(t => t.asal !== 'sumber');
  root.innerHTML = `
  <h1>Tryout SKD</h1>
  <p class="muted">Semua tryout ${m.waktu} menit dengan urutan TWK → TIU → TKP seperti CAT BKN. Soal tiap tryout <b>selalu sama</b>, jadi nilai bisa dibandingkan saat diulang.</p>
  ${src.length ? `<h2>Tryout dari sumber (${src.length})</h2><p class="small muted">Paket tryout asli dari bahan Anda. Soal TKP di paket ini hanya punya satu jawaban terbaik di sumber, jadi opsi lain diberi skor 1 oleh aplikasi.</p><div class="grid g3">${src.map(card).join('')}</div>` : ''}
  <h2>Tryout campuran (${mix.length})</h2>
  <p class="small muted">Disusun dari bank per sub-kisi: TWK ${m.twk.n}, TIU ${m.tiu.n}, TKP ${m.tkp.n} soal. Didahulukan soal dari sumber dengan skor lengkap; soal buatan Claude hanya dipakai bila kisi itu kekurangan soal.</p>
  <div class="grid g3">${mix.map(card).join('')}</div>
  <h2>Perkembangan nilai tryout</h2>
  ${chrono.length ? `<div class="card"><table class="t"><thead><tr><th>Tanggal</th><th>Paket</th><th>TWK</th><th>TIU</th><th>TKP</th><th>Total</th><th></th></tr></thead><tbody>
   ${chrono.map(r => `<tr><td class="small">${fmtDate(r.date)}</td><td>${esc(r.title)}</td>${SUBS.map(s => { const p = r.per[s]; const l = p && lulusText(s, p.s, p.max); return `<td><span class="pill ${l && l.ok ? 'ok' : 'bad'}">${p ? p.s : '-'}</span></td>`; }).join('')}<td><b>${tot(r)}</b></td><td><a class="btn sm ghost" href="#/hasil/${r.id}">Pembahasan</a></td></tr>`).join('')}
  </tbody></table>${trend(chrono.map(tot))}</div>` : '<p class="muted">Belum ada tryout. Nilai tiap percobaan akan muncul di sini.</p>'}
  <div class="note" style="margin-top:12px">Ambang batas: TWK ${m.twk.ambang}, TIU ${m.tiu.ambang}, TKP ${m.tkp.ambang}; ketiganya wajib lolos. Pembagian soal per sub-kisi di tryout sama dengan simulasi (perkiraan, tidak diatur resmi). Bila bank soal diganti, isi paket tryout ikut berubah.</div>`;
  $$('[data-to]', root).forEach(b => b.onclick = () => {
    const t = TO.find(x => x.id === b.dataset.to);
    go(() => startSession({ title: t.asal === 'sumber' ? t.nama : `Tryout ${t.no}`, kind: 'tryout', ref: t.id, ids: t.ids, mode: 'ujian', limit: m.waktu * 60 }));
  });
}

// Grafik garis kecil (SVG) untuk total nilai tryout.
function trend(vals) {
  if (vals.length < 2) return '';
  const W = 600, Hh = 140, P = 24, max = 550;
  const x = i => P + i * (W - 2 * P) / (vals.length - 1); const y = v => Hh - P - v / max * (Hh - 2 * P);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${Hh}" class="trend" role="img" aria-label="Grafik total nilai tryout">
   <line x1="${P}" x2="${W - P}" y1="${y(311)}" y2="${y(311)}" stroke="#f28c28" stroke-dasharray="4 4"/><text x="${W - P}" y="${y(311) - 4}" text-anchor="end" font-size="11" fill="#b45f0e">311 (jumlah ambang)</text>
   <polyline points="${pts}" fill="none" stroke="#13979a" stroke-width="3"/>
   ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#1d3a6b"/><text x="${x(i)}" y="${y(v) - 8}" text-anchor="middle" font-size="11">${v}</text>`).join('')}</svg>`;
}

// ------- Hasil + pembahasan -------
export function viewHasil(root, id) {
  const r = history.get(id); if (!r) return viewNotFound(root);
  markVisited('hasil');
  const subs = Object.keys(r.per);
  const isFull = (r.kind === 'simulasi' && r.ref === 'full') || r.kind === 'tryout';
  const total = subs.reduce((a, s) => a + r.per[s].s, 0);
  const allOk = subs.every(s => lulusText(s, r.per[s].s, r.per[s].max).ok);
  const filters = [['all', 'Semua'], ['wrong', 'Salah / skor < 5'], ['flag', 'Ragu-ragu'], ['empty', 'Kosong']];
  root.innerHTML = `
  <p class="small"><a href="#/riwayat">‹ Riwayat</a></p>
  <h1>Hasil: ${esc(r.title)}</h1>
  <p class="muted small">${fmtDate(r.date)} · ${r.mode === 'latihan' ? 'mode latihan' : 'mode ujian'} · durasi ${fmtTime(r.dur)}</p>
  <div class="grid g4">
    ${subs.map(s => { const p = r.per[s]; const l = lulusText(s, p.s, p.max);
      return `<div class="card stat"><span class="muted small">${SUBNAMA[s]} · ${p.n} soal</span><b class="${l.ok ? 'ok-t' : 'no-t'}">${p.s}<small class="muted" style="font-size:.9rem">/${p.max}</small></b>
      ${bar(pct(p.s, p.max), l.ok ? 'g' : 'r')}<span class="small">${p.n === state.kisi.meta.skd[s]?.n ? 'Ambang' : 'Setara ambang'} ${l.need}: <b class="${l.ok ? 'ok-t' : 'no-t'}">${l.ok ? 'memenuhi' : 'belum'}</b></span></div>`; }).join('')}
    ${isFull ? `<div class="card stat"><span class="muted small">Total SKD</span><b>${total}<small class="muted" style="font-size:.9rem">/550</small></b><span class="small ${allOk ? 'ok-t' : 'no-t'}"><b>${allOk ? 'Lolos semua ambang' : 'Belum lolos'}</b> (ketiga subtes wajib lolos)</span></div>` : ''}
  </div>
  <h2>Evaluasi per kisi</h2>
  <div class="card"><table class="t"><thead><tr><th>Kisi</th><th>Soal</th><th>Skor</th><th>%</th><th></th></tr></thead><tbody>
  ${Object.entries(r.byKisi).sort((a, b) => pct(a[1].s, a[1].max) - pct(b[1].s, b[1].max)).map(([k, b]) => { const info = kisiInfo(k); const p = pct(b.s, b.max);
    return `<tr><td>${esc(info ? info.nama : k.toUpperCase())}</td><td>${b.n}</td><td>${b.s}/${b.max}</td><td>${p}% ${bar(p, p >= 74 ? 'g' : p >= 50 ? '' : 'r')}</td><td>${info ? `<a href="#/${subOfKisi(k)}/${k}">Pelajari</a>` : ''}</td></tr>`; }).join('')}
  </tbody></table><p class="small muted">Diurutkan dari yang paling lemah. Mulai pendalaman dari baris teratas.</p></div>
  <h2>Pembahasan jawaban</h2>
  <div class="tabs" role="tablist">${filters.map(([v, t], i) => `<button data-f="${v}" class="${i ? '' : 'on'}" role="tab">${t}</button>`).join('')}</div>
  <div id="rev"></div>
  <div class="row" style="margin-top:14px"><a class="btn" href="#/">Beranda</a>${r.kind === 'paket' ? `<button class="btn teal" id="again">Ulangi paket ini</button>` : r.kind === 'tryout' ? `<a class="btn teal" href="#/tryout">Ke daftar tryout</a>` : `<a class="btn teal" href="#/simulasi">Simulasi lagi</a>`}</div>`;
  const rev = $('#rev', root);
  const show = f => {
    const rows = r.ids.map((qid, i) => ({ q: state.byId.get(qid), i, a: r.ans[i] })).filter(x => x.q).filter(x => {
      if (f === 'wrong') return x.a !== undefined && scoreOf(x.q, x.a) < 5;
      if (f === 'flag') return r.flag[x.i]; if (f === 'empty') return x.a === undefined; return true; });
    rev.innerHTML = rows.length ? rows.map(({ q, i, a }) => reviewCard(q, i, a, r.flag[i])).join('') : '<p class="muted">Tidak ada soal di kategori ini.</p>';
  };
  $$('[data-f]', root).forEach(b => b.onclick = () => { $$('[data-f]', root).forEach(x => x.classList.toggle('on', x === b)); show(b.dataset.f); });
  show('all');
  const ag = $('#again', root); if (ag) ag.onclick = () => { const p = findPaket(r.ref); if (!p) return toast('Paket tidak ditemukan.');
    go(() => startSession({ title: r.title, kind: 'paket', ref: p.id, ids: p.ids, mode: r.mode, limit: r.limit })); };
}

function reviewCard(q, i, a, flag) {
  const s = scoreOf(q, a); const img = imgSrc(q);
  const opts = Array.isArray(q.o) ? q.o : [0, 1, 2, 3, 4].map(() => '');
  return `<div class="card" style="margin-bottom:10px">
   <div class="row"><b>No. ${i + 1}</b><span class="pill">${esc(kisiInfo(q.kisi)?.nama || q.sub.toUpperCase())}</span>${flag ? '<span class="pill warn">ragu-ragu</span>' : ''}<span class="sp"></span>
   <span class="pill ${s === 5 ? 'ok' : a === undefined ? '' : 'bad'}">${a === undefined ? 'kosong · 0' : `${L(a)} · ${s} poin`}</span></div>
   ${q.stem ? `<p class="qstem">${esc(q.stem)}</p>` : ''}${img ? `<img class="qimg" loading="lazy" src="${esc(img)}" alt="Gambar soal">` : ''}
   ${opts.map((t, j) => { let c = 'opt'; let tail = '';
     if (q.sub === 'tkp') { if (q.sc[j] === 5) c += ' best'; else if (j === a) c += ' wrong'; tail = `<span class="sc">skor ${q.sc[j]}</span>`; }
     else { if (j === q.key) c += ' best'; else if (j === a) c += ' wrong'; }
     return `<div class="${c}" style="cursor:default"><span class="L">${L(j)}</span><span>${esc(t)}${j === a ? ' <b>← jawaban Anda</b>' : ''}</span>${tail}</div>`; }).join('')}
   ${feedback(q, a)}
  </div>`;
}

// ------- Riwayat -------
export function viewRiwayat(root) {
  const H = history.all();
  root.innerHTML = `
  <h1>Riwayat dan evaluasi</h1>
  ${H.length ? `<div class="card"><table class="t"><thead><tr><th>Tanggal</th><th>Latihan</th><th>Skor</th><th>Durasi</th><th></th></tr></thead><tbody>
  ${H.map(r => `<tr><td class="small">${fmtDate(r.date)}</td><td>${esc(r.title)}<div class="tiny muted">${r.mode === 'latihan' ? 'latihan' : 'ujian'} · ${r.ids.length} soal</div></td>
   <td>${Object.entries(r.per).map(([s, p]) => { const l = lulusText(s, p.s, p.max); return `<span class="pill ${l.ok ? 'ok' : 'bad'}">${SUBNAMA[s]} ${p.s}/${p.max}</span>`; }).join(' ')}</td>
   <td class="small">${fmtTime(r.dur)}</td><td><a class="btn sm ghost" href="#/hasil/${r.id}">Pembahasan</a></td></tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="margin-top:12px"><button class="btn line sm" id="exp">Ekspor riwayat (JSON)</button><label class="btn line sm" for="imp">Impor riwayat</label><input type="file" id="imp" accept="application/json" hidden><span class="sp"></span><button class="btn red sm" id="clr">Hapus semua riwayat</button></div>`
  : `<div class="card"><p>Belum ada latihan. Mulai dari <a href="#/tkp">TKP</a>, <a href="#/tiu">TIU</a>, atau <a href="#/simulasi">simulasi</a>.</p></div>
  <div class="row" style="margin-top:12px"><label class="btn line sm" for="imp">Impor riwayat</label><input type="file" id="imp" accept="application/json" hidden></div>`}
  <p class="small muted">Riwayat tersimpan di browser perangkat ini. Ekspor untuk memindahkan ke perangkat lain.</p>`;
  const ex = $('#exp', root); if (ex) ex.onclick = () => download('riwayat-skd.json', JSON.stringify(history.all()));
  const cl = $('#clr', root); if (cl) cl.onclick = async () => {
    const v = await modal('Hapus semua riwayat?', '<p>Semua hasil latihan di perangkat ini akan dihapus dan tidak bisa dikembalikan. Ekspor dulu bila perlu.</p>', [{ label: 'Batal', value: false, cls: 'ghost' }, { label: 'Hapus', value: true, cls: 'red' }]);
    if (v) { history.clear(); toast('Riwayat dihapus.'); viewRiwayat(root); } };
  $('#imp', root).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const list = JSON.parse(await f.text()); if (!Array.isArray(list)) throw 0;
      const have = new Set(history.all().map(r => r.id)); const merged = [...history.all(), ...list.filter(r => r && r.id && !have.has(r.id))].sort((a, b) => b.date - a.date);
      history.replace(merged); toast('Riwayat diimpor.'); viewRiwayat(root);
    } catch (err) { toast('File riwayat tidak valid.'); }
  };
}

function download(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// ------- Bank soal -------
export function viewBank(root) {
  const has = !!state.bank;
  const rows = sub => state.kisi[sub].kisi.map(k => { const list = state.byKisi[k.id] || []; const pk = state.paket[k.id] || [];
    const mat = list.filter(q => q.srcType === 'materi').length; const cl = list.filter(q => q.buatan).length;
    return `<tr><td>${esc(k.nama)}${k.tambahan ? ' <span class="pill">tambahan</span>' : ''}</td><td>${list.length}</td><td>${pk.length}</td><td class="small">${list.length - mat - cl} bank · ${mat} materi${cl ? ` · <span class="pill claude">${cl} buatan Claude</span>` : ''}</td><td>${list.length >= PAKET_SIZE * 2 ? '<span class="pill ok">cukup</span>' : list.length === 0 ? '<span class="pill bad">perlu dilengkapi</span>' : `<span class="pill warn">kurang ${PAKET_SIZE * 2 - list.length}</span>`}</td></tr>`; }).join('');
  root.innerHTML = `
  <h1>Bank soal</h1>
  ${has ? `<p class="muted">Sumber data: <b>${state.source === 'impor' ? 'file impor di perangkat ini' : 'file data/bank.json di situs'}</b> · versi ${esc(state.bank.version || '-')} · ${state.items.length} soal.</p>
  <div class="grid">
   ${SUBS.map(sub => `<div class="card"><h3>${SUBNAMA[sub]}</h3><table class="t"><thead><tr><th>Kisi</th><th>Soal</th><th>Paket</th><th>Asal</th><th>Status</th></tr></thead><tbody>${rows(sub)}</tbody></table></div>`).join('')}
  </div>
  <p class="small muted">Target: minimal ${PAKET_SIZE * 2} soal (2 paket @${PAKET_SIZE}) per kisi. "Bank" = diambil dari bank soal/tryout Anda; "materi" = dari materi belajar; <span class="pill claude">buatan Claude</span> = soal latihan tambahan yang ditulis Claude dan selalu diberi label di soal. Kunci/skor soal bersumber mengikuti sumber. Pemilahan kisi soal hasil ekstraksi otomatis dilakukan Claude.</p>`
  : `<div class="card"><h3>Bank soal belum dimuat</h3><p>Aplikasi ini tidak menyertakan soal di situs publik. Muat file <code>bank.json</code> milik Anda sekali di perangkat ini.</p></div>`}
  <h2>Impor atau ganti bank soal</h2>
  <div class="drop"><p>Pilih file <code>bank.json</code> atau <code>bank-bundle.json</code> (berisi gambar).</p><label class="btn teal" for="bankfile">Pilih file</label><input id="bankfile" type="file" accept="application/json" hidden>
  ${state.source === 'impor' ? '<p><button class="btn line sm" id="unimp">Hapus bank impor dari perangkat ini</button></p>' : ''}</div>
  <p class="small muted">File disimpan di penyimpanan browser (IndexedDB) perangkat ini, tidak diunggah ke mana pun.</p>`;
  $('#bankfile', root).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    let b; try { b = JSON.parse(await f.text()); } catch (err) { return modal('File tidak bisa dibaca', '<p>Isi file bukan JSON yang valid.</p>'); }
    const errs = validateBank(b);
    if (errs.length) return modal('Bank soal belum valid', `<p>${errs.length} masalah ditemukan:</p><ul class="clean small">${errs.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`);
    try { await idbSet('bank', b); } catch (err) { return modal('Gagal menyimpan', '<p>Penyimpanan browser menolak file ini (mungkin penuh atau mode privat).</p>'); }
    setBank(b); state.source = 'impor'; toast(`Bank soal dimuat: ${b.items.length} soal.`); viewBank(root);
  };
  const un = $('#unimp', root); if (un) un.onclick = async () => {
    const v = await modal('Hapus bank impor?', '<p>Bank soal yang diimpor akan dihapus dari perangkat ini. Riwayat latihan tidak ikut terhapus.</p>', [{ label: 'Batal', value: false, cls: 'ghost' }, { label: 'Hapus', value: true, cls: 'red' }]);
    if (v) { await idbDel('bank'); location.reload(); } };
}

export function viewNoBank(root) {
  root.innerHTML = `<section class="hero"><div><span class="tag">MODUL BELAJAR CPNS · SKD</span><h1>Muat bank soal untuk mulai</h1>
   <p>Situs ini publik, jadi soal tidak disertakan. Pilih file bank soal Anda sekali; file disimpan di perangkat ini saja.</p>
   <div class="row" style="margin-top:10px"><a class="btn orange" href="#/bank">Impor bank soal</a><a class="btn line" href="#/tkp">Lihat kisi-kisi</a></div></div>${mascot}</section>`;
}

export function viewNotFound(root) {
  root.innerHTML = `<div class="card"><h1>Halaman tidak ditemukan</h1><p><a class="btn" href="#/">Ke beranda</a></p></div>`;
}

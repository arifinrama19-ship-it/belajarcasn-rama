// Mesin latihan dan simulasi: timer, navigasi nomor, penanda ragu-ragu, penilaian, dan riwayat.
import { state, subOfKisi } from './data.js';
import { history, session } from './store.js';
import { esc, $, $$, L, fmtTime, modal, toast } from './ui.js';

let S = null;      // sesi aktif
let tick = null;   // interval timer

export const SEC_PER_Q = 100 * 60 / 110; // waktu resmi 100 menit untuk 110 soal (±54,5 detik/soal)

export function imgSrc(q) { return q.imgData || (q.img ? 'data/' + q.img : ''); }

export function startSession({ title, kind, ref, ids, mode, limit }) {
  S = { id: 'r' + Date.now().toString(36), title, kind, ref, ids, mode, limit: limit || null,
        ans: {}, flag: {}, cur: 0, startedAt: Date.now(), used: 0, lastTs: Date.now() };
  session.set(S);
  location.hash = '#/kerjakan';
}
export function resumeSession() { S = session.get(); return !!S; }
export function hasSession() { return !!session.get(); }
export function discardSession() { session.clear(); S = null; stopTimer(); }

function elapsed() { return S.used + (Date.now() - S.lastTs) / 1000; }
function remaining() { return S.limit ? S.limit - elapsed() : null; }
function persist() { S.used = elapsed(); S.lastTs = Date.now(); session.set(S); }
export function stopTimer() { if (tick) clearInterval(tick); tick = null; }

export function scoreOf(q, a) {
  if (a === undefined || a === null) return 0;
  return q.sub === 'tkp' ? q.sc[a] : (a === q.key ? 5 : 0);
}
export const maxOf = q => 5;

export function renderQuiz(root) {
  if (!S && !resumeSession()) { location.hash = '#/'; return; }
  S.lastTs = Date.now(); // waktu saat halaman tertutup tidak dihitung
  stopTimer();
  draw(root);
  tick = setInterval(() => {
    const t = $('#qtimer'); if (!t) return stopTimer();
    if (S.limit) {
      const r = remaining(); t.textContent = fmtTime(r); t.classList.toggle('low', r < 300);
      if (r <= 0) { stopTimer(); finish(true); }
    } else t.textContent = fmtTime(elapsed());
    if (Math.round(elapsed()) % 10 === 0) persist();
  }, 500);
}

function draw(root) {
  const q = state.byId.get(S.ids[S.cur]);
  if (!q) { toast('Soal tidak ditemukan di bank. Sesi dihentikan.'); discardSession(); location.hash = '#/'; return; }
  const a = S.ans[S.cur];
  const latihan = S.mode === 'latihan';
  const reveal = latihan && a !== undefined;
  const nAns = Object.keys(S.ans).length;
  const img = imgSrc(q);
  const optText = Array.isArray(q.o);
  const sub = q.sub.toUpperCase();
  root.innerHTML = `
  <div class="qhead row">
    <div><div class="small muted">${esc(S.title)}</div><b>Soal ${S.cur + 1} dari ${S.ids.length}</b> <span class="pill">${sub}</span>${q.buatan ? ' <span class="pill claude" title="Soal latihan tambahan yang ditulis Claude, bukan dari bank soal/tryout sumber">Buatan Claude</span>' : ''}</div>
    <span class="sp"></span>
    <span class="timer" id="qtimer" aria-label="${S.limit ? 'Sisa waktu' : 'Waktu berjalan'}">${S.limit ? fmtTime(remaining()) : fmtTime(elapsed())}</span>
  </div>
  <div class="qwrap">
    <section class="card" aria-live="polite">
      ${q.stem ? `<p class="qstem">${esc(q.stem)}</p>` : ''}
      ${img ? `<img class="qimg" src="${esc(img)}" alt="Gambar soal nomor ${S.cur + 1}">` : ''}
      ${optText ? q.o.map((t, i) => optBtn(q, i, esc(t), a, reveal)).join('')
                : `<p class="small muted">Pilih jawaban sesuai huruf pada gambar.</p><div class="optgrid">${[0,1,2,3,4].map(i => optBtn(q, i, '', a, reveal)).join('')}</div>`}
      ${reveal ? feedback(q, a) : ''}
      <div class="qnav">
        <button class="btn line" id="qprev" ${S.cur === 0 ? 'disabled' : ''}>‹ Sebelumnya</button>
        <button class="btn ${S.flag[S.cur] ? 'orange' : 'ghost'}" id="qflag" aria-pressed="${!!S.flag[S.cur]}">${S.flag[S.cur] ? '★ Ditandai ragu' : '☆ Tandai ragu-ragu'}</button>
        ${a !== undefined && !latihan ? '<button class="btn ghost" id="qclear">Hapus jawaban</button>' : ''}
        ${S.cur < S.ids.length - 1 ? '<button class="btn" id="qnext">Berikutnya ›</button>' : '<button class="btn teal" id="qfin">Selesai</button>'}
      </div>
    </section>
    <aside class="card">
      <div class="row"><b>Nomor soal</b><span class="sp"></span><span class="small muted">${nAns}/${S.ids.length} dijawab</span></div>
      <div class="nums" style="margin-top:8px">${S.ids.map((id, i) => {
        let c = ''; const ai = S.ans[i];
        if (latihan && ai !== undefined) { const qq = state.byId.get(id); c = scoreOf(qq, ai) >= 4 ? 'ok' : 'no'; }
        else if (ai !== undefined) c = 'ans';
        if (S.flag[i]) c += ' flag'; if (i === S.cur) c += ' cur';
        return `<button class="${c}" data-go="${i}" aria-label="Soal ${i + 1}">${i + 1}</button>`; }).join('')}</div>
      <div class="legend"><span><i style="background:#dfe9ff"></i>Dijawab</span><span><i style="background:#fff1d6"></i>Ragu-ragu</span>${latihan ? '<span><i style="background:#dff4e6"></i>Benar/skor ≥4</span><span><i style="background:#fbe1e1"></i>Salah/skor ≤3</span>' : ''}</div>
      <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
      <p class="small muted" style="margin:0 0 8px">Mode: <b>${latihan ? 'Latihan (pembahasan langsung)' : 'Ujian (pembahasan di akhir)'}</b>${S.limit ? ` · batas ${Math.round(S.limit / 60)} menit` : ''}</p>
      <div class="row"><button class="btn teal sm" id="qfin2">Selesai &amp; lihat hasil</button><button class="btn line sm" id="qquit">Keluar</button></div>
    </aside>
  </div>`;
  $$('.opt[data-i]', root).forEach(b => b.onclick = () => {
    if (latihan && S.ans[S.cur] !== undefined) return;
    S.ans[S.cur] = +b.dataset.i; persist(); draw(root);
  });
  $('#qprev', root).onclick = () => { if (S.cur > 0) { S.cur--; persist(); draw(root); toQuestion(root); } };
  const nx = $('#qnext', root); if (nx) nx.onclick = () => { S.cur++; persist(); draw(root); toQuestion(root); };
  const fn = $('#qfin', root); if (fn) fn.onclick = () => finish(false);
  $('#qfin2', root).onclick = () => finish(false);
  $('#qflag', root).onclick = () => { S.flag[S.cur] = !S.flag[S.cur]; if (!S.flag[S.cur]) delete S.flag[S.cur]; persist(); draw(root); };
  const cl = $('#qclear', root); if (cl) cl.onclick = () => { delete S.ans[S.cur]; persist(); draw(root); };
  $$('[data-go]', root).forEach(b => b.onclick = () => { S.cur = +b.dataset.go; persist(); draw(root); toQuestion(root); });
  $('#qquit', root).onclick = async () => {
    const v = await modal('Keluar dari latihan?', '<p>Jawaban disimpan di perangkat ini. Anda bisa melanjutkan dari Beranda, atau membuang sesi ini.</p>',
      [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Buang sesi', value: 'drop', cls: 'red' }, { label: 'Simpan & keluar', value: 'keep' }]);
    if (v === 'keep') { persist(); stopTimer(); location.hash = '#/'; }
    if (v === 'drop') { discardSession(); location.hash = '#/'; }
  };
}

// Setelah pindah soal, pastikan awal soal terlihat (penting di HP saat menekan nomor di bawah).
function toQuestion(root) {
  const h = root.querySelector('.qhead'); if (!h) return;
  if (h.getBoundingClientRect().top < 0) h.scrollIntoView({ block: 'start' });
}

function optBtn(q, i, text, a, reveal) {
  let c = 'opt'; let tail = '';
  if (reveal) {
    if (q.sub === 'tkp') { if (q.sc[i] === 5) c += ' best'; else if (i === a) c += ' wrong'; tail = `<span class="sc">skor ${q.sc[i]}</span>`; }
    else { if (i === q.key) c += ' best'; else if (i === a) c += ' wrong'; }
  } else if (i === a) c += ' sel';
  if (!text) c += ' letter';
  return `<button class="${c}" data-i="${i}" aria-pressed="${i === a}"><span class="L">${L(i)}</span>${text ? `<span>${text}</span>` : ''}${tail}</button>`;
}

export function feedback(q, a) {
  const s = scoreOf(q, a);
  const head = q.sub === 'tkp'
    ? `<b>Skor Anda: ${a === undefined ? 0 : s} dari 5.</b> Jawaban terbaik: ${L(q.sc.indexOf(5))}.`
    : `<b>${a === q.key ? 'Benar (+5).' : a === undefined ? 'Tidak dijawab (0).' : 'Kurang tepat (0).'}</b> Kunci: ${L(q.key)}.`;
  const kt = q.sub === 'tkp' && q.kt ? '<div class="small muted" style="margin-top:6px">Catatan: sumber hanya memberi satu jawaban terbaik (skor 5). Opsi lain diberi skor 1 oleh aplikasi, bukan dari sumber.</div>' : '';
  const tag = q.buatan ? ' · <span class="pill claude">Buatan Claude</span>' : q.srcType === 'materi' ? ' · dari materi belajar' : '';
  return `<div class="exp">${head}<br>${esc(q.exp)}${kt}<div class="src">Sumber: ${esc(q.src)}${tag}</div></div>`;
}

async function finish(timeUp) {
  if (!timeUp) {
    const kosong = S.ids.length - Object.keys(S.ans).length; const ragu = Object.keys(S.flag).length;
    const v = await modal('Selesaikan sekarang?', `<p>${kosong ? `<b>${kosong} soal belum dijawab</b> (bernilai 0). ` : 'Semua soal sudah dijawab. '}${ragu ? `${ragu} soal ditandai ragu-ragu.` : ''}</p>`,
      [{ label: 'Kembali', value: false, cls: 'ghost' }, { label: 'Selesai', value: true, cls: 'teal' }]);
    if (!v) return;
  }
  persist(); stopTimer();
  const rec = buildRecord(S);
  const ok = history.add(rec);
  if (!ok) toast('Penyimpanan penuh: hasil tidak tersimpan di riwayat.');
  session.clear(); S = null;
  if (timeUp) toast('Waktu habis. Jawaban otomatis dikumpulkan.');
  location.hash = '#/hasil/' + rec.id;
}

export function buildRecord(s) {
  const per = {}, byKisi = {};
  s.ids.forEach((id, i) => {
    const q = state.byId.get(id); if (!q) return;
    const sc = scoreOf(q, s.ans[i]);
    const p = per[q.sub] ||= { s: 0, max: 0, n: 0, benar: 0 };
    p.s += sc; p.max += 5; p.n++; if (q.sub === 'tkp' ? sc === 5 : sc === 5) p.benar++;
    const k = byKisi[q.kisi] ||= { s: 0, max: 0, n: 0 };
    k.s += sc; k.max += 5; k.n++;
  });
  return { id: s.id, date: Date.now(), title: s.title, kind: s.kind, ref: s.ref, mode: s.mode, ids: s.ids, ans: s.ans, flag: s.flag, dur: Math.round(s.used), limit: s.limit, per, byKisi };
}

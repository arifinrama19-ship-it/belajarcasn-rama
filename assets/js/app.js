// Titik masuk: memuat data lalu menjalankan router berbasis hash (cocok untuk GitHub Pages).
import { loadAll, state } from './data.js';
import { renderQuiz, stopTimer, hasSession } from './quiz.js';
import { viewHome, viewIndex, viewKisi, viewSimulasi, viewTryout, viewHasil, viewRiwayat, viewBank, viewNoBank, viewNotFound } from './views.js';
import { $, $$, toast } from './ui.js';

const root = $('#main');

function setNav(key) {
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === key));
  $('#nav').classList.remove('open'); $('#navtoggle').setAttribute('aria-expanded', 'false');
}

function route() {
  stopTimer();
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const [p0, p1] = parts;
  const needBank = ['kerjakan', 'simulasi', 'tryout', 'hasil'].includes(p0);
  window.scrollTo(0, 0);
  if (!state.bank && (needBank || !p0)) { setNav(p0 === 'bank' ? 'bank' : 'home'); return viewNoBank(root); }
  switch (p0) {
    case undefined: setNav('home'); return viewHome(root);
    case 'twk': case 'tkp': case 'tiu': setNav(p0); return p1 ? viewKisi(root, p0, p1) : viewIndex(root, p0);
    case 'simulasi': setNav('simulasi'); return viewSimulasi(root);
    case 'tryout': setNav('tryout'); return viewTryout(root);
    case 'kerjakan': setNav(''); if (!hasSession()) { location.hash = '#/'; return; } return renderQuiz(root);
    case 'hasil': setNav('riwayat'); return viewHasil(root, p1);
    case 'riwayat': setNav('riwayat'); return viewRiwayat(root);
    case 'bank': setNav('bank'); return viewBank(root);
    default: setNav(''); return viewNotFound(root);
  }
}

$('#navtoggle').addEventListener('click', () => {
  const n = $('#nav'); const open = !n.classList.contains('open');
  n.classList.toggle('open', open); $('#navtoggle').setAttribute('aria-expanded', String(open));
});

(async () => {
  try { await loadAll(); }
  catch (e) {
    root.innerHTML = `<div class="card"><h1>Gagal memuat data</h1><p>File <code>data/kisi.json</code> tidak bisa dibaca. Jika Anda membuka file langsung dari komputer (file://), jalankan lewat server lokal: <code>python -m http.server</code> lalu buka <code>http://localhost:8000</code>.</p><p class="small muted">${String(e && e.message || e)}</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
})();

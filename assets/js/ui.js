// Komponen antarmuka kecil: escape HTML, modal, toast, ilustrasi.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const L = i => 'ABCDE'[i];
export const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(d).padStart(2, '0'); };
export const fmtDate = t => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

let toastT;
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

// Modal pengganti confirm()/alert() (keduanya bisa diblokir di beberapa browser/iframe).
export function modal(title, bodyHtml, actions) {
  return new Promise(resolve => {
    const m = $('#modal'); $('#modal-t').textContent = title; $('#modal-b').innerHTML = bodyHtml;
    const a = $('#modal-a'); a.innerHTML = '';
    (actions || [{ label: 'Tutup', value: null, cls: 'ghost' }]).forEach(act => {
      const b = document.createElement('button'); b.className = 'btn ' + (act.cls || ''); b.textContent = act.label;
      b.onclick = () => { m.hidden = true; document.removeEventListener('keydown', onKey); resolve(act.value); };
      a.appendChild(b);
    });
    const onKey = e => { if (e.key === 'Escape') { m.hidden = true; document.removeEventListener('keydown', onKey); resolve(null); } };
    document.addEventListener('keydown', onKey);
    m.hidden = false; const first = a.querySelector('button:last-child'); if (first) first.focus();
  });
}

export const mascot = `<svg viewBox="0 0 200 220" role="img" aria-label="Ilustrasi peserta CPNS memegang daftar periksa">
<circle cx="90" cy="70" r="42" fill="#f6c99b"/><path d="M48 66a42 42 0 0 1 84 0z" fill="#2b2b2b"/>
<circle cx="76" cy="72" r="8" fill="#fff"/><circle cx="104" cy="72" r="8" fill="#fff"/><circle cx="77" cy="72" r="4" fill="#222"/><circle cx="105" cy="72" r="4" fill="#222"/>
<path d="M76 92q14 10 28 0" stroke="#b5452f" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="48" y="118" width="84" height="92" rx="18" fill="#2f6fde"/><path d="M82 118h16l-3 60-5 8-5-8z" fill="#d64545"/>
<circle cx="40" cy="160" r="12" fill="#f6c99b"/>
<rect x="128" y="112" width="62" height="80" rx="8" fill="#fff" stroke="#8a5a2b" stroke-width="6"/>
<path d="M138 132l6 6 10-12M138 152l6 6 10-12M138 172l6 6 10-12" stroke="#1f9d55" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M160 132h20M160 152h20M160 172h20" stroke="#9aa4b5" stroke-width="4" stroke-linecap="round"/></svg>`;

export function bar(p, cls = '') { return `<div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i class="${cls}" style="width:${Math.min(100, Math.max(0, p))}%"></i></div>`; }

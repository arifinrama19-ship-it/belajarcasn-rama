"""Periksa data/bank.json (atau file lain) sebelum dipakai.

Pemakaian:  python tools/validate_bank.py [path/bank.json]
Keluar dengan kode 1 bila ada kesalahan.
"""
import json, os, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'bank.json')
kisi = json.load(open(os.path.join(ROOT, 'data', 'kisi.json'), encoding='utf-8'))
valid_kisi = {sub: {k['id'] for k in kisi[sub]['kisi']} for sub in ('twk', 'tiu', 'tkp') if sub in kisi}
bank = json.load(open(path, encoding='utf-8'))
err, seen, stems = [], set(), {}
count = collections.Counter()
for i, q in enumerate(bank.get('items', []), 1):
    w = f"#{i} ({q.get('id')})"
    if not q.get('id'): err.append(f'{w}: id kosong'); continue
    if q['id'] in seen: err.append(f'{w}: id ganda')
    seen.add(q['id'])
    sub = q.get('sub')
    if sub not in ('tkp', 'tiu', 'twk'): err.append(f'{w}: sub tidak dikenal'); continue
    if sub in valid_kisi and q.get('kisi') not in valid_kisi[sub]: err.append(f"{w}: kisi '{q.get('kisi')}' tidak ada di kisi.json")
    if not (q.get('stem') or q.get('img') or q.get('imgData')): err.append(f'{w}: tanpa teks/gambar')
    if q.get('img') and not q.get('imgData') and not os.path.exists(os.path.join(os.path.dirname(path), q['img'])):
        err.append(f"{w}: gambar {q['img']} tidak ditemukan")
    if q.get('o') is not None and (not isinstance(q['o'], list) or len(q['o']) != 5): err.append(f'{w}: opsi harus 5')
    if sub == 'tkp':
        sc = q.get('sc')
        if not (isinstance(sc, list) and len(sc) == 5 and all(isinstance(s, int) and 1 <= s <= 5 for s in sc)): err.append(f'{w}: skor TKP harus 5 angka 1-5')
    elif not (isinstance(q.get('key'), int) and 0 <= q['key'] <= 4): err.append(f'{w}: kunci harus angka 0-4')
    if not q.get('exp'): err.append(f'{w}: pembahasan kosong')
    if not q.get('src'): err.append(f'{w}: sumber (src) kosong')
    if q.get('srcType') not in ('bank', 'materi', 'claude'): err.append(f"{w}: srcType harus bank, materi, atau claude")
    if (q.get('srcType') == 'claude') != (q.get('buatan') == 'claude'): err.append(f"{w}: soal buatan Claude wajib srcType 'claude' dan buatan 'claude'")
    st = ' '.join(((q.get('stem') or '') + ' | ' + ' | '.join(q.get('o') or [])).lower().split())
    if st and len(st) > 40 and not q.get('img'):
        if st in stems: err.append(f"{w}: teks soal dan opsi sama dengan {stems[st]} (duplikat?)")
        stems[st] = q['id']
    count[(sub, q.get('kisi'))] += 1
for t in bank.get('tryouts', []):
    miss = [i for i in t.get('ids', []) if i not in seen]
    if miss: err.append(f"tryout {t.get('id')}: {len(miss)} id soal tidak ada di items")
print(f"{path}: {len(seen)} soal, {sum(1 for q in bank['items'] if q.get('buatan'))} buatan Claude, {len(bank.get('tryouts', []))} tryout sumber")
for (s, k), n in sorted(count.items()): print(f'  {s:4} {k:14} {n}')
if err:
    print(f'\n{len(err)} masalah:'); [print('  -', e) for e in err]; sys.exit(1)
print('OK, tidak ada masalah.')

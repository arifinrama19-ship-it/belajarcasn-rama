"""Gabungkan bank.json + semua gambar menjadi satu file (gambar jadi base64).

File hasil bisa diimpor lewat menu "Bank soal" di aplikasi, jadi soal tidak
perlu ikut di repo publik.
Pemakaian:  python tools/bundle_bank.py [masuk.json] [keluar.json]
"""
import base64, json, os, sys, mimetypes

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'bank.json')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'bank-bundle.json')
bank = json.load(open(src, encoding='utf-8'))
n = 0
for q in bank['items']:
    if q.get('img') and not q.get('imgData'):
        p = os.path.join(os.path.dirname(src), q['img'])
        mime = mimetypes.guess_type(p)[0] or 'image/png'
        q['imgData'] = f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
        del q['img']; n += 1
json.dump(bank, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{out}: {len(bank["items"])} soal, {n} gambar disematkan, {os.path.getsize(out)//1024} KB')

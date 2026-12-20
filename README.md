# Belajar SKD: bank soal dan platform latihan TKP & TIU

Aplikasi web statis untuk belajar SKD CPNS: materi per kisi-kisi resmi, paket latihan per kisi dengan pembahasan, simulasi sesuai komposisi resmi, evaluasi hasil, dan riwayat. Tidak perlu server atau database: cukup HTML, CSS, dan JavaScript, jadi bisa dipasang di GitHub Pages.

## Aturan ujian yang dipakai

Sumber: **Keputusan MenPANRB No. 674 Tahun 2026** (ditetapkan 20 November 2026), https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf

| Subtes | Soal | Penilaian | Maks | Ambang |
|---|---|---|---|---|
| TWK | 30 | benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | tiap opsi 1–5, kosong 0 | 225 | 166 |

Total 110 soal dalam 100 menit. Kisi-kisi TIU (verbal: silogisme, penalaran induktif, analitis; numerik: berhitung, deret angka, perbandingan kuantitatif, soal cerita; figural: serial, analogi, penalaran matriks) dan 6 aspek TKP (pelayanan publik, jejaring kerja, sosial budaya, teknologi informasi dan komunikasi, profesionalisme, anti radikalisme) mengikuti lampiran Kepmen tersebut.

Kepmen **tidak** mengatur jumlah soal per sub-kisi. Pembagian di simulasi (lihat `KOMPOSISI` di `assets/js/data.js`) adalah perkiraan dan ditandai begitu di aplikasi.

## Fitur

- Beranda: dashboard progres, alur belajar 8 langkah, progres per kisi, tombol lanjutkan sesi.
- TKP dan TIU: daftar kisi, halaman pendalaman (tujuan resmi, materi inti, strategi), paket latihan 10 soal per kisi.
- Mode **Latihan** (pembahasan langsung setelah menjawab) dan **Mode ujian** (timer ±54,5 detik per soal, pembahasan di akhir).
- Navigasi nomor soal, tanda ragu-ragu, hapus jawaban, sesi tersimpan otomatis (bisa dilanjutkan setelah halaman ditutup).
- Simulasi: SKD lengkap 110 soal / 100 menit, TIU 35, TKP 45.
- Hasil: skor per subtes vs ambang, total SKD, evaluasi per kisi (terlemah di atas), pembahasan dengan filter salah / ragu / kosong, alasan tiap opsi.
- Riwayat: daftar semua latihan, ekspor/impor JSON, hapus.
- Bank soal: jumlah per kisi dan status kelengkapan, impor bank dari file.
- Responsif untuk HP, tablet, desktop. Tanpa library luar, tanpa pelacak.

## Struktur folder

```
index.html                 kerangka halaman
assets/css/style.css       tampilan
assets/js/app.js           router (#/...) dan start aplikasi
assets/js/data.js          memuat kisi & bank, validasi, paket, simulasi
assets/js/quiz.js          mesin latihan (timer, jawaban, penilaian)
assets/js/views.js         semua halaman
assets/js/store.js         penyimpanan (localStorage + IndexedDB)
assets/js/ui.js            komponen kecil (modal, toast, ilustrasi)
assets/img/favicon.svg
data/kisi.json             kisi-kisi, materi, strategi per kisi
data/bank.json             bank soal (tidak ikut repo publik, lihat di bawah)
data/img/                  gambar soal figural (tidak ikut repo publik)
tools/validate_bank.py     cek format bank soal
tools/bundle_bank.py       gabungkan bank + gambar jadi satu file untuk diimpor
tools/build_kisi.py        sumber pembuat data/kisi.json
.github/workflows/pages.yml  deploy otomatis ke GitHub Pages
```

## Menjalankan di komputer

Butuh Python 3 (atau server statis apa saja). Modul JavaScript tidak jalan bila `index.html` dibuka langsung sebagai file.

```bash
cd folder-aplikasi
python -m http.server 8000
# buka http://localhost:8000
```

## Bank soal: dari mana dan bagaimana dimuat

Urutan pemuatan: (1) bank yang pernah diimpor di perangkat itu (IndexedDB), (2) `data/bank.json` di situs, (3) bila tidak ada keduanya, halaman meminta impor. Materi kisi-kisi tetap bisa dibaca tanpa bank.

Soal berasal dari ebook, tryout, dan latihan milik pemilik situs, yang punya hak cipta penerbitnya. Karena itu `.gitignore` bawaan **tidak** memasukkan `data/bank.json` dan `data/img/` ke repo. Cara pakai di situs publik:

1. Di komputer: `python tools/bundle_bank.py` → menghasilkan `bank-bundle.json` (gambar sudah di dalamnya).
2. Simpan file itu di tempat pribadi (Google Drive, HP).
3. Buka situs, menu **Bank soal → Pilih file**, pilih `bank-bundle.json`. Cukup sekali per perangkat/browser.

Jika repo dibuat **privat** dan hosting-nya bisa dari repo privat (misalnya Netlify atau Cloudflare Pages), hapus baris bank dari `.gitignore` supaya soal langsung ikut ter-deploy.

### Format soal (`data/bank.json`)

```json
{ "version": "2026.12.20", "items": [
  { "id": "tkp1-5", "sub": "tkp", "kisi": "pelayanan",
    "stem": "Teks soal", "o": ["A", "B", "C", "D", "E"],
    "sc": [3, 5, 1, 2, 4],
    "exp": "Pembahasan: alasan tiap opsi", "src": "Nama sumber · nomor", "srcType": "bank" },
  { "id": "tiu1-10", "sub": "tiu", "kisi": "deret",
    "stem": "...", "o": ["...", "...", "...", "...", "..."], "key": 2,
    "exp": "Langkah penyelesaian", "src": "...", "srcType": "bank" },
  { "id": "fig-hb09", "sub": "tiu", "kisi": "serial", "stem": "...", "img": "img/hb09.png", "key": 4, "exp": "...", "src": "..." }
]}
```

- `sub`: `tkp`, `tiu`, atau `twk`. `kisi`: id dari `data/kisi.json`.
- TKP memakai `sc` (5 angka 1–5, urut A–E). TIU/TWK memakai `key` (0 = A … 4 = E).
- Soal bergambar boleh tanpa `o`; opsi A–E ada di gambar.
- `srcType`: `bank` (soal dari bank soal) atau `materi` (dari modul materi).

Menambah soal: tambahkan objek ke `items`, lalu jalankan `python tools/validate_bank.py`. Paket dibentuk otomatis per 10 soal; sisa kurang dari 5 soal hanya dipakai di simulasi.

## Isi bank saat ini (versi 2026.12.20)

| TKP | Soal | | TIU | Soal |
|---|---|---|---|---|
| Pelayanan publik | 20 | | Silogisme | 53 |
| Jejaring kerja | 20 | | Penalaran induktif | **0 (perlu dilengkapi)** |
| Sosial budaya | 20 | | Analitis | 19 |
| Adaptasi TIK | 20 | | Berhitung | 10 |
| Profesionalisme | 20 | | Deret angka | 26 |
| Anti radikalisme | 19 (kurang 1) | | Perbandingan kuantitatif | 12 |
| | | | Soal cerita | 37 |
| | | | Serial gambar | 21 |
| | | | Analogi gambar | **5 (perlu dilengkapi)** |
| | | | Penalaran matriks | **2 (perlu dilengkapi)** |

TWK: 90 soal, hanya untuk simulasi (TWK tidak didalami di modul ini).

**Perlu dilengkapi** dari sumber tepercaya: penalaran induktif, analogi gambar, penalaran matriks, tambahan berhitung, perbandingan, analitis, dan 1 soal anti radikalisme. Aplikasi tidak mengarang soal untuk mengisi kekurangan ini.

**Soal yang sengaja tidak dimasukkan** karena kunci di sumber salah, meragukan, bertentangan dengan materi, atau teks terpotong: TIU tiu1-22, tiu1-24, tiu1-69, tiu1-71, tiu2-33, tiu2-48, tiu70-44; TKP tkp1-73, tkp2-6, tkp2-35, tkp2-42, dan tkp1-87 (duplikat). Soal buatan AI (perbandingan "Buatan Claude", matriks mx01–mx06) juga tidak dimasukkan.

**Pembahasan:** sebagian pembahasan TKP dan TIU ditulis ulang oleh Claude karena sumber hanya memberi kunci/skor. Skor dan kunci tetap mengikuti sumber, dan setiap angka skor di pembahasan sudah dicek cocok dengan tabel skor sumber.

## Deploy ke GitHub Pages

1. Buat repo baru di GitHub, lalu unggah isi folder ini (tanpa `data/bank.json` dan `data/img/` bila repo publik):
   ```bash
   git init && git add . && git commit -m "Platform belajar SKD"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` berjalan otomatis setiap push ke `main`. Alamat situs muncul di tab **Actions** dan di Settings → Pages (`https://USERNAME.github.io/NAMA-REPO/`).
4. Buka situs, impor `bank-bundle.json` di menu Bank soal.

Catatan: GitHub Pages dari repo **privat** hanya tersedia di paket berbayar (Pro/Team/Enterprise). Semua jalur file di aplikasi relatif, jadi situs juga jalan di sub-folder dan di Netlify/Cloudflare Pages tanpa pengaturan tambahan.

## Data di perangkat

Riwayat, sesi berjalan, dan progres disimpan di `localStorage` (`skd.history.v1`, `skd.session.v1`, `skd.visited.v1`); bank impor di IndexedDB `skd-bank`. Tidak ada data yang dikirim ke server. Gunakan Ekspor riwayat untuk pindah perangkat.

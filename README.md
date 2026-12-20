# Belajar SKD: bank soal dan platform latihan TWK, TIU & TKP

Aplikasi web statis untuk belajar SKD CPNS: materi per kisi-kisi resmi untuk TWK, TIU, dan TKP, paket latihan per kisi dengan pembahasan, tryout paket tetap, simulasi acak sesuai komposisi resmi, evaluasi hasil, dan riwayat. Tidak perlu server atau database: cukup HTML, CSS, dan JavaScript, jadi bisa dipasang di GitHub Pages.

## Aturan ujian yang dipakai

Sumber: **Keputusan MenPANRB No. 674 Tahun 2026** (ditetapkan 20 November 2026), https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf

| Subtes | Soal | Penilaian | Maks | Ambang |
|---|---|---|---|---|
| TWK | 30 | benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | tiap opsi 1–5, kosong 0 | 225 | 166 |

Total 110 soal dalam 100 menit. Kisi-kisi TWK (nasionalisme, integritas, bela negara, empat konsensus kebangsaan, Bahasa Indonesia), kisi-kisi TIU (verbal: silogisme, penalaran induktif, analitis; numerik: berhitung, deret angka, perbandingan kuantitatif, soal cerita; figural: serial, analogi, penalaran matriks) dan 6 aspek TKP (pelayanan publik, jejaring kerja, sosial budaya, teknologi informasi dan komunikasi, profesionalisme, anti radikalisme) mengikuti lampiran Kepmen tersebut.

Kepmen **tidak** mengatur jumlah soal per sub-kisi. Pembagian di simulasi (lihat `KOMPOSISI` di `assets/js/data.js`) adalah perkiraan dan ditandai begitu di aplikasi.

## Fitur

- Beranda: dashboard progres, alur belajar 8 langkah, progres per kisi, tombol lanjutkan sesi.
- TWK, TIU, dan TKP: daftar kisi, halaman pendalaman (tujuan resmi, materi inti, strategi), paket latihan 10 soal per kisi.
- Mode **Latihan** (pembahasan langsung setelah menjawab) dan **Mode ujian** (timer ±54,5 detik per soal, pembahasan di akhir).
- Navigasi nomor soal, tanda ragu-ragu, hapus jawaban, sesi tersimpan otomatis (bisa dilanjutkan setelah halaman ditutup).
- Tryout: 5 paket tetap 110 soal / 100 menit (urutan TWK → TIU → TKP). Soal tiap paket selalu sama selama bank tidak berubah, jadi nilai bisa dibandingkan; ada tabel dan grafik perkembangan nilai.
- Simulasi: soal acak setiap kali, SKD lengkap 110 soal / 100 menit, atau TWK 30, TIU 35, TKP 45 saja.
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
data/bank.json             bank soal (ikut repo, langsung ter-deploy)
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

Urutan pemuatan: `data/bank.json` di situs dipakai lebih dulu. Bank yang diimpor di satu perangkat (IndexedDB) hanya dipakai bila versinya lebih baru dari bank situs. Materi kisi-kisi tetap bisa dibaca tanpa bank.

Sejak 20 Des 2026 `data/bank.json` dan `data/img/` **ikut disimpan di repo** (pilihan pemilik), jadi tidak perlu impor file di tiap perangkat. Catatan: soal yang berasal dari ebook/tryout berhak cipta penerbitnya, dan repo ini publik.

### Menambah atau mengubah soal (tanpa unggah ulang)

Lewat GitHub di browser:
1. Buka `data/bank.json` di repo, klik ikon pensil (Edit).
2. Tambahkan objek soal baru ke dalam `items` (contoh format di bawah). Gunakan `id` yang belum dipakai.
3. Naikkan `version` di bagian atas (misal `2026.12.21`), supaya perangkat yang pernah impor bank lama ikut memakai bank baru.
4. Klik **Commit changes**. Workflow memeriksa format bank, lalu situs ter-update dalam 1–2 menit (lihat tab **Actions**; tanda merah berarti format salah, situs lama tetap jalan).

Lewat komputer: edit `data/bank.json`, jalankan `python tools/validate_bank.py`, lalu `git commit` dan `git push`.

Soal bergambar: unggah gambar ke `data/img/`, lalu isi `"img": "data/img/nama.png"` pada soal.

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
- `srcType`: `bank` (dari bank soal), `materi` (dari modul materi), atau `claude` (buatan Claude; wajib juga `"buatan": "claude"`).
- `tryouts` (opsional di tingkat atas): daftar `{{id, nama, sumber, ids}}` untuk paket tryout tetap.

Menambah soal: tambahkan objek ke `items`, lalu jalankan `python tools/validate_bank.py`. Paket dibentuk otomatis per 10 soal; sisa kurang dari 5 soal hanya dipakai di simulasi.

## Isi bank saat ini (versi 2026.12.20c, 3168 soal)

**TWK**

| Kisi | Soal | Buatan Claude |
|---|---|---|
| Nasionalisme | 290 | 50 |
| Integritas | 76 | 6 |
| Bela negara | 162 | 48 |
| Empat konsensus kebangsaan | 615 | 6 |
| Bahasa Indonesia | 147 | 6 |

**TIU**

| Kisi | Soal | Buatan Claude |
|---|---|---|
| Silogisme | 107 | 10 |
| Penalaran induktif | 200 | 28 |
| Analitis | 165 | 1 |
| Berhitung | 112 | 0 |
| Deret angka | 86 | 0 |
| Perbandingan kuantitatif | 32 | 18 |
| Soal cerita | 136 | 12 |
| Serial gambar | 21 | 0 |
| Analogi gambar | 5 | 0 |
| Penalaran matriks | 8 | 6 |
| Sinonim & antonim | 128 | 26 |

**TKP**

| Kisi | Soal | Buatan Claude |
|---|---|---|
| Pelayanan publik | 90 | 31 |
| Jejaring kerja | 269 | 8 |
| Sosial budaya | 75 | 0 |
| Adaptasi TIK | 87 | 8 |
| Profesionalisme | 310 | 26 |
| Anti radikalisme | 47 | 22 |

**Asal soal.** Soal diambil dari semua file latihan/tryout di folder pemilik (ebook, tryout, bank soal, latihan TKP Day, soal TIU Atma, simulasi tryout 3–10, dan lainnya). Soal TKP yang hanya punya satu jawaban terbaik di sumber ditandai `kt: 1`: jawaban terbaik bernilai 5, opsi lain diberi skor 1 oleh aplikasi (bukan dari sumber). Kisi tiap soal hasil ekstraksi otomatis dipilah Claude berdasarkan isinya (`kisiBy: "claude"`).

**Soal buatan Claude (312).** Ditandai `srcType: "claude"` dan `buatan: "claude"`, tampil dengan label ungu "Buatan Claude" di soal, pembahasan, paket, dan halaman Bank soal. Isinya: latihan TKP Pelayanan Publik 90, TIU Verbal 90, TWK Sejarah & Bela Negara 90, 30 HOTS TWK, soal perbandingan senilai/berbalik nilai, matriks mx01–mx06, serta soal tambahan (perbandingan kuantitatif dan anti radikalisme). Soal ini dipakai di simulasi/tryout hanya bila soal bersumber di kisi itu tidak cukup.

**Tryout sumber.** `tryouts` di `bank.json` berisi paket asli (Simulasi Tryout 3, 4, 5, 6, 7, 9, 10) dengan urutan soal sesuai sumber. Soal bergambar atau terpotong di sumber tidak ikut, jadi sebagian paket kurang dari 110 soal.

**Belum bisa diambil.** File Al Faiz (LATSOL PW SKD24, 45 file) terkunci kata sandi. File hasil pindai (scan) diproses OCR, tetapi sebagian besar tidak punya kunci jawaban yang terbaca (kunci hanya berupa tanda warna), jadi hanya soal dengan kunci terbaca yang masuk. Soal bergambar di PDF belum diekstrak.

**Soal yang sengaja tidak dimasukkan** karena kunci di sumber salah, meragukan, bertentangan dengan materi, atau teks terpotong: TIU tiu1-22, tiu1-24, tiu1-69, tiu1-71, tiu2-33, tiu2-48, tiu70-44; TKP tkp1-73, tkp2-6, tkp2-35, tkp2-42, dan tkp1-87 (duplikat). Soal hasil ekstraksi yang pembahasannya bertentangan dengan kuncinya juga dibuang.

**Pembahasan:** sebagian pembahasan ditulis ulang oleh Claude karena sumber hanya memberi kunci/skor.

## Deploy ke GitHub Pages

1. Buat repo baru di GitHub, lalu unggah isi folder ini:
   ```bash
   git init && git add . && git commit -m "Platform belajar SKD"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` berjalan otomatis setiap push ke `main`. Alamat situs muncul di tab **Actions** dan di Settings → Pages (`https://USERNAME.github.io/NAMA-REPO/`).
4. Bank soal di `data/bank.json` langsung terpakai. Impor `bank-bundle.json` lewat menu Bank soal hanya perlu bila ingin mencoba bank lain di satu perangkat.

Catatan: GitHub Pages dari repo **privat** hanya tersedia di paket berbayar (Pro/Team/Enterprise). Semua jalur file di aplikasi relatif, jadi situs juga jalan di sub-folder dan di Netlify/Cloudflare Pages tanpa pengaturan tambahan.

## Data di perangkat

Riwayat, sesi berjalan, dan progres disimpan di `localStorage` (`skd.history.v1`, `skd.session.v1`, `skd.visited.v1`); bank impor di IndexedDB `skd-bank`. Tidak ada data yang dikirim ke server. Gunakan Ekspor riwayat untuk pindah perangkat.

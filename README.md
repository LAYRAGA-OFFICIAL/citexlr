<p align="center">
  <img src="assets/logo.png" alt="Logo CITEXLR" width="150" />
</p>

<h1 align="center">CITEXLR — Manajemen Sitasi & Daftar Pustaka Super Ringan</h1>

<p align="center">
  <strong>Aplikasi desktop manajemen sitasi, referensi ilmiah, dan audit daftar pustaka Microsoft Word yang super ringan, cepat, 100% lokal, dan open-source.</strong><br/>
  Dikembangkan oleh <a href="https://github.com/LAYRAGA-OFFICIAL"><strong>LAYRAGA OFFICIAL</strong></a> • Dibangun dengan <strong>Tauri v2 + Rust + WebView2</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-v0.4.0-blue?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/stack-Tauri%20v2%20%7C%20Rust-orange?style=flat-square" alt="Stack" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License" />
</p>

---

## Apa Itu CITEXLR?

**CITEXLR** (*Cite + eXtended + LR*) adalah aplikasi pengelola sitasi dan daftar pustaka desktop yang dirancang untuk mahasiswa, peneliti, dan penulis laporan akademik yang menginginkan alternatif **super ringan** dibanding Mendeley atau Zotero—**tanpa wajib akun, tanpa cloud berbayar, dan tetap terhubung rapi dengan Microsoft Word**.

Semua data tersimpan **100% lokal** di perangkat Anda, sehingga pencarian dan penyusunan daftar pustaka berjalan instan bahkan di laptop berspesifikasi ringan (RAM 4 GB).

## Fitur Utama

- **Tarik Metadata Otomatis Multi-ID:** cukup tempel **DOI** (Crossref API), **arXiv ID** (mis. `2312.10997`), atau **ISBN** buku (OpenLibrary API) → judul, penulis, jurnal/penerbit, volume, nomor, halaman, dan tahun langsung terisi otomatis.
- **Integrasi Penuh Microsoft Word:**
  - **⚡ Kirim ke Word (1-Klik):** sinkronisasi langsung ke `%APPDATA%\Microsoft\Bibliography\Sources.xml` (otomatis membuat cadangan `Sources_backup_CITEXLR.xml`).
  - **Salin ke Word (Rich Text):** menyalin daftar pustaka lengkap dengan **cetak miring (*italic*)** dan *hanging indent* 0.5 inci sehingga tinggal `Ctrl+V` di Word.
  - **Export `.doc` & `Sources.xml`:** unduh file daftar pustaka siap cetak atau XML sumber bawaan Microsoft Word.
- **Audit Sitasi File `.docx` Langsung:** pilih file laporan Word (`.docx`) tanpa copy-paste → CITEXLR otomatis mendeteksi referensi yang **sudah dikutip**, yang **belum terdeteksi**, memperingatkan jika ada campuran **`et al.`** dan **`dkk.`**, serta menyediakan tombol ekspor **daftar pustaka khusus yang dipakai saja**.
- **Format Sitasi Lengkap & Akurat:**
  - Mendukung **APA 7**, **IEEE**, dan **Harvard**.
  - Pilihan konsisten **`et al.`** atau **`dkk.`** untuk 3+ penulis.
  - Format **2 penulis** otomatis akurat (`Dewa & Azizah, 2024` — bukan `Dewa dkk.`).
  - Deteksi otomatis **Penulis Instansi / Corporate Author** (`<b:Corporate>` di Word) agar nama lembaga tidak terbalik.
  - Tombol salin **Sitasi Parentetik** `(Aji et al., 2025)` dan **Sitasi Naratif** `Aji et al. (2025)`.
- **Manajemen Koleksi & Produktivitas:**
  - Buat dan hapus koleksi per bab/proyek (referensi baru dari *Tarik Otomatis*, *+ Tambah*, maupun *Import* otomatis masuk ke koleksi yang sedang aktif).
  - Status baca (`Belum Dibaca` / `Sedang Dibaca` / `Selesai`), Favorit (★), Tag, Catatan kutipan, dan **Bersihkan Duplikat**.
  - **Import / Export Universal:** `.json`, `.bib` (BibTeX), dan `.ris` (Zotero/Mendeley).
  - Mode **Gelap / Terang** (`◐`), pengurutan (`A–Z`, Tahun Terbaru/Terlama, Tipe), dan shortcut **`Ctrl+K`** (cari) / **`Ctrl+N`** (tambah).

## Cara Instalasi (Windows)

1. Buka halaman **[Releases](https://github.com/LAYRAGA-OFFICIAL/citexlr/releases)** pada repositori ini.
2. Unduh salah satu file berikut:
   - **`CITEXLR_0.4.0_x64-setup.exe`** — installer resmi Windows (muncul di Start Menu & Desktop).
   - **`citexlr-portable.exe`** — versi portabel, langsung jalankan tanpa instalasi.
3. Buka aplikasi **CITEXLR** dan siap digunakan.

> **Catatan:** CITEXLR menggunakan **Microsoft Edge WebView2 Runtime** (sudah terpasang secara bawaan di Windows 10/11 modern).

## Cara Penggunaan Cepat

### 1. Membuat Koleksi
Klik tombol **`+`** di samping menu **KOLEKSI** (panel kiri), beri nama misalnya `Bab 1 & 2` atau `Bab 3`. Koleksi yang baru dibuat langsung aktif otomatis.

### 2. Menambahkan Referensi
- **Otomatis (Paling Cepat):** tempel **DOI** (contoh: `10.1145/3703155`), **arXiv ID** (`2312.10997`), atau **ISBN** (`978-1-098-16630-4`) pada kotak atas → klik **`Tarik Otomatis`**. Referensi otomatis masuk ke koleksi yang sedang aktif.
  > *Catatan:* Tempel kode **DOI**, bukan URL halaman web jurnal (OJS). Jika jurnal tidak memiliki DOI, unduh file `.ris`/`.bib` dari tombol *Citation* jurnal tersebut lalu gunakan menu **Import**.
- **Manual:** klik **`+ Tambah`** (atau tekan **`Ctrl+N`**). Untuk penulis lebih dari satu, pisahkan dengan titik koma (`;`) dengan format `Belakang, Depan`. Centang **`Instansi`** jika penulis berupa lembaga/pemerintah.
- **Import Massal:** klik **`Import (.json / .bib / .ris)`** di kiri bawah untuk mengimpor referensi dari backup CITEXLR, Zotero, atau Mendeley.

### 3. Menggunakan di Microsoft Word
- **Cara Paling Cepat (Tempel Langsung):** klik **`Salin ke Word`** → buka halaman *DAFTAR PUSTAKA* di Microsoft Word → tekan **`Ctrl+V`**. Urutan abjad, cetak miring, dan *hanging indent* langsung rapi.
- **Cara Otomatis Bawaan Word:** klik **`⚡ Kirim ke Word (1-Klik)`** → tutup lalu buka ulang Microsoft Word → buka tab **References → Manage Sources** → semua sumber sudah siap dipakai.

### 4. Audit Sitasi Sebelum Mengumpulkan Laporan
1. Klik **`🔍 Audit Sitasi (.docx / Teks)`** di panel kiri bawah.
2. Klik **`Pilih File Word (.docx)`** lalu pilih file laporan Anda.
3. Klik **`Jalankan Audit`** untuk melihat:
   - Daftar referensi yang **sudah dikutip** di naskah.
   - Daftar referensi yang **belum terdeteksi**.
   - Peringatan jika masih ada campuran **`et al.`** dan **`dkk.`**.
4. Klik **`Salin Daftar Pustaka yg Dipakai Saja`** atau **`Export .doc yg Dipakai Saja`**.

### 5. Backup Data
Semua referensi tersimpan lokal di perangkat Anda. Klik tombol **`.json`** secara berkala untuk menyimpan file cadangan.

## Pintasan Keyboard

| Pintasan | Fungsi |
|---|---|
| `Ctrl + K` | Fokus ke kotak pencarian |
| `Ctrl + N` | Buka form tambah referensi baru |
| `Enter` (di bar DOI) | Jalankan **Tarik Otomatis** |

## Catatan Perubahan `v0.2.1`
- **Perbaikan bug koleksi:** *Tarik Otomatis*, *+ Tambah*, dan *Import* kini otomatis menyimpan referensi ke **koleksi yang sedang aktif** (sebelumnya *hardcode* ke `Bab I & II`).
- **Fitur hapus koleksi (`×`)** dengan konfirmasi aman (referensi tetap tersimpan di *Semua Referensi*).
- **Perbaikan tampilan modal Audit Sitasi:** kotak teks kini melebar penuh `100%` dan responsif.
- **Peningkatan parser BibTeX (`.bib`)** agar lebih tahan terhadap tanda kurung kurawal bertingkat.
- **Perbaikan tag XML Word** untuk prosiding (`<b:ConferenceName>`) dan menghilangkan tag XML kosong.
- **Auto-register koleksi saat Import `.json`** dan pesan error yang lebih jelas saat `Sources.xml` sedang dikunci oleh Microsoft Word.

## Build Otomatis via GitHub Actions

Repositori ini sudah dilengkapi workflow `.github/workflows/build.yml`. Setiap kali Anda melakukan push tag versi (misalnya `v0.2.1`), GitHub Actions otomatis membangun installer `*-setup.exe` dan `citexlr-portable.exe` untuk Windows lalu mempublikasikannya ke tab **Releases**.

```cmd
git add .
git commit -m "fix: release CITEXLR v0.2.1"
git push origin main
git tag v0.2.1
git push origin v0.2.1
```

## Teknologi
- **Tauri v2** + **Rust** (Backend native & sinkronisasi file Word)
- **WebView2** (Renderer super ringan di Windows)
- **HTML, CSS, Vanilla JavaScript** (Tanpa bundler berat, instan & hemat RAM)
- **Crossref API, arXiv API, & OpenLibrary API**

## Lisensi
Didistribusikan di bawah lisensi **MIT License**. Hak cipta © 2026 **[LAYRAGA OFFICIAL](https://github.com/LAYRAGA-OFFICIAL)**.


## Changelog

### `v0.4.0`
- **Word Taskpane Add-in Lokal (`word-addin/`):** terhubung ke bridge Rust `http://127.0.0.1:47821` tanpa dependensi eksternal baru.
- **Riset Online Gratis (OpenAlex API):** cari paper pendukung & klik **+ Tambah** langsung ke koleksi aktif.
- **Detektor Klaim Tanpa Sitasi & Audit DOI / Retraction (Crossref):** tandai klaim angka tanpa sumber, referensi >5 tahun, DOI error, dan paper *retracted*.
- **AI Gratis Hub (Auto-Failover `429`):** mendukung OpenRouter (`openrouter/free`), Google Gemini API (AI Studio), Groq, dan Mistral Free.

### `v0.3.0`
- **Tarik Metadata URL OJS** (`<meta name="citation_*">`) lewat Rust `fetch_url_text` (bebas CORS).
- **Ekspor Daftar Pustaka `.docx` Asli** (Times New Roman 12pt, rata kiri, *hanging indent* 0.5 inci, pilihan spasi 1.0–2.0).
- **Standarisasi `dkk. ↔ et al.`** cepat untuk teks laporan/skripsi.
- **Indeks & Pencari Kutipan PDF Lokal + Nomor Halaman** (`(Penulis, Tahun, hlm. X)`).
- Membawa penuh **logo maskot burung hantu *full-bleed*** (`assets/`, `src/assets/`, `src-tauri/icons/`).

### `v0.2.2`
- **Logo Maskot Burung Hantu Resmi LAYRAGA OFFICIAL:** ikon transparan *full-bleed* (tanpa bingkai/kotak/bayangan) kini diterapkan penuh di sidebar aplikasi, favicon, taskbar Windows, shortcut Desktop, installer NSIS (`icon.ico` multi-resolusi 16–256px), dan header `README.md` GitHub.
- Sinkronisasi penuh versi aplikasi **`v0.2.2`** di `index.html`, `tauri.conf.json`, `Cargo.toml`, dan `README.md`.

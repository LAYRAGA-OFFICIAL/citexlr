# CITEXLR v0.2.0

Aplikasi manajemen sitasi dan daftar pustaka desktop **super ringan** (Tauri v2 + Rust + WebView2, seri **LR**) dengan dukungan penuh **Microsoft Word**.

## Yang Baru di v0.2.0
- **⚡ Kirim ke Word (1-Klik):** sinkronisasi langsung ke `%APPDATA%\Microsoft\Bibliography\Sources.xml` (otomatis membuat cadangan `Sources_backup_CITEXLR.xml`).
- **Perbaikan `<b:Corporate>` otomatis:** instansi seperti *Kemantren Tegalrejo* & *Pemerintah Kota Yogyakarta* tidak pernah terbalik lagi di Word.
- **Format 2 penulis akurat:** *Dewa & Azizah (2024)* tidak lagi tampil `Dewa dkk. (2024)`.
- **Salin HTML/Rich Text ke Word:** cetak miring (*italic*) nama jurnal, volume, dan buku ikut terbawa saat ditempel ke Word.
- **Tarik Otomatis Multi-ID:** mendukung **DOI** (Crossref), **arXiv ID**, dan **ISBN** (OpenLibrary).
- **Import Universal:** mendukung **`.json`**, **`.bib` (BibTeX)**, dan **`.ris` (Zotero/Mendeley)**.
- **Audit File `.docx` Langsung:** pilih file Word laporan Anda untuk mendeteksi sitasi yang dipakai, belum terpakai, dan campuran `et al.` / `dkk.`, lalu salin/ekspor daftar pustaka khusus yang terpakai saja.
- **Fitur Produktivitas:** Mode Gelap/Terang, Status Baca, Sitasi Parentetik & Naratif, Bersihkan Duplikat, dan shortcut `Ctrl+K` / `Ctrl+N`.

## Update di GitHub & Build `.exe`
Timpa isi folder proyek Anda dengan isi ZIP ini, lalu jalankan:
```cmd
git add .
git commit -m "feat: release CITEXLR v0.2.0"
git push origin main
git tag v0.2.0
git push origin v0.2.0
```
Unduh installer `*-setup.exe` dan `citexlr-portable.exe` dari tab **Releases** / **Actions** di GitHub.

# CITEXLR v0.1.0

Aplikasi manajemen sitasi dan daftar pustaka desktop **super ringan** (Tauri v2 + Rust + WebView2, seri **LR**) dengan dukungan penuh **Microsoft Word**.

## Fitur Utama
- Tarik metadata otomatis dari **DOI** (Crossref API)
- Koleksi/folder, favorit, pencarian cepat, catatan kutipan
- Format sitasi **APA 7**, **IEEE**, dan **Harvard** (pilihan `dkk.` / `et al.`)
- **Export Microsoft Word:** `Sources.xml` (impor ke *References → Manage Sources*) dan `Daftar_Pustaka_CITEXLR.doc` (*hanging indent*, Times New Roman 12pt)
- Export standar: **`.bib`**, **`.ris`**, **`.json`**
- **Audit Sitasi Otomatis** terhadap teks laporan (mendeteksi sitasi terpakai, belum terpakai, dan campuran `et al.` / `dkk.`)

## Cara Push ke GitHub & Unduh `.exe`
```cmd
git init
git branch -M main
git add .
git commit -m "feat: initial CITEXLR v0.1.0"
git remote add origin https://github.com/USERNAME_ANDA/citexlr.git
git push -u origin main
git tag v0.1.0
git push origin v0.1.0
```
GitHub Actions otomatis membangun installer `*-setup.exe` dan `citexlr-portable.exe` pada tab **Actions** dan **Releases**.

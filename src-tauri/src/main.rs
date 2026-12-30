#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[tauri::command]
fn sync_word_sources(xml_content: String) -> Result<String, String> {
    let appdata = env::var("APPDATA")
        .map_err(|_| "Folder APPDATA Windows tidak ditemukan.".to_string())?;
    let bib_dir = PathBuf::from(appdata).join("Microsoft").join("Bibliography");
    fs::create_dir_all(&bib_dir)
        .map_err(|e| format!("Gagal membuat folder Bibliography Word: {}", e))?;
    let target = bib_dir.join("Sources.xml");
    if target.exists() {
        let _ = fs::copy(&target, bib_dir.join("Sources_backup_CITEXLR.xml"));
    }
    fs::write(&target, xml_content.as_bytes())
        .map_err(|e| format!("Gagal menulis Sources.xml (tutup Microsoft Word dulu): {}", e))?;
    Ok(target.to_string_lossy().to_string())
}

#[tauri::command]
fn fetch_url_text(url: String) -> Result<String, String> {
    let u = url.trim();
    if !(u.starts_with("https://") || u.starts_with("http://")) {
        return Err("URL harus diawali http:// atau https://".to_string());
    }
    let mut cmd = Command::new(if cfg!(target_os = "windows") { "curl.exe" } else { "curl" });
    cmd.args(["-sL", "--max-time", "20", "-A", "Mozilla/5.0 (compatible; CITEXLR/0.3.0)", u]);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    let out = cmd.output().map_err(|e| format!("Gagal mengambil halaman: {}", e))?;
    if !out.status.success() {
        return Err("Koneksi ke URL gagal.".to_string());
    }
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

#[tauri::command]
fn open_local_file(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let mut cmd = Command::new("cmd");
        cmd.args(["/C", "start", "", &path]);
        cmd.creation_flags(CREATE_NO_WINDOW);
        cmd.spawn().map_err(|e| format!("Gagal membuka file: {}", e))?;
        return Ok(());
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Err("Khusus Windows.".to_string())
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![sync_word_sources, fetch_url_text, open_local_file])
        .run(tauri::generate_context!())
        .expect("error while running CITEXLR");
}

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env;
use std::fs;
use std::path::PathBuf;

#[tauri::command]
fn sync_word_sources(xml_content: String) -> Result<String, String> {
    let appdata = env::var("APPDATA")
        .map_err(|_| "Folder APPDATA Windows tidak ditemukan.".to_string())?;
    let bib_dir = PathBuf::from(appdata).join("Microsoft").join("Bibliography");
    fs::create_dir_all(&bib_dir)
        .map_err(|e| format!("Gagal membuat folder Bibliography Word: {}", e))?;

    let target = bib_dir.join("Sources.xml");
    if target.exists() {
        let backup = bib_dir.join("Sources_backup_CITEXLR.xml");
        let _ = fs::copy(&target, &backup);
    }

    fs::write(&target, xml_content.as_bytes())
        .map_err(|e| format!("Gagal menulis Sources.xml: {}", e))?;

    Ok(target.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![sync_word_sources])
        .run(tauri::generate_context!())
        .expect("error while running CITEXLR");
}

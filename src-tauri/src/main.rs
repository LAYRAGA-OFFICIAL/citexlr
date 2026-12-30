#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env;
use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::process::Command;
use std::sync::{Arc, Mutex, OnceLock};
use std::thread;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

struct BridgeState {
    refs_json: Mutex<String>,
    started: Mutex<bool>,
}

static BRIDGE: OnceLock<Arc<BridgeState>> = OnceLock::new();

fn bridge() -> Arc<BridgeState> {
    BRIDGE.get_or_init(|| Arc::new(BridgeState {
        refs_json: Mutex::new("[]".to_string()),
        started: Mutex::new(false),
    })).clone()
}

fn send_http(mut stream: TcpStream, status: &str, ct: &str, body: &str) {
    let resp = format!(
        "HTTP/1.1 {}\r\nContent-Type: {}; charset=utf-8\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        status, ct, body.as_bytes().len(), body
    );
    let _ = stream.write_all(resp.as_bytes());
    let _ = stream.flush();
}

fn handle_client(mut stream: TcpStream, state: Arc<BridgeState>) {
    let mut buf = vec![0u8; 8192];
    let n = match stream.read(&mut buf) { Ok(v) if v > 0 => v, _ => return };
    let req = String::from_utf8_lossy(&buf[..n]);
    let mut parts = req.lines().next().unwrap_or("").split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("/");
    if method == "OPTIONS" { return send_http(stream, "204 No Content", "text/plain", ""); }
    match (method, path) {
        ("GET", "/api/health") => send_http(stream, "200 OK", "application/json", r#"{"ok":true,"app":"CITEXLR","version":"0.4.0"}"#),
        ("GET", "/api/refs") => {
            let data = state.refs_json.lock().map(|g| g.clone()).unwrap_or_else(|_| "[]".to_string());
            send_http(stream, "200 OK", "application/json", &data);
        }
        _ => send_http(stream, "404 Not Found", "application/json", r#"{"ok":false}"#),
    }
}

fn ensure_bridge() -> Result<String, String> {
    let st = bridge();
    let mut started = st.started.lock().map_err(|_| "Mutex error".to_string())?;
    if *started { return Ok("http://127.0.0.1:47821".to_string()); }
    let listener = TcpListener::bind("127.0.0.1:47821").map_err(|e| e.to_string())?;
    *started = true;
    let st_t = st.clone();
    thread::spawn(move || {
        for s in listener.incoming().flatten() {
            let st_c = st_t.clone();
            thread::spawn(move || handle_client(s, st_c));
        }
    });
    Ok("http://127.0.0.1:47821".to_string())
}

#[tauri::command]
fn sync_word_sources(xml_content: String) -> Result<String, String> {
    let appdata = env::var("APPDATA").map_err(|_| "Folder APPDATA Windows tidak ditemukan.".to_string())?;
    let bib_dir = PathBuf::from(appdata).join("Microsoft").join("Bibliography");
    fs::create_dir_all(&bib_dir).map_err(|e| format!("Gagal membuat folder Bibliography Word: {}", e))?;
    let target = bib_dir.join("Sources.xml");
    if target.exists() { let _ = fs::copy(&target, bib_dir.join("Sources_backup_CITEXLR.xml")); }
    fs::write(&target, xml_content.as_bytes()).map_err(|e| format!("Gagal menulis Sources.xml (tutup Microsoft Word dulu): {}", e))?;
    Ok(target.to_string_lossy().to_string())
}

#[tauri::command]
fn fetch_url_text(url: String) -> Result<String, String> {
    let u = url.trim();
    if !(u.starts_with("https://") || u.starts_with("http://")) {
        return Err("URL harus diawali http:// atau https://".to_string());
    }
    let mut cmd = Command::new(if cfg!(target_os = "windows") { "curl.exe" } else { "curl" });
    cmd.args(["-sL", "--max-time", "20", "-A", "Mozilla/5.0 (compatible; CITEXLR/0.4.0)", u]);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    let out = cmd.output().map_err(|e| format!("Gagal mengambil halaman: {}", e))?;
    if !out.status.success() { return Err("Koneksi ke URL gagal.".to_string()); }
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
    { let _ = path; Err("Khusus Windows.".to_string()) }
}

#[tauri::command]
fn update_bridge_refs(refs_json: String) -> Result<String, String> {
    if let Ok(mut g) = bridge().refs_json.lock() { *g = refs_json; }
    ensure_bridge()
}

fn main() {
    let _ = ensure_bridge();
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![sync_word_sources, fetch_url_text, open_local_file, update_bridge_refs])
        .run(tauri::generate_context!())
        .expect("error while running CITEXLR");
}

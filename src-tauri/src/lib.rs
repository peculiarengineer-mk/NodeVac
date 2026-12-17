pub mod cleaner;
pub mod scanner;

use std::fs;
use std::path::Path;
use std::process::Command;

use tauri_plugin_dialog::DialogExt;

use crate::cleaner::CleanResult;
use crate::scanner::ScanSummary;

#[tauri::command]
fn get_default_roots() -> Vec<String> {
    scanner::get_default_roots()
}

#[tauri::command]
async fn pick_directory(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let picked =
        tauri::async_runtime::spawn_blocking(move || app.dialog().file().blocking_pick_folder())
            .await
            .map_err(|e| format!("Failed to open directory picker: {e}"))?;

    Ok(picked.map(|fp| match fp.into_path() {
        Ok(p) => p.to_string_lossy().into_owned(),
        Err(other) => other.to_string(),
    }))
}

#[tauri::command]
async fn scan_projects(root_path: String) -> Result<ScanSummary, String> {
    tauri::async_runtime::spawn_blocking(move || scanner::scan_projects(root_path))
        .await
        .map_err(|e| format!("Scan task failed: {e}"))?
}

#[tauri::command]
async fn clean_projects(paths: Vec<String>, permanent: bool) -> Result<CleanResult, String> {
    tauri::async_runtime::spawn_blocking(move || cleaner::clean_projects(paths, permanent))
        .await
        .map_err(|e| format!("Clean task failed: {e}"))?
}

#[tauri::command]
fn reveal_in_finder(path: String) -> Result<(), String> {
    let target = Path::new(&path);
    if !target.exists() {
        return Err(format!("Path does not exist: {path}"));
    }

    let canonical =
        fs::canonicalize(target).map_err(|e| format!("Failed to resolve path ({path}): {e}"))?;

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("-R")
            .arg(&canonical)
            .spawn()
            .map_err(|e| format!("Failed to reveal in Finder: {e}"))?;
    }

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(format!("/select,{}", canonical.display()))
            .spawn()
            .map_err(|e| format!("Failed to reveal in Explorer: {e}"))?;
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let open_target = canonical.parent().unwrap_or(&canonical);
        Command::new("xdg-open")
            .arg(open_target)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {e}"))?;
    }

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_default_roots,
            pick_directory,
            scan_projects,
            clean_projects,
            reveal_in_finder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

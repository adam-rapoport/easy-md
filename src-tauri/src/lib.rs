use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Emitter, Manager, State};

// Finder "open file" Apple Events can arrive before the webview has loaded
// its JS (cold launch). Until the frontend calls take_pending_files we queue
// paths here; after that, events are delivered live via emit.
struct PendingFiles {
  paths: Mutex<Vec<PathBuf>>,
  frontend_ready: Mutex<bool>,
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
  let bytes = std::fs::read(&path).map_err(|e| format!("Couldn't read the file: {e}"))?;
  // Strict UTF-8: a lossy conversion followed by Cmd+S would corrupt the file.
  String::from_utf8(bytes)
    .map_err(|_| "This file isn't plain text (UTF-8), so Easy MD can't open it safely.".to_string())
}

#[tauri::command]
fn write_file(path: String, contents: String) -> Result<(), String> {
  std::fs::write(&path, contents).map_err(|e| format!("Couldn't save the file: {e}"))
}

#[tauri::command]
fn file_exists(path: String) -> bool {
  std::path::Path::new(&path).exists()
}

#[tauri::command]
fn take_pending_files(state: State<PendingFiles>) -> Vec<String> {
  *state.frontend_ready.lock().unwrap() = true;
  state
    .paths
    .lock()
    .unwrap()
    .drain(..)
    .filter_map(|p| p.to_str().map(String::from))
    .collect()
}

// Custom quit so the frontend can run its unsaved-changes guard first.
#[tauri::command]
fn quit(app: tauri::AppHandle) {
  app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_store::Builder::default().build())
    .plugin(tauri_plugin_opener::init())
    // Auto-update: updater checks/installs, process relaunches after install.
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .manage(PendingFiles {
      paths: Mutex::new(Vec::new()),
      frontend_ready: Mutex::new(false),
    })
    .invoke_handler(tauri::generate_handler![
      read_file,
      write_file,
      file_exists,
      take_pending_files,
      quit
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|app, event| {
      #[cfg(target_os = "macos")]
      if let tauri::RunEvent::Opened { urls } = event {
        let paths: Vec<PathBuf> = urls
          .into_iter()
          .filter_map(|u| u.to_file_path().ok())
          .collect();
        let pending = app.state::<PendingFiles>();
        let ready = *pending.frontend_ready.lock().unwrap();
        if ready {
          for p in &paths {
            if let Some(s) = p.to_str() {
              let _ = app.emit("open-file", s.to_string());
            }
          }
          if let Some(w) = app.get_webview_window("main") {
            let _ = w.set_focus();
          }
        } else {
          pending.paths.lock().unwrap().extend(paths);
        }
      }
    });
}

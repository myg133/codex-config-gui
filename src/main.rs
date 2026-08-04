mod config;
mod commands;

use tauri::Manager;

use commands::ConfigState;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(ConfigState::default())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::load_config,
            commands::save_config,
            commands::validate_config,
            commands::get_config_preview,
            commands::open_config_dir,
            commands::list_profiles,
            commands::create_profile,
            commands::delete_profile,
            commands::run_codex_with_profile,
            commands::fetch_provider_models,
        ])
        .run(tauri::generate_context!())
        .expect("run tauri application");
}


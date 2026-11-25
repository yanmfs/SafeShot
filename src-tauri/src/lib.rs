mod alert;
mod images;
mod menu;
mod native_ocr;
mod tray;
mod watch;

use tauri::{Emitter, Manager, WindowEvent};
use tauri_plugin_window_state::StateFlags;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_main_window(app);
        }))
        // Visibility is not restored: a start at login has to stay in the menu bar.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::all() & !StateFlags::VISIBLE)
                .with_denylist(&["alert"])
                .build(),
        )
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .manage(tray::TrayState::default())
        .manage(tray::Background::default())
        .manage(watch::WatchState::default())
        .invoke_handler(tauri::generate_handler![
            alert::show_alert,
            alert::close_alert,
            images::read_image_file,
            images::save_image_file,
            menu::set_menu_labels,
            native_ocr::native_ocr,
            tray::set_tray,
            tray::set_background,
            tray::set_launch_at_login,
            tray::show_main,
            watch::watch_screenshots,
            watch::quiet_clipboard
        ])
        .setup(|app| {
            // Some Linux desktops have no tray; the app still works as a normal window there.
            if let Err(error) = tray::create(app.handle()) {
                eprintln!("tray icon unavailable: {error}");
            }
            if std::env::args().any(|a| a == "--hidden") {
                tray::hide_main_window(app.handle());
            } else {
                tray::show_main_window(app.handle());
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                if window.label() == "main" && app.state::<tray::Background>().keeps_running() {
                    api.prevent_close();
                    tray::hide_main_window(app);
                    let _ = app.emit_to("main", "hidden", ());
                }
            }
        })
        .on_menu_event(menu::on_event)
        .run(tauri::generate_context!())
        .expect("error while running SafeShot");
}

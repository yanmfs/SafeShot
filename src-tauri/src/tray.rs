use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_autostart::ManagerExt;

#[derive(Clone, serde::Deserialize)]
pub struct TrayLabels {
    open: String,
    paste: String,
    watch: String,
    quit: String,
}

impl Default for TrayLabels {
    fn default() -> Self {
        Self {
            open: "Open SafeShot".into(),
            paste: "Cover the copied screenshot".into(),
            watch: "Alert me about screenshots".into(),
            quit: "Quit SafeShot".into(),
        }
    }
}

#[derive(Default)]
pub struct TrayState(Mutex<Option<TrayIcon>>);

/// Whether closing the window keeps SafeShot running to watch for screenshots.
#[derive(Default)]
pub struct Background(AtomicBool);

impl Background {
    pub fn keeps_running(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }
}

fn build_menu(
    app: &AppHandle,
    labels: &TrayLabels,
    watching: bool,
) -> tauri::Result<Menu<tauri::Wry>> {
    Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, "open", &labels.open, true, None::<&str>)?,
            &MenuItem::with_id(app, "paste", &labels.paste, true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &CheckMenuItem::with_id(app, "watch", &labels.watch, true, watching, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "quit", &labels.quit, true, None::<&str>)?,
        ],
    )
}

pub fn show_main_window(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

// With the window gone the app lives in the menu bar only, without a Dock icon.
pub fn hide_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let menu = build_menu(app, &TrayLabels::default(), true)?;
    #[cfg(target_os = "macos")]
    let icon = tauri::include_image!("icons/tray.png");
    #[cfg(not(target_os = "macos"))]
    let icon = tauri::include_image!("icons/tray-color.png");

    let tray = TrayIconBuilder::with_id("main")
        .icon(icon)
        .icon_as_template(cfg!(target_os = "macos"))
        .tooltip("SafeShot")
        .menu(&menu)
        // On Windows and Linux a left click on a tray icon is expected to open the app.
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                if !cfg!(target_os = "macos") {
                    show_main_window(tray.app_handle());
                }
            }
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main_window(app),
            "quit" => app.exit(0),
            id @ ("paste" | "watch") => {
                let _ = app.emit_to("main", "tray-action", id);
            }
            _ => {}
        })
        .build(app)?;
    if let Ok(mut slot) = app.state::<TrayState>().0.lock() {
        *slot = Some(tray);
    }
    Ok(())
}

#[tauri::command]
pub fn set_tray(
    app: AppHandle,
    state: State<TrayState>,
    labels: TrayLabels,
    watching: bool,
) -> Result<(), String> {
    let menu = build_menu(&app, &labels, watching).map_err(|e| e.to_string())?;
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    if let Some(tray) = guard.as_ref() {
        tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn set_background(state: State<Background>, keep_running: bool) {
    state.0.store(keep_running, Ordering::SeqCst);
}

#[tauri::command]
pub fn set_launch_at_login(app: AppHandle, enabled: bool) -> Result<(), String> {
    // A development build would register its own temporary binary as a login item.
    if cfg!(debug_assertions) {
        return Ok(());
    }
    let launcher = app.autolaunch();
    let current = launcher.is_enabled().map_err(|e| e.to_string())?;
    match (enabled, current) {
        (true, false) => launcher.enable().map_err(|e| e.to_string()),
        (false, true) => launcher.disable().map_err(|e| e.to_string()),
        _ => Ok(()),
    }
}

#[tauri::command]
pub fn show_main(app: AppHandle) {
    show_main_window(&app);
}

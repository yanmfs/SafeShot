use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{channel, Receiver, RecvTimeoutError};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use notify::{EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use tauri::{AppHandle, Emitter, Manager, State};

const IMAGE_EXTENSIONS: [&str; 4] = ["png", "jpg", "jpeg", "heic"];
// Screenshot tools write a file in steps (a hidden temp file, a rename, the metadata).
const SETTLE: Duration = Duration::from_millis(700);
const CLIPBOARD_POLL: Duration = Duration::from_millis(500);
const QUIET_FOR: Duration = Duration::from_secs(2);

#[derive(Debug, thiserror::Error)]
pub enum WatchError {
    #[error("could not watch the screenshot folder: {0}")]
    Notify(#[from] notify::Error),
}

impl serde::Serialize for WatchError {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

/// Sent to the page for each new screenshot. Without a path, the picture is on the clipboard.
#[derive(Clone, serde::Serialize)]
pub struct Shot {
    path: Option<String>,
}

struct Running {
    _folder: Option<RecommendedWatcher>,
    stop: Arc<AtomicBool>,
}

impl Drop for Running {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::SeqCst);
    }
}

#[derive(Default)]
pub struct WatchState {
    running: Mutex<Option<Running>>,
    // SafeShot's own copies land on the clipboard too and must not come back as screenshots.
    quiet_until: Mutex<Option<Instant>>,
}

impl WatchState {
    fn is_quiet(&self) -> bool {
        self.quiet_until
            .lock()
            .map(|until| until.is_some_and(|t| Instant::now() < t))
            .unwrap_or(false)
    }
}

fn announce(app: &AppHandle, path: Option<&Path>) {
    let shot = Shot {
        path: path.map(|p| p.to_string_lossy().into_owned()),
    };
    let _ = app.emit_to("main", "screenshot", shot);
}

pub fn has_image_extension(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| IMAGE_EXTENSIONS.contains(&e.to_ascii_lowercase().as_str()))
}

fn is_hidden(path: &Path) -> bool {
    path.file_name()
        .and_then(|n| n.to_str())
        .is_none_or(|n| n.starts_with('.'))
}

#[cfg(target_os = "macos")]
fn is_screenshot(path: &Path, _dir: &Path) -> bool {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;
    // macOS tags every screenshot it saves, so other pictures dropped on the Desktop are left alone.
    let (Ok(file), Ok(name)) = (
        CString::new(path.as_os_str().as_bytes()),
        CString::new("com.apple.metadata:kMDItemIsScreenCapture"),
    ) else {
        return false;
    };
    // Asking for the size with a null buffer answers whether the attribute exists without reading it.
    unsafe { libc::getxattr(file.as_ptr(), name.as_ptr(), std::ptr::null_mut(), 0, 0, 0) >= 0 }
}

#[cfg(not(target_os = "macos"))]
fn is_screenshot(path: &Path, dir: &Path) -> bool {
    // Windows and most Linux desktops keep a folder only for screenshots; GNOME before 42 used
    // the Pictures folder itself, so there the name has to say it.
    if dir.file_name().and_then(|n| n.to_str()) != Some("Screenshots") && cfg!(target_os = "linux")
    {
        let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
        return is_screenshot_name(name);
    }
    true
}

#[cfg_attr(target_os = "macos", allow(dead_code))]
pub fn is_screenshot_name(name: &str) -> bool {
    let lower = name.to_lowercase();
    ["screenshot", "captura de tela", "captura"]
        .iter()
        .any(|prefix| lower.starts_with(prefix))
}

#[cfg(target_os = "macos")]
fn screenshot_folder(app: &AppHandle) -> Option<PathBuf> {
    // A folder picked in the Screenshot app (⇧⌘5) is kept in this preference; the Desktop otherwise.
    let custom = std::process::Command::new("defaults")
        .args(["read", "com.apple.screencapture", "location"])
        .output()
        .ok()
        .filter(|o| o.status.success())
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .filter(|s| !s.is_empty())
        .map(|s| match (s.strip_prefix("~/"), app.path().home_dir()) {
            (Some(rest), Ok(home)) => home.join(rest),
            _ => PathBuf::from(s),
        });
    custom
        .filter(|p| p.is_dir())
        .or_else(|| app.path().desktop_dir().ok())
}

#[cfg(not(target_os = "macos"))]
fn screenshot_folder(app: &AppHandle) -> Option<PathBuf> {
    let pictures = app.path().picture_dir().ok()?;
    // GNOME names the folder in the language of the desktop.
    let dedicated = ["Screenshots", "Capturas de tela", "Capturas de Tela"]
        .iter()
        .map(|name| pictures.join(name))
        .find(|p| p.is_dir());
    dedicated.or_else(|| cfg!(target_os = "linux").then_some(pictures))
}

fn watch_folder(app: &AppHandle, dir: PathBuf) -> notify::Result<RecommendedWatcher> {
    let (tx, rx) = channel::<PathBuf>();
    let mut watcher = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        if let Ok(event) = res {
            if matches!(event.kind, EventKind::Create(_) | EventKind::Modify(_)) {
                for path in event.paths {
                    let _ = tx.send(path);
                }
            }
        }
    })?;
    watcher.watch(&dir, RecursiveMode::NonRecursive)?;
    let app = app.clone();
    thread::spawn(move || settle(&app, &dir, &rx));
    Ok(watcher)
}

// Waits until a new file stops changing, then announces it once. Ends when the watcher is dropped.
fn settle(app: &AppHandle, dir: &Path, rx: &Receiver<PathBuf>) {
    let mut pending: HashMap<PathBuf, Instant> = HashMap::new();
    let mut announced: HashSet<PathBuf> = HashSet::new();
    loop {
        match rx.recv_timeout(Duration::from_millis(200)) {
            Ok(path) => {
                if has_image_extension(&path) && !is_hidden(&path) && !announced.contains(&path) {
                    pending.insert(path, Instant::now());
                }
            }
            Err(RecvTimeoutError::Disconnected) => return,
            Err(RecvTimeoutError::Timeout) => {}
        }
        let ready: Vec<PathBuf> = pending
            .iter()
            .filter(|(_, seen)| seen.elapsed() >= SETTLE)
            .map(|(path, _)| path.clone())
            .collect();
        for path in ready {
            pending.remove(&path);
            if path.is_file() && is_screenshot(&path, dir) {
                announce(app, Some(&path));
                announced.insert(path);
            }
        }
    }
}

#[cfg(target_os = "macos")]
mod clipboard {
    use objc2_app_kit::NSPasteboard;

    pub fn change_count() -> Option<isize> {
        Some(NSPasteboard::generalPasteboard().changeCount())
    }

    // A screenshot copied with ⌃⇧⌘4 is a bare picture; a picture copied from a page, a document
    // or Finder brings other types along, and those are left alone.
    pub fn holds_screenshot() -> bool {
        let Some(types) = NSPasteboard::generalPasteboard().types() else {
            return false;
        };
        let names: Vec<String> = types.iter().map(|t| t.to_string()).collect();
        let picture = names
            .iter()
            .any(|t| t == "public.png" || t == "public.tiff");
        let other = names.iter().any(|t| {
            matches!(
                t.as_str(),
                "public.file-url" | "public.html" | "public.rtf" | "public.utf8-plain-text"
            ) || t.contains("webarchive")
                || t.contains("Web Archive")
        });
        picture && !other
    }
}

#[cfg(windows)]
mod clipboard {
    use windows::core::w;
    use windows::Win32::System::DataExchange::{
        GetClipboardSequenceNumber, IsClipboardFormatAvailable, RegisterClipboardFormatW,
    };

    // Standard clipboard formats, fixed numbers in the Windows headers.
    const CF_BITMAP: u32 = 2;
    const CF_DIB: u32 = 8;
    const CF_HDROP: u32 = 15;
    const CF_DIBV5: u32 = 17;

    pub fn change_count() -> Option<isize> {
        Some(unsafe { GetClipboardSequenceNumber() } as isize)
    }

    // The Snipping Tool and Print Screen put only a bitmap there; browsers add HTML, Explorer a file.
    pub fn holds_screenshot() -> bool {
        let has = |format: u32| unsafe { IsClipboardFormatAvailable(format) }.is_ok();
        let html = unsafe { RegisterClipboardFormatW(w!("HTML Format")) };
        (has(CF_DIB) || has(CF_DIBV5) || has(CF_BITMAP))
            && !has(CF_HDROP)
            && (html == 0 || !has(html))
    }
}

// Linux has no cheap way to notice a clipboard change; there only the folder is watched.
#[cfg(not(any(target_os = "macos", windows)))]
mod clipboard {
    pub fn change_count() -> Option<isize> {
        None
    }

    pub fn holds_screenshot() -> bool {
        false
    }
}

fn poll_clipboard(app: AppHandle, stop: Arc<AtomicBool>) {
    let Some(mut last) = clipboard::change_count() else {
        return;
    };
    while !stop.load(Ordering::SeqCst) {
        thread::sleep(CLIPBOARD_POLL);
        let Some(now) = clipboard::change_count() else {
            return;
        };
        if now == last {
            continue;
        }
        last = now;
        if !app.state::<WatchState>().is_quiet() && clipboard::holds_screenshot() {
            announce(&app, None);
        }
    }
}

#[tauri::command]
pub fn watch_screenshots(
    app: AppHandle,
    state: State<WatchState>,
    enabled: bool,
) -> Result<(), WatchError> {
    let mut running = state.running.lock().unwrap_or_else(|e| e.into_inner());
    *running = None;
    if !enabled {
        return Ok(());
    }
    let folder = match screenshot_folder(&app) {
        Some(dir) if dir.is_dir() => Some(watch_folder(&app, dir)?),
        _ => None,
    };
    let stop = Arc::new(AtomicBool::new(false));
    let poller = app.clone();
    let flag = stop.clone();
    thread::spawn(move || poll_clipboard(poller, flag));
    *running = Some(Running {
        _folder: folder,
        stop,
    });
    Ok(())
}

#[tauri::command]
pub fn quiet_clipboard(state: State<WatchState>) {
    if let Ok(mut until) = state.quiet_until.lock() {
        *until = Some(Instant::now() + QUIET_FOR);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_only_pictures() {
        assert!(has_image_extension(Path::new("/a/Screenshot 2026.png")));
        assert!(has_image_extension(Path::new("/a/print.JPG")));
        assert!(!has_image_extension(Path::new("/a/notes.txt")));
        assert!(!has_image_extension(Path::new("/a/png")));
    }

    #[test]
    fn skips_the_hidden_file_written_before_the_rename() {
        assert!(is_hidden(Path::new("/Desktop/.Screenshot 2026-12-02.png")));
        assert!(!is_hidden(Path::new("/Desktop/Screenshot 2026-12-02.png")));
    }

    #[test]
    fn recognises_screenshot_names_in_both_languages() {
        assert!(is_screenshot_name(
            "Screenshot from 2026-12-02 10-00-00.png"
        ));
        assert!(is_screenshot_name("Captura de tela de 2026-12-02.png"));
        assert!(!is_screenshot_name("ferias.png"));
    }
}

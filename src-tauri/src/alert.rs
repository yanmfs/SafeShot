use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

const LABEL: &str = "alert";
const WIDTH: f64 = 384.0;
const HEIGHT: f64 = 136.0;
const MARGIN_RIGHT: f64 = 16.0;
// Below the macOS menu bar; on Windows the corner is free.
const MARGIN_TOP: f64 = 36.0;

#[derive(Debug, thiserror::Error)]
pub enum AlertError {
    #[error("could not show the alert: {0}")]
    Tauri(#[from] tauri::Error),
}

impl serde::Serialize for AlertError {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

/// Top right corner of a monitor, in physical pixels.
pub fn corner(origin: (i32, i32), size: (u32, u32), scale: f64) -> (i32, i32) {
    let x = f64::from(origin.0) + f64::from(size.0) - (WIDTH + MARGIN_RIGHT) * scale;
    let y = f64::from(origin.1) + MARGIN_TOP * scale;
    (x.round() as i32, y.round() as i32)
}

// The screen where the pointer is, which is where the screenshot was just taken.
fn place(app: &AppHandle, window: &WebviewWindow) -> tauri::Result<()> {
    let under_pointer = app
        .cursor_position()
        .ok()
        .and_then(|p| app.monitor_from_point(p.x, p.y).ok().flatten());
    if let Some(monitor) = under_pointer.or(app.primary_monitor()?) {
        let origin = monitor.position();
        let size = monitor.size();
        let (x, y) = corner(
            (origin.x, origin.y),
            (size.width, size.height),
            monitor.scale_factor(),
        );
        window.set_position(PhysicalPosition::new(x, y))?;
    }
    Ok(())
}

fn create(app: &AppHandle, data: &str) -> tauri::Result<WebviewWindow> {
    let url = format!("index.html?alert={}", url_encode(data));
    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App(url.into()))
        .title("SafeShot")
        .inner_size(WIDTH, HEIGHT)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .skip_taskbar(true)
        .resizable(false)
        // The alert must not take the keyboard from the app the person is using.
        .focused(false)
        .visible(false)
        // A click on the buttons acts right away instead of only activating the window.
        .accept_first_mouse(true)
        .build()
}

pub fn url_encode(text: &str) -> String {
    text.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

/// `data` is the alert as JSON, already translated by the page; it never holds the data found.
// Async so the window is built off the main thread; a sync command can deadlock on Windows.
#[tauri::command]
pub async fn show_alert(app: AppHandle, data: String) -> Result<(), AlertError> {
    let window = match app.get_webview_window(LABEL) {
        Some(window) => {
            app.emit_to(LABEL, "alert-update", &data)?;
            window
        }
        None => create(&app, &data)?,
    };
    place(&app, &window)?;
    window.show()?;
    Ok(())
}

#[tauri::command]
pub fn close_alert(app: AppHandle) -> Result<(), AlertError> {
    if let Some(window) = app.get_webview_window(LABEL) {
        // Closing frees the second webview; the next alert builds it again.
        window.close()?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sits_in_the_top_right_corner_of_the_monitor() {
        assert_eq!(corner((0, 0), (1920, 1080), 1.0), (1520, 36));
        assert_eq!(corner((0, 0), (2880, 1800), 2.0), (2080, 72));
    }

    #[test]
    fn follows_a_monitor_that_does_not_start_at_zero() {
        assert_eq!(corner((-1920, 0), (1920, 1080), 1.0), (-400, 36));
    }

    #[test]
    fn encodes_everything_that_is_not_url_safe() {
        assert_eq!(
            url_encode(r#"{"t":"Olá"}"#),
            "%7B%22t%22%3A%22Ol%C3%A1%22%7D"
        );
    }
}

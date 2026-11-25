import type { OcrPage } from "../core/detect";
import type { Os } from "../core/os";
import type { Settings } from "../settings";

export type Unlisten = () => void;

export interface LoadedImage {
  bytes: Uint8Array;
  name: string;
  // Only known when the file came from disk, so saving can refuse to overwrite it.
  path?: string;
}

export type MenuAction = "open" | "save" | "undo" | "redo";

export interface MenuLabels {
  app: string;
  file: string;
  open: string;
  save: string;
  edit: string;
  undo: string;
  redo: string;
  cut: string;
  copy: string;
  paste: string;
  selectAll: string;
  window: string;
}

export interface DropHandlers {
  hover: (over: boolean) => void;
  images: (images: LoadedImage[]) => void;
  failed: () => void;
}

export type AlertAction = "cover" | "review" | "dismiss";
export type TrayAction = "paste" | "watch";

export interface TrayLabels {
  open: string;
  paste: string;
  watch: string;
  quit: string;
}

// The installed app keeps running in the menu bar (or the tray) and looks at each new screenshot.
export interface Background {
  watch(enabled: boolean): Promise<void>;
  onScreenshot(handler: (image: LoadedImage) => void): Promise<Unlisten>;
  showAlert(data: string): Promise<void>;
  closeAlert(): Promise<void>;
  onAlertAction(handler: (action: AlertAction) => void): Promise<Unlisten>;
  sendAlertAction(action: AlertAction): Promise<void>;
  onAlertUpdate(handler: (data: string) => void): Promise<Unlisten>;
  onHidden(handler: () => void): Promise<Unlisten>;
  setTray(labels: TrayLabels, watching: boolean): Promise<void>;
  onTrayAction(handler: (action: TrayAction) => void): Promise<Unlisten>;
  setKeepRunning(enabled: boolean): Promise<void>;
  setLaunchAtLogin(enabled: boolean): Promise<void>;
}

export interface Platform {
  os: Os;
  systemLocale: string;
  hasGlobalShortcut: boolean;
  registerShortcut(accelerator: string, onPressed: () => void): Promise<void>;
  unregisterShortcut(accelerator: string): Promise<void>;
  // Shows and focuses the window, for when the shortcut fires while it is hidden or behind others.
  bringToFront(): Promise<void>;
  // Missing in the browser demo; the installed app has the reader of the system.
  nativeOcr?: (png: Uint8Array) => Promise<OcrPage>;
  // The macOS menu bar; the page gets its actions back through `onMenuAction`.
  setMenuLabels(labels: MenuLabels): Promise<void>;
  onMenuAction(handler: (action: MenuAction) => void): Promise<Unlisten>;
  pickImages(): Promise<LoadedImage[]>;
  // Images another app sent through its share menu to the installed web app.
  takeSharedImages(): Promise<LoadedImage[]>;
  readClipboardImage(): Promise<LoadedImage | null>;
  copyImage(png: Uint8Array): Promise<void>;
  // Opens the share sheet of the system with the finished image. Only where the browser can share
  // files; resolves false when the person closes the sheet without sending.
  shareImage?: (bytes: Uint8Array, name: string) => Promise<boolean>;
  // Resolves false when the person cancels the dialog.
  // The extension of `suggestedName` (png or jpg) says which format `bytes` hold.
  saveImage(bytes: Uint8Array, suggestedName: string, originalPath?: string): Promise<boolean>;
  onFileDrop(handlers: DropHandlers): Promise<Unlisten>;
  loadSettings(): Promise<unknown>;
  saveSettings(settings: Settings): Promise<void>;
  openUrl(url: string): Promise<void>;
  background?: Background;
}

export class SaveRefusedError extends Error {}

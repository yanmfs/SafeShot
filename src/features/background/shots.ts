import type { Box, Category, Detection, OcrPage } from "../../core/detect";
import { getOcrEngine } from "../../ocr/engine";
import { platform, type AlertAction, type LoadedImage } from "../../platform";
import { selectLang, tNow, useApp } from "../../store";
import { leakingMarks, runShortcut } from "../doc/actions";
import { exportRedacted } from "../doc/export";
import { bitmapToRgba, decodeImage } from "../doc/image";
import { activeMarks, emptyEdit, merge, readCodes, useDoc } from "../doc/store";
import { listNames, type AlertData } from "./alertData";

interface Shot {
  image: LoadedImage;
  bitmap: ImageBitmap;
  page: OcrPage;
  codes: Box[];
  detections: Detection[];
}

// Windows 11 both copies a snip and saves it; the second arrival of the same picture is skipped.
const SAME_SHOT_MS = 2500;

let current: Shot | null = null;
let lastArrival = 0;

const forget = () => {
  current?.bitmap.close();
  current = null;
};

const background = () => platform.background;

function show(kind: AlertData["kind"], title: string, detail: string): Promise<void> {
  const state = useApp.getState();
  const data: AlertData = {
    kind,
    title,
    detail,
    theme: state.settings.theme,
    lang: selectLang(state),
    labels: {
      cover: tNow("alert.cover"),
      review: tNow("alert.review"),
      ok: tNow("alert.ok"),
      close: tNow("alert.close"),
    },
  };
  return background()?.showAlert(JSON.stringify(data)) ?? Promise.resolve();
}

// Most common kind first, so the alert names what matters.
function categoriesOf(detections: Detection[]): string[] {
  const counts = new Map<Category, number>();
  for (const d of detections) counts.set(d.category, (counts.get(d.category) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => tNow(`cat.${c}`));
}

export async function inspect(image: LoadedImage): Promise<void> {
  const now = Date.now();
  if (now - lastArrival < SAME_SHOT_MS) return;
  lastArrival = now;

  let bitmap: ImageBitmap;
  try {
    bitmap = await decodeImage(image.bytes);
  } catch {
    return;
  }
  const rgba = bitmapToRgba(bitmap);
  const codes = await readCodes(rgba);
  let page: OcrPage;
  try {
    page = await getOcrEngine().recognize(rgba);
  } catch {
    bitmap.close();
    return;
  }
  const detections = merge(page, codes);
  // A screenshot with nothing personal in it passes without a word.
  if (detections.length === 0) {
    bitmap.close();
    return;
  }
  forget();
  current = { image, bitmap, page, codes, detections };
  const names = listNames(categoriesOf(detections), tNow("alert.and"), (count) =>
    tNow("alert.more", { count }),
  );
  await show("found", tNow("alert.found"), names);
}

async function cover(): Promise<void> {
  const shot = current;
  if (!shot) return background()?.closeAlert();
  const { barColor, redactStyle } = useApp.getState().settings;
  const marks = activeMarks(shot.detections, emptyEdit, (c) => tNow(`cat.${c}`).toUpperCase());
  try {
    const out = await exportRedacted(shot.bitmap, marks, {
      style: redactStyle,
      color: barColor,
      recheck: leakingMarks,
    });
    await platform.copyImage(out.bytes);
    await show(
      "done",
      tNow("alert.done"),
      tNow("alert.doneDetail", { count: shot.detections.length }),
    );
  } catch {
    await show("failed", tNow("alert.failed"), tNow("alert.failedDetail"));
    return;
  }
  forget();
}

async function review(): Promise<void> {
  const shot = current;
  current = null;
  await background()?.closeAlert();
  if (!shot) return;
  shot.bitmap.close();
  await useDoc.getState().open(shot.image, false, { page: shot.page, codes: shot.codes });
  await platform.bringToFront();
}

async function act(action: AlertAction): Promise<void> {
  if (action === "cover") return cover();
  if (action === "review") return review();
  forget();
  await background()?.closeAlert();
}

function trayLabels() {
  return {
    open: tNow("tray.open"),
    paste: tNow("tray.paste"),
    watch: tNow("tray.watch"),
    quit: tNow("tray.quit"),
  };
}

// Keeps the system side (watch, tray, login item) in step with the settings.
function sync(previous?: ReturnType<typeof snapshot>) {
  const bg = background();
  const now = snapshot();
  if (!bg) return now;
  if (now.watch !== previous?.watch) {
    void bg.watch(now.watch).catch(() => undefined);
    void bg.setKeepRunning(now.watch).catch(() => undefined);
  }
  if (now.launchAtLogin !== previous?.launchAtLogin)
    void bg.setLaunchAtLogin(now.launchAtLogin).catch(() => undefined);
  if (now.watch !== previous?.watch || now.lang !== previous?.lang)
    void bg.setTray(trayLabels(), now.watch).catch(() => undefined);
  return now;
}

function snapshot() {
  const state = useApp.getState();
  return {
    watch: state.settings.watch,
    launchAtLogin: state.settings.launchAtLogin,
    lang: selectLang(state),
  };
}

export async function startBackground(): Promise<void> {
  const bg = background();
  if (!bg) return;
  let last = sync();
  useApp.subscribe(() => {
    last = sync(last);
  });
  await bg.onScreenshot((image) => void inspect(image));
  await bg.onAlertAction((action) => void act(action));
  await bg.onTrayAction((action) => {
    if (action === "paste") void runShortcut();
    else useApp.getState().update({ watch: !useApp.getState().settings.watch });
  });
  await bg.onHidden(() => {
    const { settings, update } = useApp.getState();
    if (settings.backgroundNoted) return;
    update({ backgroundNoted: true });
    const where = platform.os === "macos" ? "alert.backgroundMac" : "alert.backgroundTray";
    void show("info", tNow("alert.background"), tNow(where));
  });
}

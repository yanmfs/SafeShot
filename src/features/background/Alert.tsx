import { CircleCheck, Info, ShieldAlert, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { platform, type AlertAction } from "../../platform";
import { parseAlert } from "./alertData";

const ICONS = { found: ShieldAlert, done: CircleCheck, failed: TriangleAlert, info: Info };
const STAYS_FOR = { found: 20000, info: 10000, done: 3000, failed: 6000 };

// The window in the corner of the screen. Rust builds it with the first alert in the address.
export function Alert() {
  const [data, setData] = useState(() =>
    parseAlert(new URLSearchParams(location.search).get("alert")),
  );
  const [resting, setResting] = useState(false);
  const background = platform.background;

  useEffect(() => {
    document.documentElement.classList.add("alert-window");
    const off = background?.onAlertUpdate((raw) => setData(parseAlert(raw)));
    return () => void off?.then((fn) => fn());
  }, [background]);

  useEffect(() => {
    if (!data) return;
    const root = document.documentElement;
    if (data.theme === "system") root.removeAttribute("data-theme");
    else root.dataset.theme = data.theme;
    root.lang = data.lang;
  }, [data]);

  // It leaves on its own, but not while the pointer rests on it.
  useEffect(() => {
    if (!data || resting) return;
    const timer = setTimeout(
      () => void background?.sendAlertAction("dismiss"),
      STAYS_FOR[data.kind],
    );
    return () => clearTimeout(timer);
  }, [data, resting, background]);

  if (!data) return null;
  const send = (action: AlertAction) => void background?.sendAlertAction(action);
  const Icon = ICONS[data.kind];

  return (
    <div
      role="alertdialog"
      aria-labelledby="alert-title"
      aria-describedby="alert-detail"
      onMouseEnter={() => setResting(true)}
      onMouseLeave={() => setResting(false)}
      className="anim-pop m-2 flex flex-col gap-3 rounded-panel border border-border bg-surface p-3.5 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden
          className={`mt-0.5 size-5 shrink-0 ${data.kind === "failed" ? "text-danger" : "text-accent-text"}`}
        />
        <div className="min-w-0 flex-1">
          <p id="alert-title" className="font-semibold leading-snug">
            {data.title}
          </p>
          <p id="alert-detail" className="line-clamp-2 text-[13px] leading-snug text-muted">
            {data.detail}
          </p>
        </div>
        <Button
          variant="ghost"
          icon
          aria-label={data.labels.close}
          className="-mr-1.5 -mt-1.5"
          onClick={() => send("dismiss")}
        >
          <X aria-hidden className="size-4" />
        </Button>
      </div>
      {data.kind === "found" && (
        <div className="flex justify-end gap-2">
          <Button className="h-8 px-3" onClick={() => send("review")}>
            {data.labels.review}
          </Button>
          <Button variant="primary" className="h-8 px-3" onClick={() => send("cover")}>
            {data.labels.cover}
          </Button>
        </div>
      )}
      {data.kind === "info" && (
        <div className="flex justify-end">
          <Button className="h-8 px-3" onClick={() => send("dismiss")}>
            {data.labels.ok}
          </Button>
        </div>
      )}
    </div>
  );
}

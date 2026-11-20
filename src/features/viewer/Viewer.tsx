import { useEffect, useMemo, useRef, useState } from "react";
import type { Box } from "../../core/detect";
import { BAR_RGB } from "../../core/redact";
import { useApp, useT } from "../../store";
import { bitmapToRgba } from "../doc/image";
import { renderMarks } from "../doc/render";
import { CATEGORY_COLOR } from "../categories";
import { activeMarks, useDoc } from "../doc/store";
import { useView } from "./view";

const rectProps = (b: Box) => ({ x: b.x, y: b.y, width: b.w, height: b.h });

const barFill = (color: keyof typeof BAR_RGB) => `rgb(${BAR_RGB[color].join(",")})`;

// Below this distance a press is a tap (toggle a word); above it, the picture moves.
const DRAG_THRESHOLD = 6;

type Point = { x: number; y: number };
type Gesture =
  | { kind: "pan"; start: Point; view: Point; moving: boolean }
  | { kind: "draw"; start: Point }
  | { kind: "pinch"; distance: number; zoom: number; anchor: Point };

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function Viewer() {
  const t = useT();
  const doc = useDoc((s) => s.doc);
  const page = useDoc((s) => s.page);
  const detections = useDoc((s) => s.detections);
  const edit = useDoc((s) => s.edit);
  const tool = useDoc((s) => s.tool);
  const selected = useDoc((s) => s.selectedMark);
  const { toggleWordAt, addManual, selectMark } = useDoc.getState();
  const barColor = useApp((s) => s.settings.barColor);
  const redactStyle = useApp((s) => s.settings.redactStyle);
  const { zoom, x, y, fitting, peek } = useView();

  const container = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [space, setSpace] = useState(false);
  const [draft, setDraft] = useState<Box | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  // A drag or a pinch ends with a click on whatever is under the finger; that click is not a tap.
  const ignoreClicksUntil = useRef(0);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const measure = () => {
      useView.getState().setContainer(el.clientWidth, el.clientHeight);
      const { doc: d } = useDoc.getState();
      if (d && useView.getState().fitting) useView.getState().fit(d.width, d.height);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    useView.getState().fit(doc.width, doc.height);
    const ctx = canvas.current?.getContext("2d");
    ctx?.drawImage(doc.bitmap, 0, 0);
  }, [doc]);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const view = useView.getState();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        view.zoomTo(view.zoom * Math.exp(-e.deltaY * 0.01), {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        view.panTo(view.x - e.deltaX, view.y - e.deltaY);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [doc]);

  useEffect(() => {
    const { setPeek } = useView.getState();
    const editable = (e: KeyboardEvent) =>
      e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const down = (e: KeyboardEvent) => {
      if (e.key === " " && !editable(e)) {
        e.preventDefault();
        setSpace(true);
      }
      if (e.key === "Alt") setPeek(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") setSpace(false);
      if (e.key === "Alt") setPeek(false);
    };
    const blur = () => {
      setSpace(false);
      setPeek(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // The labelled and smudged styles are drawn by the same code that exports, so the preview is exact.
  const base = useMemo(() => (doc ? bitmapToRgba(doc.bitmap) : null), [doc]);
  useEffect(() => {
    const target = preview.current;
    const ctx = target?.getContext("2d");
    if (!target || !ctx || !base) return;
    const marks = activeMarks(detections, edit, (c) => t(`cat.${c}`).toUpperCase());
    if (redactStyle === "solid" || marks.length === 0) {
      ctx.clearRect(0, 0, target.width, target.height);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const copy = {
        data: new Uint8ClampedArray(base.data),
        width: base.width,
        height: base.height,
      };
      renderMarks(copy, marks, redactStyle, barColor);
      ctx.putImageData(new ImageData(copy.data, copy.width, copy.height), 0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [base, detections, edit, redactStyle, barColor, t]);

  const words = useMemo(
    () =>
      (page?.lines ?? []).flatMap((line) => {
        const pad = Math.max(2, line.box.h * 0.12);
        return line.words.map((w, i) => ({
          key: `${line.box.y}:${i}:${w.box.x}`,
          box: {
            x: w.box.x - pad,
            y: line.box.y - pad,
            w: w.box.w + pad * 2,
            h: line.box.h + pad * 2,
          },
        }));
      }),
    [page],
  );

  if (!doc) return null;

  const local = (clientX: number, clientY: number): Point => {
    const rect = container.current?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  };

  const toImage = (clientX: number, clientY: number): Point => {
    const p = local(clientX, clientY);
    return { x: (p.x - x) / zoom, y: (p.y - y) / zoom };
  };

  const startPinch = () => {
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return;
    const view = useView.getState();
    const mid = midpoint(local(a.x, a.y), local(b.x, b.y));
    gesture.current = {
      kind: "pinch",
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      zoom: view.zoom,
      anchor: { x: (mid.x - view.x) / view.zoom, y: (mid.y - view.y) / view.zoom },
    };
    setDraft(null);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      startPinch();
      container.current?.setPointerCapture(e.pointerId);
      return;
    }
    if (pointers.current.size > 2) return;

    const view = { x, y };
    if (e.button === 1 || (e.button === 0 && space)) {
      gesture.current = { kind: "pan", start: { x: e.clientX, y: e.clientY }, view, moving: true };
      container.current?.setPointerCapture(e.pointerId);
    } else if (e.button === 0 && tool === "rect") {
      const p = toImage(e.clientX, e.clientY);
      gesture.current = { kind: "draw", start: p };
      setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
      container.current?.setPointerCapture(e.pointerId);
    } else if (e.button === 0) {
      // Not captured yet: a press that never moves must still reach the word under it.
      gesture.current = { kind: "pan", start: { x: e.clientX, y: e.clientY }, view, moving: false };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;

    if (g.kind === "pinch") {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const scale = Math.hypot(a.x - b.x, a.y - b.y) / g.distance;
      useView
        .getState()
        .pinchTo(g.zoom * scale, midpoint(local(a.x, a.y), local(b.x, b.y)), g.anchor);
    } else if (g.kind === "pan") {
      const dx = e.clientX - g.start.x;
      const dy = e.clientY - g.start.y;
      if (!g.moving) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        g.moving = true;
        container.current?.setPointerCapture(e.pointerId);
      }
      useView.getState().panTo(g.view.x + dx, g.view.y + dy);
    } else {
      const p = toImage(e.clientX, e.clientY);
      setDraft({
        x: Math.min(g.start.x, p.x),
        y: Math.min(g.start.y, p.y),
        w: Math.abs(p.x - g.start.x),
        h: Math.abs(p.y - g.start.y),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.kind === "pinch") {
      // The finger still down does nothing until it is lifted too.
      if (pointers.current.size === 0) gesture.current = null;
      ignoreClicksUntil.current = e.timeStamp + 400;
      return;
    }
    gesture.current = null;
    if (g?.kind === "pan" && g.moving) ignoreClicksUntil.current = e.timeStamp + 400;
    if (g?.kind === "draw" && draft && draft.w >= 4 && draft.h >= 4) addManual(draft);
    setDraft(null);
  };

  const off = new Set(edit.off);
  const fill = redactStyle === "solid" ? barFill(barColor) : "none";
  const cursor = space ? "grab" : tool === "rect" ? "crosshair" : "default";

  return (
    <div
      ref={container}
      role="region"
      aria-label={doc.name}
      className="relative min-h-0 flex-1 overflow-hidden bg-surface-2"
      style={{ cursor, touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={(e) => {
        if (e.timeStamp < ignoreClicksUntil.current) e.stopPropagation();
      }}
    >
      <div
        className={fitting ? "" : "will-change-transform"}
        style={{
          position: "absolute",
          width: doc.width,
          height: doc.height,
          transform: `translate(${x}px, ${y}px) scale(${zoom})`,
          transformOrigin: "0 0",
          boxShadow: "0 2px 18px rgb(0 0 0 / 0.25)",
        }}
      >
        <canvas
          ref={canvas}
          width={doc.width}
          height={doc.height}
          style={{ width: doc.width, height: doc.height, display: "block" }}
        />
        <canvas
          ref={preview}
          width={doc.width}
          height={doc.height}
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            width: doc.width,
            height: doc.height,
            pointerEvents: "none",
            opacity: peek ? 0 : 1,
          }}
        />
        <svg
          viewBox={`0 0 ${doc.width} ${doc.height}`}
          width={doc.width}
          height={doc.height}
          style={{ position: "absolute", inset: 0 }}
        >
          {tool === "select" &&
            !space &&
            words.map((w) => (
              <rect
                key={w.key}
                {...rectProps(w.box)}
                className="word-target"
                fill="transparent"
                onClick={() =>
                  toggleWordAt({ x: w.box.x + w.box.w / 2, y: w.box.y + w.box.h / 2 }, w.box)
                }
              />
            ))}

          {detections.map((d) =>
            d.boxes.map((b, i) => {
              const hidden = !off.has(d.id);
              return (
                <rect
                  key={`${d.id}:${i}`}
                  {...rectProps(b)}
                  rx={2}
                  pointerEvents="none"
                  fill={hidden && !peek ? fill : "none"}
                  stroke={CATEGORY_COLOR[d.category]}
                  strokeWidth={2}
                  strokeDasharray={d.confidence === "medium" || !hidden ? "6 4" : undefined}
                  strokeOpacity={hidden ? 1 : 0.55}
                  vectorEffect="non-scaling-stroke"
                />
              );
            }),
          )}

          {[...edit.words, ...edit.manual].map((m) => (
            <rect
              key={m.id}
              {...rectProps(m.box)}
              rx={2}
              fill={peek ? "none" : fill}
              stroke={selected === m.id ? "#f5b700" : "#6e56cf"}
              strokeWidth={selected === m.id ? 3 : 2}
              vectorEffect="non-scaling-stroke"
              onClick={(e) => {
                e.stopPropagation();
                selectMark(m.id);
              }}
            />
          ))}

          {draft && (
            <rect
              {...rectProps(draft)}
              fill="rgb(245 183 0 / 0.25)"
              stroke="#f5b700"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </div>
      <span className="sr-only">{t("tool.showOriginal")}</span>
    </div>
  );
}

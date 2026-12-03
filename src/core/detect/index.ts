import { maskValue, scanLines } from "pii-br";
import { boxesFor, buildLine } from "./text";
import type { Detection, OcrPage } from "./types";

export type { Box, Category, Confidence, Detection, OcrLine, OcrPage, OcrWord } from "./types";
export { CATEGORIES } from "./types";

export interface DetectOptions {
  // The person's own "always hide" list.
  terms?: string[];
}

// The system reader's box hugs the eyes and mouth; hair and ears identify someone too.
const FACE_MARGIN = 0.25;

export function faceDetections(page: OcrPage, label: string): Detection[] {
  return (page.faces ?? []).map((f, i) => {
    const x = Math.max(0, f.x - f.w * FACE_MARGIN);
    const y = Math.max(0, f.y - f.h * FACE_MARGIN * 1.4);
    return {
      id: `face:${i}`,
      category: "face",
      confidence: "high",
      text: "",
      boxes: [
        {
          x,
          y,
          w: Math.min(page.width, f.x + f.w * (1 + FACE_MARGIN)) - x,
          h: Math.min(page.height, f.y + f.h * (1 + FACE_MARGIN)) - y,
        },
      ],
      preview: label,
    };
  });
}

// The detectors live in pii-br; here each finding is tied to the boxes of its words.
export function detect(page: OcrPage, options: DetectOptions = {}): Detection[] {
  const lines = page.lines.filter((l) => l.words.length > 0).map(buildLine);
  const found = scanLines(
    lines.map((l) => l.text),
    { ocr: true, terms: options.terms ?? [] },
  );
  return found
    .map((f) => {
      const ctx = lines[f.line];
      const text = ctx?.text.slice(f.start, f.end) ?? "";
      return {
        id: `${f.type}:${f.line}:${f.start}`,
        category: f.type,
        confidence: f.confidence,
        text,
        boxes: ctx ? boxesFor(ctx, f.start, f.end) : [],
        preview: maskValue(text, f.type),
      };
    })
    .filter((d) => d.boxes.length > 0);
}

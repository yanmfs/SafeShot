import type { Box, OcrLine, OcrWord } from "./types";

export interface WordSpan {
  start: number;
  end: number;
  word: OcrWord;
}

export interface LineCtx {
  line: OcrLine;
  text: string;
  spans: WordSpan[];
}

export function buildLine(line: OcrLine): LineCtx {
  const spans: WordSpan[] = [];
  let text = "";
  for (const word of line.words) {
    if (text !== "") text += " ";
    spans.push({ start: text.length, end: text.length + word.text.length, word });
    text += word.text;
  }
  return { line, text, spans };
}

// Boxes use the line height so redaction bars look uniform, and are padded a little.
export function boxesFor(ctx: LineCtx, start: number, end: number): Box[] {
  const hit = ctx.spans.filter((s) => s.end > start && s.start < end);
  const first = hit[0];
  const last = hit[hit.length - 1];
  if (!first || !last) return [];

  const slice = (s: WordSpan, from: number, to: number) => {
    const len = Math.max(1, s.end - s.start);
    const left = s.word.box.x + (s.word.box.w * (Math.max(from, s.start) - s.start)) / len;
    const right = s.word.box.x + (s.word.box.w * (Math.min(to, s.end) - s.start)) / len;
    return [left, right] as const;
  };
  const [left] = slice(first, start, end);
  const [, right] = slice(last, start, end);
  const { y, h } = ctx.line.box;
  const pad = Math.max(2, h * 0.12);
  return [{ x: left - pad, y: y - pad, w: right - left + pad * 2, h: h + pad * 2 }];
}

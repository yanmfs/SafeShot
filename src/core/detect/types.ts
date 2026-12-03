import { PII_TYPES } from "pii-br";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OcrWord {
  text: string;
  box: Box;
}

export interface OcrLine {
  words: OcrWord[];
  box: Box;
}

export interface OcrPage {
  width: number;
  height: number;
  lines: OcrLine[];
  // Only the system readers find faces; Tesseract leaves this empty.
  faces?: Box[];
}

// The text types come from pii-br; QR codes and faces are found in the picture itself.
export const CATEGORIES = [...PII_TYPES, "qr", "face"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Confidence = "high" | "medium";

export interface Detection {
  id: string;
  category: Category;
  confidence: Confidence;
  // Kept in memory only, never logged or persisted.
  text: string;
  boxes: Box[];
  preview: string;
}

import type { Lang } from "../../i18n";
import type { ThemeSetting } from "../../settings";

// What the small window in the corner shows. It only ever holds names of categories, never data.
export interface AlertData {
  kind: "found" | "done" | "failed" | "info";
  title: string;
  detail: string;
  theme: ThemeSetting;
  lang: Lang;
  labels: { cover: string; review: string; ok: string; close: string };
}

export function parseAlert(raw: string | null): AlertData | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return typeof data === "object" && data !== null && "kind" in data ? (data as AlertData) : null;
  } catch {
    return null;
  }
}

// "CPF, Telefone e Pix", or the first three and how many more.
export function listNames(names: string[], and: string, more: (count: number) => string): string {
  if (names.length <= 1) return names.join("");
  if (names.length <= 3) return `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`;
  return `${names.slice(0, 3).join(", ")} ${more(names.length - 3)}`;
}

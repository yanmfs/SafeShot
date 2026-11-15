import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import ptBR from "../src/i18n/pt-BR.json";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("translations", () => {
  it("have the same keys in both languages", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ptBR).sort());
  });

  it("use the same placeholders in both languages", () => {
    for (const [key, text] of Object.entries(ptBR)) {
      expect(placeholders(en[key as keyof typeof en]), key).toEqual(placeholders(text));
    }
  });
});

import { describe, expect, it } from "vitest";
import { listNames, parseAlert } from "../src/features/background/alertData";

const more = (count: number) => `e mais ${count}`;

describe("alert summary", () => {
  it("names one, two or three kinds of data in a sentence", () => {
    expect(listNames(["CPF"], "e", more)).toBe("CPF");
    expect(listNames(["CPF", "Pix"], "e", more)).toBe("CPF e Pix");
    expect(listNames(["CPF", "Pix", "Telefone"], "e", more)).toBe("CPF, Pix e Telefone");
  });

  it("names the first three and counts the rest", () => {
    expect(listNames(["CPF", "Pix", "Telefone", "E-mail", "CEP"], "e", more)).toBe(
      "CPF, Pix, Telefone e mais 2",
    );
  });

  it("ignores an address that does not carry an alert", () => {
    expect(parseAlert(null)).toBeNull();
    expect(parseAlert("not json")).toBeNull();
    expect(parseAlert("[1,2]")).toBeNull();
    expect(parseAlert('{"kind":"done","title":"ok"}')?.kind).toBe("done");
  });
});

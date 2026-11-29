// Usage: node scripts/screenshots.mjs [baseUrl]  (serve a build first, e.g. `pnpm preview:web`
// and http://localhost:4173/SafeShot)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:4173";
const out = "docs/shots";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
for (const os of ["macos", "windows"]) {
  for (const scheme of ["light", "dark"]) {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 800 },
      colorScheme: scheme,
      deviceScaleFactor: 2,
      locale: "pt-BR",
    });
    // The desktop app has no share sheet; the browser running the script might.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "canShare", { value: undefined }),
    );
    await page.goto(`${base}/?os=${os}`);
    await page.getByRole("button", { name: "Abrir imagem" }).waitFor();
    await page.screenshot({ path: `${out}/${os}-${scheme}-empty.png` });

    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: "Abrir imagem" }).click(),
    ]);
    await chooser.setFiles(`tests/fixtures/shots/form-${scheme}.png`);
    await page.getByText("Dados encontrados").first().waitFor();
    await page.getByRole("heading", { name: /^CPF/ }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${os}-${scheme}-main.png` });
    await page.close();
  }
}

// The web version on a phone: touch layout, share button first.
for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: scheme,
    locale: "pt-BR",
  });
  await context.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = () => Promise.resolve();
  });
  const page = await context.newPage();
  await page.goto(`${base}/`);
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Abrir imagem" }).click(),
  ]);
  await chooser.setFiles(`tests/fixtures/shots/chat-${scheme}.png`);
  await page.getByRole("heading", { name: /^CPF/ }).waitFor({ timeout: 60000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/mobile-${scheme}-main.png` });
  await context.close();
}
// The alert of the installed app when a new screenshot has personal data.
for (const theme of ["light", "dark"]) {
  const alert = {
    kind: "found",
    title: "Este print tem dados pessoais",
    detail: "CPF, Pix, Telefone e mais 1",
    theme,
    lang: "pt-BR",
    labels: { cover: "Cobrir e copiar", review: "Revisar", ok: "Entendi", close: "Fechar" },
  };
  const page = await browser.newPage({
    viewport: { width: 384, height: 136 },
    deviceScaleFactor: 2,
  });
  await page.goto(`${base}/?alert=${encodeURIComponent(JSON.stringify(alert))}`);
  await page.getByRole("button", { name: "Cobrir e copiar" }).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/alert-${theme}.png`, omitBackground: true });
  await page.close();
}
await browser.close();

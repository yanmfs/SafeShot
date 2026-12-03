<p align="center">
  <img src="docs/banner.en.png" alt="SafeShot" width="100%">
</p>

<p align="center"><a href="https://yanmfs.github.io/SafeShot/">Use it in the browser or on your phone</a> · <a href="../../releases/latest">Download</a> · <a href="README.md">Português</a></p>

<p align="center"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="platform Windows | macOS | Linux | Web" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Web-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="100% offline" src="https://img.shields.io/badge/100%25-offline-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="built with Tauri 2" src="https://img.shields.io/badge/built%20with-Tauri%202-d19a00?style=flat-square&labelColor=1b1f27"></p>

Hide CPF, phone numbers, e-mail, Pix keys and other sensitive data in screenshots before you share them. Built for Brazilian data: CPF, CNPJ (including the alphanumeric one), RG, Pix key, license plate, CEP, area code.

![SafeShot](docs/demo.gif)

| Light                                                            | Dark                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| ![SafeShot window, light theme](docs/shots/macos-light-main.png) | ![SafeShot window, dark theme](docs/shots/macos-dark-main.png) |

## An alert when you take a screenshot

Installed on a computer, SafeShot stays in the menu bar (on Windows and Linux, in the icon next to the clock) and looks at each new screenshot: the ones the system saves to the Desktop or the screenshots folder and the ones copied to the clipboard. When it finds personal data, an alert shows up in the corner of the screen:

- **Cover and copy:** covers everything it found, checks the image and leaves the covered version on the clipboard, ready to paste in the chat.
- **Review:** opens the screenshot in SafeShot so you can adjust it first.

A screenshot without personal data passes quietly. On a Mac, SafeShot tells screenshots apart by the tag the system puts on every capture, so other pictures saved to the Desktop do not raise an alert. The alert only names the kind of data ("CPF, Pix and Phone"), never the value. Both the alert and the start with the computer can be turned off in the settings or in the menu bar icon.

|                                                Alert, light theme                                                |                                               Alert, dark theme                                                |
| :--------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------: |
| <img src="docs/shots/alert-light.png" alt="SafeShot alert in the corner of the screen, light theme" width="384"> | <img src="docs/shots/alert-dark.png" alt="SafeShot alert in the corner of the screen, dark theme" width="384"> |

## On your phone, nothing to install

Screenshots are usually taken on a phone, so SafeShot also runs in the browser: open **<https://yanmfs.github.io/SafeShot/>**, pick the screenshot from your gallery and tap **Send** to hand the covered image straight to WhatsApp, e-mail or another app. The reading happens on the device itself, the page cannot send anything out (the same security policy as the installed app) and, after the first use, it works offline.

- **Android (Chrome):** tap "Install" at the top of the page. SafeShot then shows up in the **Share** menu of any app: share the screenshot with it and the reading starts right away.
- **iPhone (Safari):** Share → "Add to Home Screen". iOS does not let web apps appear in the Share menu, so open SafeShot and pick the screenshot from your gallery.

On Android the shortest path is to tap **Share** on the thumbnail that shows up right after the screenshot and pick SafeShot. The automatic alert exists only on the computer: iOS does not let any app look at screenshots in the background, and on Android that takes a native app, which is on the roadmap.

|                                       Phone, light theme                                        |                                       Phone, dark theme                                       |
| :---------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------: |
| <img src="docs/shots/mobile-light-main.png" alt="SafeShot on a phone, light theme" width="280"> | <img src="docs/shots/mobile-dark-main.png" alt="SafeShot on a phone, dark theme" width="280"> |

## How it works

<p align="center">
  <img src="docs/how-it-works.svg" alt="SafeShot finds CPF, Pix and phone numbers, covers each one the way you choose and shows a preview equal to the saved file." width="100%">
</p>

## Highlights

- **Finds it for you:** CPF (even the half-hidden one on receipts), CNPJ, phone numbers, e-mail, Pix keys, cards with CVV and expiry, bank slips, balances, verification codes sent by SMS, plates, RENAVAM, CEP, locations, IMEI, tracking codes, crypto wallets, health data, QR codes, faces and more, reading the image on your device.
- **An alert when you take a screenshot:** the app stays in the menu bar and, when a new screenshot has personal data, offers to cover and copy it in one click.
- **Three ways to hide:** a solid bar (the safest), a labelled bar ("CPF", "Phone"…) or a soft smudge that the app reads again and turns into a bar if anything can still be read.
- **A preview that equals the result**, and a pixel check of the exported file before it is handed over. The message after copying or saving says how many items were covered, or warns you when nothing was.
- **A global shortcut** for "screenshot → shortcut → review → paste in the chat", and a queue for several screenshots.
- **On the computer and on the phone:** an app for Windows, macOS and Linux, and a web version that installs on a phone and takes screenshots from the Share menu.
- **Nothing leaves the device:** no telemetry and no network.

## Why it exists

Before sending a screenshot I used to open an editor and cross everything out by hand, and sometimes I missed something or used a blur that can be reversed. SafeShot finds the data on its own, including the Brazilian kinds that foreign tools do not know, and exports a copy with solid bars and no metadata.

## Install with Homebrew (macOS)

```sh
brew install --cask yanmfs/tap/safeshot
```

This installs the same universal macOS app provided in Releases, for Apple Silicon and Intel. Update with `brew update` followed by `brew upgrade --cask yanmfs/tap/safeshot`. See **First launch** below if macOS asks you to confirm opening the app.

## Download

Get the installer from the [Releases](../../releases) page:

- **macOS:** `SafeShot_x.y.z_universal.dmg`
- **Windows:** `SafeShot_x.y.z_x64-setup.exe`
- **Linux:** `SafeShot_x.y.z_amd64.AppImage` (any distribution) or `SafeShot_x.y.z_amd64.deb` (Debian, Ubuntu and derivatives)

## First launch

The app is not signed with a paid certificate because it is a free personal project, so the system shows a warning the first time.

**macOS:** open the `.dmg`, drag SafeShot to Applications and open it. If the system blocks it, go to System Settings → Privacy & Security and click "Open Anyway". If you see "is damaged", run this in Terminal:

```sh
xattr -cr /Applications/SafeShot.app
```

The first time the screenshot alert is on, macOS may ask to let SafeShot see the Desktop: that is where new screenshots appear.

**Windows:** the installer does not ask for administrator rights. If SmartScreen shows up, click "More info" and then "Run anyway".

**Linux:** make the `.AppImage` executable (`chmod +x SafeShot_*.AppImage`) and open it, or install the `.deb` with `sudo apt install ./SafeShot_*.deb`. On Linux the reading always uses Tesseract.

## How to use

1. Drop one or more screenshots on the window, paste with `Ctrl/⌘+V` or open files (PNG, JPG, WEBP, BMP, GIF; HEIC on macOS). You can also take the screenshot to the clipboard and press the global shortcut (`Ctrl+Alt+Shift+S` on Windows, `⌃⌥⌘S` on macOS): SafeShot opens with the image and starts reading it.
2. Wait for the text reading (a few seconds). Findings show up on the image and in the list, already marked to hide.
3. Review: untick what you want to keep, click any word to hide it, or draw rectangles with `R`.
4. Pick how to hide on the toolbar: **Bar** (one flat colour, the default), **Label** (a bar that says "CPF", "Phone"…) or **Smudge** (a soft patch). The preview on screen is exactly what gets saved.
5. Copy with `Ctrl/⌘+C` or save with `Ctrl/⌘+S`. The saved file is named `<original>-safeshot.png` (or `.jpg` if you pick JPEG in the settings); the original is never changed.
6. Check the image before sending. Holding `Alt` (or the eye button) shows the original for comparison.
7. With several files, "Next" moves to the next image in line; each one is reviewed and exported on its own.

On a phone: drag with one finger to move the image, pinch with two to zoom and tap a word to cover or uncover it. The list of findings sits below the image and **Send** opens the system's share sheet.

## What it does and does not do

It reads the text in the image on your computer (with the system's own reader, Vision on macOS and Windows OCR, and Tesseract in Portuguese and English as a fallback) and looks for CPF, CNPJ, RG and other document numbers found next to a keyword (CNH, voter ID, CTPS, RENAVAM, chassis number), PIS, CNS, phone numbers with a valid area code, e-mail, CEP, addresses, Pix keys and Pix copy-and-paste codes, cards (Luhn-checked) with CVV and expiry, SMS and WhatsApp verification codes, passwords and wallet recovery phrases, bank branch, account and IBAN, boleto typed lines and NF-e keys (checked digit by digit), balances and salaries, license plates, birth dates, labelled names (including the "To" of Pix receipts), CID codes and labelled health data, GPS coordinates, IMEI, MAC and serial numbers, Correios tracking codes, crypto wallets, @ handles, IPs, known credential formats and URLs with secrets, QR codes, barcodes and faces, plus your own list of terms to always hide. Export uses solid bars (black, white or gray), strips metadata and checks the pixels of the generated image before handing it over.

The text detectors live in the [pii-br](https://github.com/yanmfs/pii-br) library, which also hides personal data in logs and any other text.

It does not:

- Guarantee it finds everything. OCR struggles with very small text, noisy backgrounds or decorative fonts, and medium-confidence items show a "Check" tag. The final call is yours.
- Offer ordinary blur or pixelation, on purpose: both spread the pixels of the text and can be partly reversed. "Smudge" is something else: it keeps only four tones per stretch, never the shape of the letters, and the app reads the result again and turns whatever can still be read into a solid bar. For very sensitive data the bar is still the safest choice.
- Read what a QR code says. It covers the whole code instead, and marks it to hide because a QR can hold data like a boarding pass or a Pix payment.
- Make JPEG as precise as PNG: in JPEG the bars grow to 16-pixel blocks so compression leaves no trace of what is underneath. For text, prefer PNG.
- Find faces everywhere: they come from the system reader, so they work on macOS and Windows but not on Linux, in the web version or with "Always Tesseract". Signatures and other information that is not text are up to you: use the rectangle.
- Offer the global shortcut or the system's text reader in the web version: it reads with Tesseract, which is a little slower. For "screenshot → shortcut → paste", use the installed app.

## Privacy

Nothing leaves your computer: OCR runs locally (system reader or Tesseract, with files bundled in the app) and the webview security policy blocks external connections. No image is written to disk beyond the export you ask for, there is no history, and logs never hold recognized text.

The screenshot alert also runs only on the computer: SafeShot reads the new screenshot in memory, keeps no copy and no history, and what goes to the clipboard is the covered version you asked for.

The web version works the same way: the page and the reader's files come from GitHub Pages, and the page's security policy only allows connections to the site itself, so the image has no way to leave the device. The browser keeps the page and the reader's files to work offline, never the images. The one exception is a screenshot received through Android's Share menu: it waits in the browser until the page opens and is deleted right after.

## Run locally

Requirements: Node.js LTS, pnpm, Rust (stable) and, on macOS, the Xcode Command Line Tools.

```sh
pnpm install
pnpm tauri dev
pnpm test
```

Web version: `pnpm build:web` and `pnpm preview:web`, then open <http://localhost:4173/SafeShot/>.

## Roadmap

- Find signatures in photos of documents.
- Screenshot alerts on Android, with a native app.
- Take screenshots from the Share menu in the installed app too.

## Contributing

Issues and pull requests are welcome.

## License

[MIT](LICENSE)

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Alert } from "./features/background/Alert";
import "./styles/index.css";

// Only the web version has a service worker: it keeps the page and the OCR files for offline use and
// receives images shared from other apps. The desktop app ships its files.
if (import.meta.env.MODE === "web" && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("./sw.js").catch(() => undefined);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {new URLSearchParams(location.search).has("alert") ? <Alert /> : <App />}
  </StrictMode>,
);

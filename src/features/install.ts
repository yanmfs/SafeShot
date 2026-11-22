import { create } from "zustand";
import { isTauri } from "../platform";

// Chrome and Edge offer this when the web version can be installed; Safari never does.
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const useInstall = create<{ prompt: InstallPrompt | null }>(() => ({ prompt: null }));

if (!isTauri) {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    useInstall.setState({ prompt: e as InstallPrompt });
  });
  window.addEventListener("appinstalled", () => useInstall.setState({ prompt: null }));
}

export async function install(): Promise<void> {
  const { prompt } = useInstall.getState();
  if (!prompt) return;
  await prompt.prompt();
  await prompt.userChoice;
  useInstall.setState({ prompt: null });
}

// Phones and tablets: the share sheet beats the clipboard, and shortcuts mean nothing.
export const touchFirst = window.matchMedia("(pointer: coarse)").matches;

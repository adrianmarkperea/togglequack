import { showToast } from "../components/toast.js";

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard!");
  } catch {
    showToast("Failed to copy");
  }
}

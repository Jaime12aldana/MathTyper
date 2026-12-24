import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile, writeTextFile } from "@tauri-apps/plugin-fs";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (isTauriRuntime()) {
    try {
      await writeText(text);
      return;
    } catch {
      // Fall through to web clipboard API
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

export async function saveTextWithDialog(
  content: string,
  defaultFileName: string,
  extension: string,
  filterName: string
): Promise<boolean> {
  if (isTauriRuntime()) {
    const filePath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions: [extension] }],
    });
    if (!filePath) return false;
    await writeTextFile(filePath, content);
    return true;
  }

  // Browser download fallback
  const blob = new Blob([content], { type: "image/svg+xml;charset=utf-8" });
  triggerBrowserDownload(blob, defaultFileName);
  return true;
}

export async function saveBinaryWithDialog(
  bytes: Uint8Array,
  defaultFileName: string,
  extension: string,
  filterName: string,
  mimeType: string
): Promise<boolean> {
  if (isTauriRuntime()) {
    const filePath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions: [extension] }],
    });
    if (!filePath) return false;
    await writeFile(filePath, bytes);
    return true;
  }

  const blob = new Blob([bytes.slice()], { type: mimeType });
  triggerBrowserDownload(blob, defaultFileName);
  return true;
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

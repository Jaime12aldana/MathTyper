import { Image as TauriImage } from "@tauri-apps/api/image";
import { readText, writeImage, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeFile, writeTextFile } from "@tauri-apps/plugin-fs";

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

export async function readTextFromClipboard(): Promise<string> {
  if (isTauriRuntime()) {
    try {
      const txt = await readText();
      if (typeof txt === "string") return txt;
    } catch {
      // Fall through to web clipboard API
    }
  }

  if (navigator.clipboard && navigator.clipboard.readText) {
    return navigator.clipboard.readText();
  }

  return "";
}

/**
 * Copies a rendered PNG image directly to the system clipboard.
 * Uses Tauri's native RGBA clipboard image API (no temp files required)
 * with a Web ClipboardItem fallback for browser dev mode.
 */
export async function copyPngToClipboard(
  rgba: Uint8Array,
  width: number,
  height: number,
  pngBlob: Blob
): Promise<void> {
  if (isTauriRuntime()) {
    const tauriImg = await TauriImage.new(rgba, width, height);
    try {
      await writeImage(tauriImg);
      return;
    } finally {
      await tauriImg.close();
    }
  }

  if (navigator.clipboard && typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    return;
  }

  throw new Error("Image clipboard is not supported in this browser environment");
}

export async function saveTextWithDialog(
  content: string,
  defaultFileName: string,
  extension: string,
  filterName: string,
  mimeType = "text/plain;charset=utf-8"
): Promise<string | null> {
  if (isTauriRuntime()) {
    const filePath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions: [extension] }],
    });
    if (!filePath) return null;
    await writeTextFile(filePath, content);
    return filePath;
  }

  const blob = new Blob([content], { type: mimeType });
  triggerBrowserDownload(blob, defaultFileName);
  return defaultFileName;
}

export async function openMarkdownWithDialog(): Promise<{ name: string; content: string } | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        { name: "Markdown / LaTeX", extensions: ["md", "tex", "txt"] },
      ],
    });
    if (!selected || Array.isArray(selected)) return null;
    const content = await readTextFile(selected);
    const name = selected.split(/[\\/]/).pop() ?? selected;
    return { name, content };
  }

  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".md,.tex,.txt,text/markdown,text/plain";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const content = await file.text();
      resolve({ name: file.name, content });
    };
    input.click();
  });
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

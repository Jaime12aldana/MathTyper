import React, { useCallback, useEffect, useRef, useState } from "react";
import { Toolbar } from "./components/Toolbar";
import { MathCanvas, type MathCanvasHandle } from "./components/MathCanvas";
import { ExportBar } from "./components/ExportBar";
import type {
  CopyFormat,
  EditorCommand,
  EquationHistoryItem,
  MatrixKind,
  PngExportOptions,
  TabId,
} from "./types/math";
import {
  buildMatrixLatex,
  formatForClipboard,
  latexToPngBytes,
  latexToStandaloneSvg,
  normalizeLatexForExport,
} from "./utils/latexExport";
import {
  copyTextToClipboard,
  saveBinaryWithDialog,
  saveTextWithDialog,
} from "./utils/nativeBridge";

const HISTORY_STORAGE_KEY = "mathtyper.history.v1";

function loadHistory(): EquationHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [latex, setLatex] = useState<string>("");
  const [copyFormat, setCopyFormat] = useState<CopyFormat>("latex");
  const [autoItalic, setAutoItalic] = useState<boolean>(true);
  const [fontFamily, setFontFamily] = useState<string>("KaTeX_Main, serif");
  const [fontSize, setFontSize] = useState<number>(34);
  const [pngOptions, setPngOptions] = useState<PngExportOptions>({
    scale: 3,
    background: "transparent",
    padding: 14,
  });
  const [history, setHistory] = useState<EquationHistoryItem[]>(loadHistory);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canvasRef = useRef<MathCanvasHandle>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
    }, 2400);
  }, []);

  const recordHistory = useCallback((rawLatex: string) => {
    const cleaned = normalizeLatexForExport(rawLatex);
    if (!cleaned) return;
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.latex !== cleaned);
      const next: EquationHistoryItem[] = [
        { id: `${Date.now()}`, latex: cleaned, timestamp: Date.now() },
        ...filtered,
      ].slice(0, 30);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }, []);

  const handleInsertLatex = useCallback((snippet: string) => {
    canvasRef.current?.insertLatex(snippet);
  }, []);

  const handleInsertMatrix = useCallback((kind: MatrixKind, rows: number, cols: number) => {
    const matrixLatex = buildMatrixLatex(kind, rows, cols);
    canvasRef.current?.insertLatex(matrixLatex);
  }, []);

  const handleCommand = useCallback((cmd: EditorCommand) => {
    canvasRef.current?.runCommand(cmd);
  }, []);

  const handleApplyColor = useCallback((hex: string) => {
    canvasRef.current?.applyColor(hex);
  }, []);

  const handleApplyBgColor = useCallback((hex: string) => {
    canvasRef.current?.applyBackgroundColor(hex);
  }, []);

  const handleCopyPrimary = useCallback(async () => {
    const payload = formatForClipboard(latex, copyFormat);
    if (!payload) return;
    try {
      await copyTextToClipboard(payload);
      recordHistory(latex);
      const label =
        copyFormat === "latex"
          ? "LaTeX copied to clipboard"
          : copyFormat === "mathml"
            ? "MathML copied to clipboard"
            : `Formatted ${copyFormat} LaTeX copied`;
      showToast(label);
    } catch (err) {
      showToast(`Clipboard error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [copyFormat, latex, recordHistory, showToast]);

  const handleCopySvg = useCallback(async () => {
    if (!latex.trim()) return;
    try {
      const { svg } = latexToStandaloneSvg(latex, { paddingPx: 12 });
      await copyTextToClipboard(svg);
      recordHistory(latex);
      showToast("Standalone SVG copied to clipboard");
    } catch (err) {
      showToast(`SVG error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [latex, recordHistory, showToast]);

  const handleExportSvg = useCallback(async () => {
    if (!latex.trim()) return;
    try {
      const { svg } = latexToStandaloneSvg(latex, {
        paddingPx: pngOptions.padding,
        background: pngOptions.background,
      });
      const saved = await saveTextWithDialog(svg, "equation.svg", "svg", "SVG Image");
      if (saved) {
        recordHistory(latex);
        showToast("Saved SVG file");
      }
    } catch (err) {
      showToast(`Export SVG failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [latex, pngOptions.background, pngOptions.padding, recordHistory, showToast]);

  const handleExportPng = useCallback(async () => {
    if (!latex.trim()) return;
    try {
      const { bytes, width, height } = await latexToPngBytes(latex, pngOptions);
      const saved = await saveBinaryWithDialog(
        bytes,
        "equation.png",
        "png",
        "PNG Image",
        "image/png"
      );
      if (saved) {
        recordHistory(latex);
        showToast(`Saved PNG (${width}×${height}px)`);
      }
    } catch (err) {
      showToast(`Export PNG failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [latex, pngOptions, recordHistory, showToast]);

  // Global keyboard shortcuts for rapid workflow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        const key = e.key.toLowerCase();
        if (key === "c") {
          e.preventDefault();
          void handleCopyPrimary();
        } else if (key === "s") {
          e.preventDefault();
          void handleExportSvg();
        } else if (key === "p") {
          e.preventDefault();
          void handleExportPng();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleCopyPrimary, handleExportPng, handleExportSvg]);

  return (
    <div className="mt-app">
      <Toolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onInsertLatex={handleInsertLatex}
        onInsertMatrix={handleInsertMatrix}
        onCommand={handleCommand}
        onApplyColor={handleApplyColor}
        onApplyBgColor={handleApplyBgColor}
        autoItalic={autoItalic}
        fontFamily={fontFamily}
        onFontFamilyChange={setFontFamily}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
      />

      <main className="mt-workspace">
        <MathCanvas
          ref={canvasRef}
          value={latex}
          onChange={setLatex}
          fontSize={fontSize}
          fontFamily={fontFamily}
          autoItalic={autoItalic}
          onToggleAutoItalic={() => setAutoItalic((v) => !v)}
        />
      </main>

      <ExportBar
        latex={latex}
        onLatexChange={setLatex}
        copyFormat={copyFormat}
        onCopyFormatChange={setCopyFormat}
        onCopyPrimary={handleCopyPrimary}
        onCopySvg={handleCopySvg}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        pngOptions={pngOptions}
        onPngOptionsChange={setPngOptions}
        history={history}
        onLoadHistory={(eq) => canvasRef.current?.setLatex(eq)}
        onClearHistory={() => {
          setHistory([]);
          localStorage.removeItem(HISTORY_STORAGE_KEY);
        }}
        statusMessage={statusMessage}
      />
    </div>
  );
};

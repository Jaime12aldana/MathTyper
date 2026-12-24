import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Toolbar } from "./components/Toolbar";
import { MathCanvas, type MathCanvasHandle } from "./components/MathCanvas";
import { ExportBar } from "./components/ExportBar";
import type {
  DelimiterStyle,
  EditorCommand,
  EquationHistoryItem,
  EquationLine,
  ExportTarget,
  MatrixKind,
  PngExportOptions,
  TabId,
} from "./types/math";
import {
  buildMatrixLatex,
  formatLinesForClipboard,
  latexToPngBytes,
  latexToStandaloneSvg,
  normalizeLatexForExport,
  parseMultilineLatexInput,
} from "./utils/latexExport";
import {
  copyPngToClipboard,
  copyTextToClipboard,
  openMarkdownWithDialog,
  saveBinaryWithDialog,
  saveTextWithDialog,
} from "./utils/nativeBridge";

const HISTORY_STORAGE_KEY = "mathtyper.history.v2";

let lineSeq = 1;
function makeLine(latex = ""): EquationLine {
  lineSeq += 1;
  return { id: `line-${lineSeq}`, latex };
}

function loadHistory(): EquationHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && Array.isArray(item.lines))
      .slice(0, 30);
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const initialLine = useMemo(() => makeLine(""), []);
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [lines, setLines] = useState<EquationLine[]>([initialLine]);
  const [activeLineId, setActiveLineId] = useState<string>(initialLine.id);

  const [exportTarget, setExportTarget] = useState<ExportTarget>("notion");
  const [delimiterStyle, setDelimiterStyle] = useState<DelimiterStyle>("inline");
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

  const rawLatexLines = useMemo(() => lines.map((l) => l.latex), [lines]);
  const rawLinesText = useMemo(() => rawLatexLines.join("\n"), [rawLatexLines]);
  const nonEmptyLineCount = useMemo(
    () => rawLatexLines.filter((l) => l.trim().length > 0).length,
    [rawLatexLines]
  );

  const recordHistory = useCallback((sourceLines: string[]) => {
    const cleaned = sourceLines
      .map((l) => normalizeLatexForExport(l))
      .filter((l) => l.length > 0);
    if (cleaned.length === 0) return;

    const signature = cleaned.join("\n");
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.lines.join("\n") !== signature);
      const next: EquationHistoryItem[] = [
        { id: `${Date.now()}`, lines: cleaned, timestamp: Date.now() },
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

  const handleLineChange = useCallback((id: string, latex: string) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, latex } : line)));
  }, []);

  const handleAddLineAfter = useCallback((id: string) => {
    const newLine = makeLine("");
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return [...prev, newLine];
      const next = [...prev];
      next.splice(idx + 1, 0, newLine);
      return next;
    });
    setActiveLineId(newLine.id);
    canvasRef.current?.focusLine(newLine.id, "start");
  }, []);

  const handleRemoveLine = useCallback((id: string) => {
    setLines((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const next = prev.filter((l) => l.id !== id);
      const fallback = next[Math.max(0, idx - 1)];
      setActiveLineId(fallback.id);
      canvasRef.current?.focusLine(fallback.id, "end");
      return next;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    const fresh = makeLine("");
    setLines([fresh]);
    setActiveLineId(fresh.id);
    canvasRef.current?.focusLine(fresh.id, "start");
  }, []);

  const handleRawLinesTextChange = useCallback(
    (text: string) => {
      const parsed = parseMultilineLatexInput(text);
      setLines((prev) => {
        const next = parsed.map((latex, idx) =>
          prev[idx] ? { ...prev[idx], latex } : makeLine(latex)
        );
        if (!next.some((l) => l.id === activeLineId) && next[0]) {
          setActiveLineId(next[0].id);
        }
        return next;
      });
    },
    [activeLineId]
  );

  const handleLoadHistory = useCallback((savedLines: string[]) => {
    const restored = (savedLines.length > 0 ? savedLines : [""]).map((l) => makeLine(l));
    setLines(restored);
    setActiveLineId(restored[0].id);
    canvasRef.current?.focusLine(restored[0].id, "end");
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

  const handleCopySingleLine = useCallback(
    async (lineLatex: string) => {
      const payload = normalizeLatexForExport(lineLatex);
      if (!payload) return;
      try {
        await copyTextToClipboard(payload);
        showToast("Línea copiada (LaTeX puro)");
      } catch (err) {
        showToast(`Clipboard error: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [showToast]
  );

  const handleCopyPrimary = useCallback(async () => {
    const payload = formatLinesForClipboard(rawLatexLines, exportTarget, delimiterStyle);
    if (!payload) return;
    try {
      await copyTextToClipboard(payload);
      recordHistory(rawLatexLines);
      const countText = nonEmptyLineCount > 1 ? ` (${nonEmptyLineCount} líneas)` : "";
      if (exportTarget === "notion") {
        showToast(
          `Copiado para Notion (${delimiterStyle === "inline" ? "$...$" : "$$...$$"})${countText}`
        );
      } else if (exportTarget === "obsidian") {
        showToast(
          `Copiado para Obsidian (${delimiterStyle === "inline" ? "$...$" : "$$...$$"})${countText}`
        );
      } else {
        showToast(`LaTeX puro copiado${countText}`);
      }
    } catch (err) {
      showToast(`Clipboard error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [delimiterStyle, exportTarget, nonEmptyLineCount, rawLatexLines, recordHistory, showToast]);

  const handleCopyPng = useCallback(async () => {
    if (nonEmptyLineCount === 0) return;
    try {
      const { rgba, blob, width, height } = await latexToPngBytes(rawLatexLines, pngOptions);
      await copyPngToClipboard(rgba, width, height, blob);
      recordHistory(rawLatexLines);
      showToast(`PNG copiado al portapapeles (${width}×${height}px)`);
    } catch (err) {
      showToast(`Error al copiar PNG: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [nonEmptyLineCount, pngOptions, rawLatexLines, recordHistory, showToast]);

  const handleSaveMarkdown = useCallback(async () => {
    const content = formatLinesForClipboard(rawLatexLines, exportTarget, delimiterStyle);
    if (!content) return;
    try {
      const savedPath = await saveTextWithDialog(
        content,
        "formulas.md",
        "md",
        "Markdown Formula File",
        "text/markdown;charset=utf-8"
      );
      if (savedPath) {
        recordHistory(rawLatexLines);
        const fileName = savedPath.split(/[\\/]/).pop() ?? savedPath;
        showToast(`Guardado: ${fileName}`);
      }
    } catch (err) {
      showToast(`Error al guardar .md: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [delimiterStyle, exportTarget, rawLatexLines, recordHistory, showToast]);

  const handleOpenMarkdown = useCallback(async () => {
    try {
      const file = await openMarkdownWithDialog();
      if (!file) return;
      const parsed = parseMultilineLatexInput(file.content);
      const restored = (parsed.length > 0 ? parsed : [""]).map((l) => makeLine(l));
      setLines(restored);
      setActiveLineId(restored[0].id);
      canvasRef.current?.focusLine(restored[0].id, "end");
      showToast(`Abierto: ${file.name} (${restored.length} ${restored.length === 1 ? "línea" : "líneas"})`);
    } catch (err) {
      showToast(`Error al abrir archivo: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [showToast]);

  const handleExportSvg = useCallback(async () => {
    if (nonEmptyLineCount === 0) return;
    try {
      const { svg } = latexToStandaloneSvg(rawLatexLines, {
        paddingPx: pngOptions.padding,
        background: pngOptions.background,
      });
      const saved = await saveTextWithDialog(
        svg,
        "equation.svg",
        "svg",
        "SVG Image",
        "image/svg+xml;charset=utf-8"
      );
      if (saved) {
        recordHistory(rawLatexLines);
        showToast("Archivo SVG guardado");
      }
    } catch (err) {
      showToast(`Export SVG failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [
    nonEmptyLineCount,
    pngOptions.background,
    pngOptions.padding,
    rawLatexLines,
    recordHistory,
    showToast,
  ]);

  const handleExportPng = useCallback(async () => {
    if (nonEmptyLineCount === 0) return;
    try {
      const { bytes, width, height } = await latexToPngBytes(rawLatexLines, pngOptions);
      const saved = await saveBinaryWithDialog(
        bytes,
        "equation.png",
        "png",
        "PNG Image",
        "image/png"
      );
      if (saved) {
        recordHistory(rawLatexLines);
        showToast(`PNG guardado (${width}×${height}px)`);
      }
    } catch (err) {
      showToast(`Export PNG failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [nonEmptyLineCount, pngOptions, rawLatexLines, recordHistory, showToast]);

  // Global keyboard shortcuts for rapid workflow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (e.shiftKey) {
        if (key === "c") {
          e.preventDefault();
          void handleCopyPrimary();
        } else if (key === "i") {
          e.preventDefault();
          void handleCopyPng();
        } else if (key === "s") {
          e.preventDefault();
          void handleExportSvg();
        } else if (key === "p") {
          e.preventDefault();
          void handleExportPng();
        }
      } else {
        if (key === "s") {
          e.preventDefault();
          void handleSaveMarkdown();
        } else if (key === "o") {
          e.preventDefault();
          void handleOpenMarkdown();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleCopyPng,
    handleCopyPrimary,
    handleExportPng,
    handleExportSvg,
    handleOpenMarkdown,
    handleSaveMarkdown,
  ]);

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
          lines={lines}
          activeLineId={activeLineId}
          onActiveLineChange={setActiveLineId}
          onLineChange={handleLineChange}
          onAddLineAfter={handleAddLineAfter}
          onRemoveLine={handleRemoveLine}
          onClearAll={handleClearAll}
          onCopySingleLine={handleCopySingleLine}
          fontSize={fontSize}
          fontFamily={fontFamily}
          autoItalic={autoItalic}
          onToggleAutoItalic={() => setAutoItalic((v) => !v)}
        />
      </main>

      <ExportBar
        rawLinesText={rawLinesText}
        nonEmptyLineCount={nonEmptyLineCount}
        onRawLinesTextChange={handleRawLinesTextChange}
        exportTarget={exportTarget}
        onExportTargetChange={setExportTarget}
        delimiterStyle={delimiterStyle}
        onDelimiterStyleChange={setDelimiterStyle}
        onCopyPrimary={handleCopyPrimary}
        onCopyPng={handleCopyPng}
        onOpenMarkdown={handleOpenMarkdown}
        onSaveMarkdown={handleSaveMarkdown}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        pngOptions={pngOptions}
        onPngOptionsChange={setPngOptions}
        history={history}
        onLoadHistory={handleLoadHistory}
        onClearHistory={() => {
          setHistory([]);
          localStorage.removeItem(HISTORY_STORAGE_KEY);
        }}
        statusMessage={statusMessage}
      />
    </div>
  );
};

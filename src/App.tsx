import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExpandedSidePanel, Toolbar } from "./components/Toolbar";
import { MathCanvas, type LineSelectionRange, type MathCanvasHandle } from "./components/MathCanvas";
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
const SIDE_PANEL_WIDTH_KEY = "mathtyper.sidePanelWidth.v1";
const DEFAULT_SIDE_PANEL_WIDTH = 380;
const MAX_UNDO_STEPS = 80;

function loadSidePanelWidth(): number {
  try {
    const raw = localStorage.getItem(SIDE_PANEL_WIDTH_KEY);
    const num = raw ? Number(raw) : NaN;
    if (Number.isFinite(num) && num >= 240 && num <= 1200) return num;
  } catch {
    // Ignore
  }
  return DEFAULT_SIDE_PANEL_WIDTH;
}

interface DocSnapshot {
  lines: EquationLine[];
  activeLineId: string;
}

let lineSeq = 1;
function makeLine(latex = ""): EquationLine {
  lineSeq += 1;
  return { id: `line-${lineSeq}`, latex };
}

function cloneSnapshot(lines: EquationLine[], activeLineId: string): DocSnapshot {
  return {
    lines: lines.map((l) => ({ ...l })),
    activeLineId,
  };
}

function snapshotsEqual(a: DocSnapshot, b: DocSnapshot): boolean {
  if (a.lines.length !== b.lines.length) return false;
  for (let i = 0; i < a.lines.length; i += 1) {
    if (a.lines[i].id !== b.lines[i].id || a.lines[i].latex !== b.lines[i].latex) {
      return false;
    }
  }
  return true;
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
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [sidePanelWidth, setSidePanelWidth] = useState<number>(loadSidePanelWidth);
  const [isResizingPanel, setIsResizingPanel] = useState<boolean>(false);
  const [lines, setLines] = useState<EquationLine[]>([initialLine]);
  const [activeLineId, setActiveLineId] = useState<string>(initialLine.id);
  const [selectionRange, setSelectionRange] = useState<LineSelectionRange | null>(null);

  const [exportTarget, setExportTarget] = useState<ExportTarget>("notion");
  const [delimiterStyle, setDelimiterStyle] = useState<DelimiterStyle>("inline");
  const [autoItalic, setAutoItalic] = useState<boolean>(true);
  const [fontFamily, setFontFamily] = useState<string>("KaTeX_Main, serif");
  const [fontSize, setFontSize] = useState<number>(34);
  const [zoom, setZoom] = useState<number>(100);
  const [pngOptions, setPngOptions] = useState<PngExportOptions>({
    scale: 3,
    background: "transparent",
    padding: 14,
  });
  const [history, setHistory] = useState<EquationHistoryItem[]>(loadHistory);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canvasRef = useRef<MathCanvasHandle>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Document-level Undo / Redo stack
  const undoStackRef = useRef<DocSnapshot[]>([cloneSnapshot([initialLine], initialLine.id)]);
  const redoStackRef = useRef<DocSnapshot[]>([]);
  const lastTypingSnapshotAtRef = useRef<number>(0);

  const linesRef = useRef(lines);
  linesRef.current = lines;
  const activeLineIdRef = useRef(activeLineId);
  activeLineIdRef.current = activeLineId;
  const selectionRangeRef = useRef(selectionRange);
  selectionRangeRef.current = selectionRange;

  const pushSnapshot = useCallback(
    (nextLines: EquationLine[], nextActiveId: string, immediate: boolean) => {
      const snap = cloneSnapshot(nextLines, nextActiveId);
      const stack = undoStackRef.current;
      const top = stack[stack.length - 1];
      if (top && snapshotsEqual(top, snap)) return;

      const now = Date.now();
      // Coalesce rapid character-by-character typing on the same line into one undo step
      if (
        !immediate &&
        stack.length > 1 &&
        now - lastTypingSnapshotAtRef.current < 450 &&
        top &&
        top.lines.length === snap.lines.length &&
        top.activeLineId === snap.activeLineId
      ) {
        stack[stack.length - 1] = snap;
      } else {
        stack.push(snap);
        if (stack.length > MAX_UNDO_STEPS) {
          stack.shift();
        }
      }

      lastTypingSnapshotAtRef.current = immediate ? 0 : now;
      redoStackRef.current = [];
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
    }, 2400);
  }, []);

  const handleUndo = useCallback(() => {
    const stack = undoStackRef.current;
    if (stack.length <= 1) return;
    const current = stack.pop()!;
    redoStackRef.current.push(current);
    const prev = stack[stack.length - 1];
    const restored = cloneSnapshot(prev.lines, prev.activeLineId);
    setSelectionRange(null);
    setLines(restored.lines);
    setActiveLineId(restored.activeLineId);
    canvasRef.current?.focusLine(restored.activeLineId, "end");
  }, []);

  const handleRedo = useCallback(() => {
    const redoStack = redoStackRef.current;
    if (redoStack.length === 0) return;
    const next = redoStack.pop()!;
    undoStackRef.current.push(next);
    const restored = cloneSnapshot(next.lines, next.activeLineId);
    setSelectionRange(null);
    setLines(restored.lines);
    setActiveLineId(restored.activeLineId);
    canvasRef.current?.focusLine(restored.activeLineId, "end");
  }, []);

  const handleStartPanelResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingPanel(true);

    const onMouseMove = (moveEvt: MouseEvent) => {
      const maxW = Math.max(300, window.innerWidth - 260);
      const nextW = Math.max(240, Math.min(maxW, window.innerWidth - moveEvt.clientX - 10));
      setSidePanelWidth(Math.round(nextW));
    };

    const onMouseUp = () => {
      setIsResizingPanel(false);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      setSidePanelWidth((current) => {
        try {
          localStorage.setItem(SIDE_PANEL_WIDTH_KEY, String(current));
        } catch {
          // Ignore
        }
        return current;
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }, []);

  const handleZoomStep = useCallback((delta: number) => {
    setZoom((z) => Math.max(50, Math.min(250, z + delta)));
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

  const handleLineChange = useCallback(
    (id: string, latex: string, immediateHistory = false) => {
      const nextLines = linesRef.current.map((line) =>
        line.id === id ? { ...line, latex } : line
      );
      setLines(nextLines);
      pushSnapshot(nextLines, id, immediateHistory);
    },
    [pushSnapshot]
  );

  const handleAddLineAfter = useCallback(
    (id: string) => {
      // Always insert after the true active line (so rapid Enter presses advance sequentially down)
      const effectiveId = activeLineIdRef.current || id;

      const newLine = makeLine("");
      const prev = linesRef.current;
      const idx = prev.findIndex((l) => l.id === effectiveId);
      const next = [...prev];
      if (idx === -1) next.push(newLine);
      else next.splice(idx + 1, 0, newLine);

      linesRef.current = next;
      activeLineIdRef.current = newLine.id;
      setLines(next);
      setActiveLineId(newLine.id);
      pushSnapshot(next, newLine.id, true);
      canvasRef.current?.focusLine(newLine.id, "start");
    },
    [pushSnapshot]
  );

  const handleInsertLineBefore = useCallback(
    (id: string) => {
      const targetId = activeLineIdRef.current || id;
      const prev = linesRef.current;
      const idx = prev.findIndex((l) => l.id === targetId);
      if (idx === -1) return;

      const blankAbove = makeLine("");
      const next = [...prev];
      next.splice(idx, 0, blankAbove);

      linesRef.current = next;
      activeLineIdRef.current = targetId;
      setLines(next);
      setActiveLineId(targetId);
      pushSnapshot(next, targetId, true);
      canvasRef.current?.focusLine(targetId, "start");
    },
    [pushSnapshot]
  );

  const handleSplitLine = useCallback(
    (id: string, beforeLatex: string, afterLatex: string) => {
      const prev = linesRef.current;
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return;

      const nextLine = makeLine(afterLatex);
      const next = [...prev];
      next[idx] = { ...next[idx], latex: beforeLatex };
      next.splice(idx + 1, 0, nextLine);

      linesRef.current = next;
      activeLineIdRef.current = nextLine.id;
      setLines(next);
      setActiveLineId(nextLine.id);
      pushSnapshot(next, nextLine.id, true);
      canvasRef.current?.focusLine(nextLine.id, "start");
    },
    [pushSnapshot]
  );

  const handleBackspaceAtStart = useCallback(
    (id: string) => {
      const prev = linesRef.current;
      const idx = prev.findIndex((l) => l.id === id);
      if (idx <= 0) return;

      const above = prev[idx - 1];
      const current = prev[idx];

      // If line above is blank, simply delete the blank line and pull current formula up
      if (above.latex.trim() === "") {
        const next = prev.filter((_, i) => i !== idx - 1);
        linesRef.current = next;
        activeLineIdRef.current = current.id;
        setLines(next);
        setActiveLineId(current.id);
        pushSnapshot(next, current.id, true);
        canvasRef.current?.focusLine(current.id, "start");
        return;
      }

      // Otherwise merge current line onto the end of the line above
      const mergedLatex = `${above.latex}${current.latex}`;
      const next = prev
        .map((l, i) => (i === idx - 1 ? { ...l, latex: mergedLatex } : l))
        .filter((_, i) => i !== idx);

      linesRef.current = next;
      activeLineIdRef.current = above.id;
      setLines(next);
      setActiveLineId(above.id);
      pushSnapshot(next, above.id, true);
      canvasRef.current?.focusLine(above.id, "end");
    },
    [pushSnapshot]
  );

  const handleDuplicateLines = useCallback(
    (fallbackLineId: string) => {
      const prev = linesRef.current;
      const range = selectionRangeRef.current;

      if (range) {
        const start = Math.min(range.anchor, range.focus);
        const end = Math.max(range.anchor, range.focus);
        const clones = prev.slice(start, end + 1).map((l) => makeLine(l.latex));
        const next = [...prev.slice(0, end + 1), ...clones, ...prev.slice(end + 1)];
        const newStart = end + 1;
        const newEnd = end + clones.length;
        const focusTarget = clones[clones.length - 1];
        const nextRange = { anchor: newStart, focus: newEnd };

        linesRef.current = next;
        activeLineIdRef.current = focusTarget.id;
        selectionRangeRef.current = nextRange;
        setLines(next);
        setActiveLineId(focusTarget.id);
        setSelectionRange(nextRange);
        pushSnapshot(next, focusTarget.id, true);
        canvasRef.current?.focusLine(focusTarget.id, "end");
        return;
      }

      const targetId = activeLineIdRef.current || fallbackLineId;
      const idx = prev.findIndex((l) => l.id === targetId);
      if (idx === -1) return;

      const duplicate = makeLine(prev[idx].latex);
      const next = [...prev];
      next.splice(idx + 1, 0, duplicate);

      linesRef.current = next;
      activeLineIdRef.current = duplicate.id;
      setLines(next);
      setActiveLineId(duplicate.id);
      pushSnapshot(next, duplicate.id, true);
      canvasRef.current?.focusLine(duplicate.id, "end");
    },
    [pushSnapshot]
  );

  const handleMoveLines = useCallback(
    (fallbackLineId: string, delta: -1 | 1) => {
      const prev = linesRef.current;
      if (prev.length <= 1) return;

      const range = selectionRangeRef.current;
      if (range) {
        const start = Math.min(range.anchor, range.focus);
        const end = Math.max(range.anchor, range.focus);
        if (delta === -1 && start === 0) return;
        if (delta === 1 && end === prev.length - 1) return;

        const block = prev.slice(start, end + 1);
        const without = [...prev.slice(0, start), ...prev.slice(end + 1)];
        const insertAt = start + delta;
        const next = [...without.slice(0, insertAt), ...block, ...without.slice(insertAt)];
        const nextRange = { anchor: range.anchor + delta, focus: range.focus + delta };

        linesRef.current = next;
        selectionRangeRef.current = nextRange;
        setLines(next);
        setSelectionRange(nextRange);
        pushSnapshot(next, activeLineIdRef.current, true);
        canvasRef.current?.focusLine(activeLineIdRef.current);
        return;
      }

      const targetId = activeLineIdRef.current || fallbackLineId;
      const idx = prev.findIndex((l) => l.id === targetId);
      if (idx === -1) return;
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= prev.length) return;

      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);

      linesRef.current = next;
      activeLineIdRef.current = moved.id;
      setLines(next);
      setActiveLineId(moved.id);
      pushSnapshot(next, moved.id, true);
      canvasRef.current?.focusLine(moved.id);
    },
    [pushSnapshot]
  );

  const handleInsertLinesAfter = useCallback(
    (id: string, extraLatexLines: string[]) => {
      if (extraLatexLines.length === 0) return;
      const newItems = extraLatexLines.map((l) => makeLine(l));
      const prev = linesRef.current;
      const idx = prev.findIndex((l) => l.id === id);
      const next = [...prev];
      if (idx === -1) next.push(...newItems);
      else next.splice(idx + 1, 0, ...newItems);

      const lastAdded = newItems[newItems.length - 1];
      setLines(next);
      setActiveLineId(lastAdded.id);
      pushSnapshot(next, lastAdded.id, true);
      canvasRef.current?.focusLine(lastAdded.id, "end");
    },
    [pushSnapshot]
  );

  const handleRemoveLine = useCallback(
    (id: string) => {
      const prev = linesRef.current;
      if (prev.length <= 1) return;
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const next = prev.filter((l) => l.id !== id);
      const fallback = next[Math.max(0, idx - 1)];

      setLines(next);
      setActiveLineId(fallback.id);
      pushSnapshot(next, fallback.id, true);
      canvasRef.current?.focusLine(fallback.id, "end");
    },
    [pushSnapshot]
  );

  const handleClearAll = useCallback(() => {
    const fresh = makeLine("");
    const next = [fresh];
    setSelectionRange(null);
    setLines(next);
    setActiveLineId(fresh.id);
    pushSnapshot(next, fresh.id, true);
    canvasRef.current?.focusLine(fresh.id, "start");
  }, [pushSnapshot]);

  const handleDeleteSelectedLines = useCallback(() => {
    const range = selectionRangeRef.current;
    if (!range) return;
    const start = Math.min(range.anchor, range.focus);
    const end = Math.max(range.anchor, range.focus);
    const prev = linesRef.current;
    const remaining = prev.filter((_, idx) => idx < start || idx > end);
    const next = remaining.length > 0 ? remaining : [makeLine("")];
    const target = next[Math.min(start, next.length - 1)];

    setSelectionRange(null);
    setLines(next);
    setActiveLineId(target.id);
    pushSnapshot(next, target.id, true);
    canvasRef.current?.focusLine(target.id, "end");
  }, [pushSnapshot]);

  const handleCopySelectedLines = useCallback(async () => {
    const range = selectionRangeRef.current;
    if (!range) return;
    const start = Math.min(range.anchor, range.focus);
    const end = Math.max(range.anchor, range.focus);
    const slice = linesRef.current.slice(start, end + 1).map((l) => l.latex);
    const payload = formatLinesForClipboard(slice, exportTarget, delimiterStyle);
    if (!payload) return;
    try {
      await copyTextToClipboard(payload);
      const count = slice.filter((l) => l.trim().length > 0).length;
      showToast(`Copiadas ${count} líneas (${exportTarget === "pure-latex" ? "LaTeX puro" : exportTarget})`);
    } catch (err) {
      showToast(`Clipboard error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [delimiterStyle, exportTarget, showToast]);

  const handleCutSelectedLines = useCallback(async () => {
    await handleCopySelectedLines();
    handleDeleteSelectedLines();
  }, [handleCopySelectedLines, handleDeleteSelectedLines]);

  const handleReplaceSelectedLines = useCallback(
    (newLatexLines: string[]) => {
      const range = selectionRangeRef.current;
      if (!range) return;
      const start = Math.min(range.anchor, range.focus);
      const end = Math.max(range.anchor, range.focus);
      const replacements = (newLatexLines.length > 0 ? newLatexLines : [""]).map((l) =>
        makeLine(l)
      );
      const prev = linesRef.current;
      const next = [...prev.slice(0, start), ...replacements, ...prev.slice(end + 1)];
      const lastInserted = replacements[replacements.length - 1];

      setSelectionRange(null);
      setLines(next);
      setActiveLineId(lastInserted.id);
      pushSnapshot(next, lastInserted.id, true);
      canvasRef.current?.focusLine(lastInserted.id, "end");
    },
    [pushSnapshot]
  );

  const handleRawLinesTextChange = useCallback(
    (text: string) => {
      const parsed = parseMultilineLatexInput(text);
      const prev = linesRef.current;
      const next = parsed.map((latex, idx) =>
        prev[idx] ? { ...prev[idx], latex } : makeLine(latex)
      );
      const nextActive = next.some((l) => l.id === activeLineIdRef.current)
        ? activeLineIdRef.current
        : (next[0]?.id ?? activeLineIdRef.current);

      setLines(next);
      setActiveLineId(nextActive);
      pushSnapshot(next, nextActive, false);
    },
    [pushSnapshot]
  );

  const handleLoadHistory = useCallback(
    (savedLines: string[]) => {
      const restored = (savedLines.length > 0 ? savedLines : [""]).map((l) => makeLine(l));
      setLines(restored);
      setActiveLineId(restored[0].id);
      pushSnapshot(restored, restored[0].id, true);
      canvasRef.current?.focusLine(restored[0].id, "end");
    },
    [pushSnapshot]
  );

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
      pushSnapshot(restored, restored[0].id, true);
      canvasRef.current?.focusLine(restored[0].id, "end");
      showToast(
        `Abierto: ${file.name} (${restored.length} ${restored.length === 1 ? "línea" : "líneas"})`
      );
    } catch (err) {
      showToast(`Error al abrir archivo: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [pushSnapshot, showToast]);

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

  // Global keyboard shortcuts (Undo/Redo, Zoom, Save/Open, Copy/Export, Multi-line Selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isPlainInput =
        targetEl?.tagName === "INPUT" || targetEl?.tagName === "TEXTAREA";

      if (!isPlainInput && selectionRangeRef.current) {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          if (e.key === "Backspace" || e.key === "Delete") {
            e.preventDefault();
            handleDeleteSelectedLines();
            return;
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setSelectionRange(null);
            return;
          }
        }
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (e.shiftKey) {
        if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !isPlainInput) {
          e.preventDefault();
          handleMoveLines(activeLineIdRef.current, e.key === "ArrowUp" ? -1 : 1);
        } else if (key === "c") {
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
        } else if (key === "z" && !isPlainInput) {
          e.preventDefault();
          handleRedo();
        }
      } else {
        if (key === "d" && !isPlainInput) {
          e.preventDefault();
          handleDuplicateLines(activeLineIdRef.current);
        } else if (key === "s") {
          e.preventDefault();
          void handleSaveMarkdown();
        } else if (key === "o") {
          e.preventDefault();
          void handleOpenMarkdown();
        } else if (key === "=" || key === "+") {
          e.preventDefault();
          handleZoomStep(15);
        } else if (key === "-") {
          e.preventDefault();
          handleZoomStep(-15);
        } else if (key === "0") {
          e.preventDefault();
          setZoom(100);
        } else if (key === "z" && !isPlainInput) {
          e.preventDefault();
          handleUndo();
        } else if (key === "y" && !isPlainInput) {
          e.preventDefault();
          handleRedo();
        } else if (key === "a" && !isPlainInput && linesRef.current.length > 1) {
          e.preventDefault();
          setSelectionRange({ anchor: 0, focus: linesRef.current.length - 1 });
        } else if (key === "c" && !isPlainInput && selectionRangeRef.current) {
          e.preventDefault();
          void handleCopySelectedLines();
        } else if (key === "x" && !isPlainInput && selectionRangeRef.current) {
          e.preventDefault();
          void handleCutSelectedLines();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleCopyPng,
    handleCopyPrimary,
    handleCopySelectedLines,
    handleCutSelectedLines,
    handleDeleteSelectedLines,
    handleDuplicateLines,
    handleExportPng,
    handleExportSvg,
    handleMoveLines,
    handleOpenMarkdown,
    handleRedo,
    handleSaveMarkdown,
    handleUndo,
    handleZoomStep,
  ]);

  return (
    <div className="mt-app">
      <Toolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((v) => !v)}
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
        zoom={zoom}
        onZoomIn={() => handleZoomStep(15)}
        onZoomOut={() => handleZoomStep(-15)}
        onZoomReset={() => setZoom(100)}
        exportTarget={exportTarget}
        delimiterStyle={delimiterStyle}
        hasContent={nonEmptyLineCount > 0}
        onCopyPrimary={handleCopyPrimary}
      />

      <main className={`mt-workspace ${isExpanded ? "mt-workspace-split" : ""}`}>
        <MathCanvas
          ref={canvasRef}
          lines={lines}
          activeLineId={activeLineId}
          selectionRange={selectionRange}
          onSelectionRangeChange={setSelectionRange}
          onActiveLineChange={setActiveLineId}
          onLineChange={handleLineChange}
          onAddLineAfter={handleAddLineAfter}
          onInsertLineBefore={handleInsertLineBefore}
          onSplitLine={handleSplitLine}
          onBackspaceAtStart={handleBackspaceAtStart}
          onInsertLinesAfter={handleInsertLinesAfter}
          onDuplicateLines={handleDuplicateLines}
          onMoveLines={handleMoveLines}
          onRemoveLine={handleRemoveLine}
          onDeleteSelectedLines={handleDeleteSelectedLines}
          onCopySelectedLines={handleCopySelectedLines}
          onCutSelectedLines={handleCutSelectedLines}
          onReplaceSelectedLines={handleReplaceSelectedLines}
          onClearAll={handleClearAll}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onCopySingleLine={handleCopySingleLine}
          onZoomStep={handleZoomStep}
          fontSize={fontSize}
          zoom={zoom}
          fontFamily={fontFamily}
          autoItalic={autoItalic}
          onToggleAutoItalic={() => setAutoItalic((v) => !v)}
        />

        {isExpanded && (
          <>
            <div
              className={`mt-panel-resizer ${isResizingPanel ? "active" : ""}`}
              onMouseDown={handleStartPanelResize}
              onDoubleClick={() => {
                setSidePanelWidth(DEFAULT_SIDE_PANEL_WIDTH);
                try {
                  localStorage.setItem(SIDE_PANEL_WIDTH_KEY, String(DEFAULT_SIDE_PANEL_WIDTH));
                } catch {
                  // Ignore
                }
              }}
              title="Arrastra para ampliar o reducir el panel lateral (doble clic para restablecer)"
              role="separator"
              aria-orientation="vertical"
            />
            <ExpandedSidePanel
              width={sidePanelWidth}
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
          </>
        )}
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

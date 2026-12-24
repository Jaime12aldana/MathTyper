import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { MathfieldElement } from "mathlive";
import "mathlive/fonts.css";
import { Copy, Plus, X } from "lucide-react";
import type { EditorCommand, EquationLine } from "../types/math";
import { copyTextToClipboard, readTextFromClipboard } from "../utils/nativeBridge";
import { parseMultilineLatexInput } from "../utils/latexExport";

// Ensure MathLive uses Vite-bundled local fonts & never makes network requests for fonts/sounds
MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;

export interface LineSelectionRange {
  anchor: number;
  focus: number;
}

export interface MathCanvasHandle {
  insertLatex: (latex: string) => void;
  runCommand: (cmd: EditorCommand) => void;
  applyColor: (hex: string) => void;
  applyBackgroundColor: (hex: string) => void;
  focusLine: (id: string, edge?: "start" | "end") => void;
  focusActive: () => void;
}

interface MathCanvasProps {
  lines: EquationLine[];
  activeLineId: string;
  selectionRange: LineSelectionRange | null;
  onSelectionRangeChange: (range: LineSelectionRange | null) => void;
  onActiveLineChange: (id: string) => void;
  onLineChange: (id: string, latex: string, immediateHistory?: boolean) => void;
  onAddLineAfter: (id: string) => void;
  onInsertLineBefore: (id: string) => void;
  onSplitLine: (id: string, beforeLatex: string, afterLatex: string) => void;
  onBackspaceAtStart: (id: string) => void;
  onInsertLinesAfter: (id: string, extraLines: string[]) => void;
  onDuplicateLines: (fallbackLineId: string) => void;
  onMoveLines: (fallbackLineId: string, delta: -1 | 1) => void;
  onRemoveLine: (id: string) => void;
  onDeleteSelectedLines: () => void;
  onCopySelectedLines: () => Promise<void>;
  onCutSelectedLines: () => Promise<void>;
  onReplaceSelectedLines: (newLatexLines: string[]) => void;
  onClearAll: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopySingleLine: (latex: string) => void;
  onZoomStep: (delta: number) => void;
  fontSize: number;
  zoom: number;
  fontFamily: string;
  autoItalic: boolean;
  onToggleAutoItalic: () => void;
}

interface MathLineRowProps {
  line: EquationLine;
  index: number;
  totalLines: number;
  isActive: boolean;
  isSelected: boolean;
  hasMultiSelection: boolean;
  autoItalic: boolean;
  registerField: (id: string, mf: MathfieldElement | null) => void;
  onFieldMounted: (id: string, mf: MathfieldElement) => void;
  onFocus: (id: string) => void;
  onChange: (id: string, latex: string, immediateHistory?: boolean) => void;
  onAddLineAfter: (id: string) => void;
  onInsertLineBefore: (id: string) => void;
  onSplitLine: (id: string, beforeLatex: string, afterLatex: string) => void;
  onBackspaceAtStart: (id: string) => void;
  onInsertLinesAfter: (id: string, extraLines: string[]) => void;
  onDuplicateLines: (fallbackLineId: string) => void;
  onMoveLines: (fallbackLineId: string, delta: -1 | 1) => void;
  onRemoveLine: (id: string) => void;
  onSelectAllLines: (lineId: string) => void;
  onExtendSelection: (fromIndex: number, delta: -1 | 1) => void;
  onClearSelection: () => void;
  onDeleteSelectedLines: () => void;
  onCopySelectedLines: () => Promise<void>;
  onCutSelectedLines: () => Promise<void>;
  onReplaceSelectedLines: (newLatexLines: string[]) => void;
  onRowPointerDown: (index: number, shiftKey: boolean) => void;
  onRowPointerEnter: (index: number, buttons: number) => void;
  onMoveOut: (index: number, direction: "forward" | "backward" | "upward" | "downward") => void;
  onCopySingleLine: (latex: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}

function isCaretInMultilineEnv(mf: MathfieldElement): boolean {
  const internal = mf as unknown as {
    _mathfield?: { model?: { parentEnvironment?: { isMultiline?: boolean } } };
  };
  return Boolean(internal._mathfield?.model?.parentEnvironment?.isMultiline);
}

function isCaretAtTopLevel(mf: MathfieldElement): boolean {
  const internal = mf as unknown as {
    _mathfield?: {
      model?: {
        at?: (offset: number) => { parent?: { type?: string } } | undefined;
      };
    };
  };
  const atom = internal._mathfield?.model?.at?.(mf.position);
  return atom?.parent?.type === "root";
}

async function copySelectionFromField(mf: MathfieldElement): Promise<string> {
  const selected = mf.selectionIsCollapsed
    ? mf.getValue("latex-expanded")
    : mf.getValue(mf.selection, "latex-expanded");
  if (selected) {
    await copyTextToClipboard(selected);
  }
  return selected;
}

async function cutSelectionFromField(
  mf: MathfieldElement,
  onAfterChange: (latex: string) => void
): Promise<void> {
  const isCollapsed = mf.selectionIsCollapsed;
  const selected = isCollapsed
    ? mf.getValue("latex-expanded")
    : mf.getValue(mf.selection, "latex-expanded");
  if (!selected) return;

  await copyTextToClipboard(selected);
  if (isCollapsed) {
    mf.setValue("", { silenceNotifications: true });
  } else {
    mf.executeCommand([
      "insert",
      "",
      { insertionMode: "replaceSelection", silenceNotifications: true },
    ]);
  }
  onAfterChange(mf.getValue("latex-expanded"));
}

async function pasteIntoField(
  mf: MathfieldElement,
  lineId: string,
  onAfterChange: (latex: string) => void,
  onInsertLinesAfter: (id: string, extraLines: string[]) => void
): Promise<void> {
  const raw = await readTextFromClipboard();
  if (!raw) return;

  const parsed = parseMultilineLatexInput(raw);
  const nonEmpty = parsed.filter((l) => l.trim().length > 0);
  if (nonEmpty.length === 0) return;

  const first = nonEmpty[0];
  mf.focus();
  mf.executeCommand([
    "insert",
    first,
    { insertionMode: "replaceSelection", selectionMode: "after", silenceNotifications: true },
  ]);
  onAfterChange(mf.getValue("latex-expanded"));

  if (nonEmpty.length > 1) {
    onInsertLinesAfter(lineId, nonEmpty.slice(1));
  }
}

const MathLineRow = ({
  line,
  index,
  totalLines,
  isActive,
  isSelected,
  hasMultiSelection,
  autoItalic,
  registerField,
  onFieldMounted,
  onFocus,
  onChange,
  onAddLineAfter,
  onInsertLineBefore,
  onSplitLine,
  onBackspaceAtStart,
  onInsertLinesAfter,
  onDuplicateLines,
  onMoveLines,
  onRemoveLine,
  onSelectAllLines,
  onExtendSelection,
  onClearSelection,
  onDeleteSelectedLines,
  onCopySelectedLines,
  onCutSelectedLines,
  onReplaceSelectedLines,
  onRowPointerDown,
  onRowPointerEnter,
  onMoveOut,
  onCopySingleLine,
  onUndo,
  onRedo,
}: MathLineRowProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const mfRef = useRef<MathfieldElement | null>(null);

  const callbacksRef = useRef({
    onFocus,
    onChange,
    onAddLineAfter,
    onInsertLineBefore,
    onSplitLine,
    onBackspaceAtStart,
    onInsertLinesAfter,
    onDuplicateLines,
    onMoveLines,
    onRemoveLine,
    onSelectAllLines,
    onExtendSelection,
    onClearSelection,
    onDeleteSelectedLines,
    onCopySelectedLines,
    onCutSelectedLines,
    onReplaceSelectedLines,
    onMoveOut,
    onFieldMounted,
    onUndo,
    onRedo,
    totalLines,
    index,
    hasMultiSelection,
  });
  callbacksRef.current = {
    onFocus,
    onChange,
    onAddLineAfter,
    onInsertLineBefore,
    onSplitLine,
    onBackspaceAtStart,
    onInsertLinesAfter,
    onDuplicateLines,
    onMoveLines,
    onRemoveLine,
    onSelectAllLines,
    onExtendSelection,
    onClearSelection,
    onDeleteSelectedLines,
    onCopySelectedLines,
    onCutSelectedLines,
    onReplaceSelectedLines,
    onMoveOut,
    onFieldMounted,
    onUndo,
    onRedo,
    totalLines,
    index,
    hasMultiSelection,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const mf = new MathfieldElement();
    mf.className = "mt-mathfield";
    mf.value = line.latex;
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.smartMode = false;
    mf.smartFence = true;
    mf.smartSuperscript = true;
    mf.removeExtraneousParentheses = false;
    mf.letterShapeStyle = autoItalic ? "tex" : "upright";

    const handleFocus = () => {
      callbacksRef.current.onFocus(line.id);
    };

    const handleMount = () => {
      callbacksRef.current.onFieldMounted(line.id, mf);
    };

    const handleInput = () => {
      callbacksRef.current.onChange(line.id, mf.getValue("latex-expanded"), false);
    };

    const handleBeforeInput = (e: Event) => {
      const inputEvt = e as InputEvent;
      if (
        inputEvt.inputType === "insertLineBreak" ||
        inputEvt.data === "insertLineBreak"
      ) {
        if (!isCaretInMultilineEnv(mf)) {
          inputEvt.preventDefault();
          const cb = callbacksRef.current;
          cb.onClearSelection();

          const pos = mf.position;
          const last = mf.lastOffset;

          // Caret at very start of a non-empty line -> push current formula down to the next line
          if (pos === 0 && last > 0 && mf.selectionIsCollapsed) {
            cb.onInsertLineBefore(line.id);
            return;
          }

          // Caret in the middle of a top-level expression -> split formula at cursor
          if (pos > 0 && pos < last && mf.selectionIsCollapsed && isCaretAtTopLevel(mf)) {
            const before = mf.getValue(0, pos, "latex-expanded");
            const after = mf.getValue(pos, last, "latex-expanded");
            mf.blur();
            cb.onSplitLine(line.id, before, after);
            return;
          }

          // Caret at end (or empty line / inside nested atom) -> add blank line below
          mf.blur();
          cb.onAddLineAfter(line.id);
        }
      }
    };

    // Capture-phase listener on host runs BEFORE MathLive's shadow-DOM keydown listener
    const handleKeyDownCapture = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const cb = callbacksRef.current;

      if (mod && !e.altKey) {
        // Sublime-style duplicate line(s): Ctrl+D
        if (key === "d" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          cb.onDuplicateLines(line.id);
          return;
        }
        // Sublime-style move line(s) up/down: Ctrl+Shift+ArrowUp / Ctrl+Shift+ArrowDown
        if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
          e.preventDefault();
          e.stopPropagation();
          cb.onMoveLines(line.id, e.key === "ArrowUp" ? -1 : 1);
          return;
        }
        if (key === "a" && !e.shiftKey) {
          if (cb.totalLines > 1) {
            e.preventDefault();
            e.stopPropagation();
            cb.onSelectAllLines(line.id);
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          mf.select();
          return;
        }
        if (key === "enter") {
          e.preventDefault();
          e.stopPropagation();
          mf.blur();
          cb.onClearSelection();
          cb.onAddLineAfter(line.id);
          return;
        }
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          cb.onUndo();
          return;
        }
        if (key === "y" || (key === "z" && e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          cb.onRedo();
          return;
        }
        if (key === "x" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          if (cb.hasMultiSelection) {
            void cb.onCutSelectedLines();
          } else {
            void cutSelectionFromField(mf, (nextLatex) => cb.onChange(line.id, nextLatex, true));
          }
          return;
        }
        if (key === "c" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          if (cb.hasMultiSelection) {
            void cb.onCopySelectedLines();
          } else {
            void copySelectionFromField(mf);
          }
          return;
        }
        if (key === "v" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          if (cb.hasMultiSelection) {
            void readTextFromClipboard().then((raw) => {
              if (!raw) return;
              const parsed = parseMultilineLatexInput(raw);
              cb.onReplaceSelectedLines(parsed);
            });
          } else {
            void pasteIntoField(
              mf,
              line.id,
              (nextLatex) => cb.onChange(line.id, nextLatex, true),
              (id, extras) => cb.onInsertLinesAfter(id, extras)
            );
          }
          return;
        }
      }

      // Shift+ArrowUp / Shift+ArrowDown extends multi-line selection
      if (e.shiftKey && !mod && !e.altKey) {
        if (e.key === "ArrowUp" && cb.index > 0) {
          e.preventDefault();
          e.stopPropagation();
          cb.onExtendSelection(cb.index, -1);
          return;
        }
        if (e.key === "ArrowDown" && cb.index < cb.totalLines - 1) {
          e.preventDefault();
          e.stopPropagation();
          cb.onExtendSelection(cb.index, 1);
          return;
        }
      }

      if (cb.hasMultiSelection) {
        if (e.key === "Backspace" || e.key === "Delete") {
          e.preventDefault();
          e.stopPropagation();
          cb.onDeleteSelectedLines();
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cb.onClearSelection();
          return;
        }
        if (!e.shiftKey && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
          cb.onClearSelection();
        }
      }

      if (e.key === "Backspace" && !mod && !e.altKey) {
        const currentVal = mf.getValue("latex-expanded").trim();
        if (currentVal === "" && cb.totalLines > 1) {
          e.preventDefault();
          e.stopPropagation();
          cb.onRemoveLine(line.id);
          return;
        }
        if (mf.selectionIsCollapsed && mf.position === 0 && cb.index > 0) {
          e.preventDefault();
          e.stopPropagation();
          cb.onBackspaceAtStart(line.id);
        }
      }
    };

    const handleMoveOut = (e: Event) => {
      const custom = e as CustomEvent<{
        direction: "forward" | "backward" | "upward" | "downward";
      }>;
      if (custom.detail?.direction) {
        custom.preventDefault();
        callbacksRef.current.onMoveOut(callbacksRef.current.index, custom.detail.direction);
      }
    };

    mf.addEventListener("focus", handleFocus);
    mf.addEventListener("mount", handleMount);
    mf.addEventListener("input", handleInput);
    mf.addEventListener("beforeinput", handleBeforeInput);
    mf.addEventListener("move-out", handleMoveOut);
    host.addEventListener("keydown", handleKeyDownCapture, { capture: true });

    host.innerHTML = "";
    host.appendChild(mf);
    mfRef.current = mf;
    registerField(line.id, mf);

    return () => {
      mf.removeEventListener("focus", handleFocus);
      mf.removeEventListener("mount", handleMount);
      mf.removeEventListener("input", handleInput);
      mf.removeEventListener("beforeinput", handleBeforeInput);
      mf.removeEventListener("move-out", handleMoveOut);
      host.removeEventListener("keydown", handleKeyDownCapture, { capture: true });
      registerField(line.id, null);
      if (host.contains(mf)) {
        host.removeChild(mf);
      }
      mfRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.id]);

  // Sync external updates (undo/redo, bottom LaTeX textarea, opening .md or history)
  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    const current = mf.getValue("latex-expanded");
    if (current !== line.latex) {
      mf.setValue(line.latex, { silenceNotifications: true });
    }
  }, [line.latex]);

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.letterShapeStyle = autoItalic ? "tex" : "upright";
  }, [autoItalic]);

  return (
    <div
      className={`mt-line-row ${isActive ? "active" : ""} ${isSelected ? "selected" : ""}`}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        onRowPointerDown(index, e.shiftKey);
      }}
      onMouseEnter={(e) => {
        onRowPointerEnter(index, e.buttons);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!e.shiftKey) {
          onFocus(line.id);
          mfRef.current?.focus();
        }
      }}
    >
      <span className="mt-line-num">{index + 1}</span>

      <div ref={hostRef} className="mt-line-host" />

      <div className="mt-line-actions">
        {totalLines > 1 && line.latex.trim().length > 0 && (
          <button
            type="button"
            className="mt-line-icon-btn"
            title="Copiar solo esta línea (LaTeX puro)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onCopySingleLine(line.latex);
            }}
          >
            <Copy size={13} />
          </button>
        )}
        {totalLines > 1 && (
          <button
            type="button"
            className="mt-line-icon-btn mt-line-delete"
            title="Eliminar línea"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onRemoveLine(line.id);
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

export const MathCanvas = forwardRef<MathCanvasHandle, MathCanvasProps>(
  (
    {
      lines,
      activeLineId,
      selectionRange,
      onSelectionRangeChange,
      onActiveLineChange,
      onLineChange,
      onAddLineAfter,
      onInsertLineBefore,
      onSplitLine,
      onBackspaceAtStart,
      onInsertLinesAfter,
      onDuplicateLines,
      onMoveLines,
      onRemoveLine,
      onDeleteSelectedLines,
      onCopySelectedLines,
      onCutSelectedLines,
      onReplaceSelectedLines,
      onClearAll,
      onUndo,
      onRedo,
      onCopySingleLine,
      onZoomStep,
      fontSize,
      zoom,
      fontFamily,
      autoItalic,
      onToggleAutoItalic,
    },
    ref
  ) => {
    const fieldsMapRef = useRef<Map<string, MathfieldElement>>(new Map());
    const pendingFocusRef = useRef<{ id: string; edge?: "start" | "end" } | null>(null);
    const focusLockRef = useRef<{ targetId: string; until: number; edge?: "start" | "end" } | null>(
      null
    );
    const dragAnchorRef = useRef<number | null>(null);

    const activeLineIdRef = useRef(activeLineId);
    activeLineIdRef.current = activeLineId;
    const linesRef = useRef(lines);
    linesRef.current = lines;
    const selectionRangeRef = useRef(selectionRange);
    selectionRangeRef.current = selectionRange;

    useEffect(() => {
      const clearDrag = () => {
        dragAnchorRef.current = null;
      };
      window.addEventListener("mouseup", clearDrag);
      return () => window.removeEventListener("mouseup", clearDrag);
    }, []);

    const forceFocusField = (mf: MathfieldElement, edge?: "start" | "end") => {
      if (!mf.isConnected) return;
      mf.focus();
      const sink = mf.shadowRoot?.querySelector(
        '[part="keyboard-sink"]'
      ) as HTMLElement | null;
      if (sink && !mf.hasFocus()) {
        sink.focus();
      }
      if (edge === "end") {
        mf.executeCommand("moveToMathfieldEnd");
      } else if (edge === "start") {
        mf.executeCommand("moveToMathfieldStart");
      }
    };

    const scheduleReliableFocus = (id: string, mf: MathfieldElement, edge?: "start" | "end") => {
      // Lock focus to `id` past MathLive's internal 60ms onFocus() timer so a previous line's
      // delayed keyboardDelegate.focus() cannot steal focus back on rapid Enter presses.
      focusLockRef.current = { targetId: id, until: Date.now() + 160, edge };

      // Blur any other field that might still hold focus
      fieldsMapRef.current.forEach((otherMf, otherId) => {
        if (otherId !== id && otherMf.hasFocus()) {
          otherMf.blur();
        }
      });

      forceFocusField(mf, edge);

      requestAnimationFrame(() => {
        if (activeLineIdRef.current === id && mf.isConnected && !mf.hasFocus()) {
          forceFocusField(mf, edge);
        }
      });
      // Check right after MathLive's 60ms onFocus timer completes
      setTimeout(() => {
        if (activeLineIdRef.current === id && mf.isConnected && !mf.hasFocus()) {
          forceFocusField(mf, edge);
        }
      }, 80);
      setTimeout(() => {
        if (activeLineIdRef.current === id && mf.isConnected && !mf.hasFocus()) {
          forceFocusField(mf, edge);
        }
      }, 170);
    };

    const handleRowFocus = (id: string) => {
      const lock = focusLockRef.current;
      if (lock && Date.now() < lock.until && id !== lock.targetId) {
        // Stale focus fired from a previous line's 60ms MathLive timer — bounce it back!
        const staleMf = fieldsMapRef.current.get(id);
        staleMf?.blur();
        const targetMf = fieldsMapRef.current.get(lock.targetId);
        if (targetMf && targetMf.isConnected) {
          forceFocusField(targetMf, lock.edge);
        }
        return;
      }
      onActiveLineChange(id);
    };

    const registerField = (id: string, mf: MathfieldElement | null) => {
      if (mf) {
        fieldsMapRef.current.set(id, mf);
      } else {
        fieldsMapRef.current.delete(id);
      }
    };

    const handleFieldMounted = (id: string, mf: MathfieldElement) => {
      if (pendingFocusRef.current?.id === id) {
        const { edge } = pendingFocusRef.current;
        pendingFocusRef.current = null;
        scheduleReliableFocus(id, mf, edge);
      }
    };

    const getActiveField = (): { id: string; mf: MathfieldElement } | null => {
      const activeId = activeLineIdRef.current;
      const mf = fieldsMapRef.current.get(activeId);
      if (mf) return { id: activeId, mf };
      const firstLine = linesRef.current[0];
      if (!firstLine) return null;
      const fallback = fieldsMapRef.current.get(firstLine.id);
      return fallback ? { id: firstLine.id, mf: fallback } : null;
    };

    const focusLine = (id: string, edge?: "start" | "end") => {
      focusLockRef.current = { targetId: id, until: Date.now() + 160, edge };
      const existing = fieldsMapRef.current.get(id);
      if (existing && existing.isConnected) {
        pendingFocusRef.current = null;
        scheduleReliableFocus(id, existing, edge);
      } else {
        pendingFocusRef.current = { id, edge };
      }
    };

    useEffect(() => {
      if (lines[0]) {
        focusLine(lines[0].id);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleMoveOut = (
      index: number,
      direction: "forward" | "backward" | "upward" | "downward"
    ) => {
      const currentLines = linesRef.current;
      if ((direction === "upward" || direction === "backward") && index > 0) {
        const target = currentLines[index - 1];
        onActiveLineChange(target.id);
        focusLine(target.id, direction === "backward" ? "end" : undefined);
      } else if (
        (direction === "downward" || direction === "forward") &&
        index < currentLines.length - 1
      ) {
        const target = currentLines[index + 1];
        onActiveLineChange(target.id);
        focusLine(target.id, direction === "forward" ? "start" : undefined);
      }
    };

    const handleSelectAllLines = () => {
      const count = linesRef.current.length;
      if (count > 1) {
        onSelectionRangeChange({ anchor: 0, focus: count - 1 });
      }
    };

    const handleExtendSelection = (fromIndex: number, delta: -1 | 1) => {
      const count = linesRef.current.length;
      const current = selectionRangeRef.current;
      const anchor = current ? current.anchor : fromIndex;
      const baseFocus = current ? current.focus : fromIndex;
      const nextFocus = Math.max(0, Math.min(count - 1, baseFocus + delta));
      onSelectionRangeChange({ anchor, focus: nextFocus });
      const targetLine = linesRef.current[nextFocus];
      if (targetLine) {
        onActiveLineChange(targetLine.id);
        focusLine(targetLine.id);
      }
    };

    const handleRowPointerDown = (index: number, shiftKey: boolean) => {
      if (shiftKey && linesRef.current.length > 1) {
        const activeIdx = Math.max(
          0,
          linesRef.current.findIndex((l) => l.id === activeLineIdRef.current)
        );
        const anchor = selectionRangeRef.current?.anchor ?? activeIdx;
        onSelectionRangeChange({ anchor, focus: index });
        return;
      }
      dragAnchorRef.current = index;
      if (selectionRangeRef.current) {
        onSelectionRangeChange(null);
      }
    };

    const handleRowPointerEnter = (index: number, buttons: number) => {
      if (buttons !== 1 || dragAnchorRef.current === null) return;
      if (index !== dragAnchorRef.current) {
        onSelectionRangeChange({ anchor: dragAnchorRef.current, focus: index });
      }
    };

    useImperativeHandle(ref, () => ({
      insertLatex: (latex: string) => {
        if (selectionRangeRef.current) {
          onSelectionRangeChange(null);
        }
        const active = getActiveField();
        if (!active) return;
        active.mf.focus();
        active.mf.executeCommand([
          "insert",
          latex,
          {
            insertionMode: "replaceSelection",
            selectionMode: "placeholder",
          },
        ]);
        onLineChange(active.id, active.mf.getValue("latex-expanded"), true);
      },

      runCommand: (cmd: EditorCommand) => {
        if (cmd === "clear") {
          onSelectionRangeChange(null);
          onClearAll();
          return;
        }
        if (cmd === "undo") {
          onUndo();
          return;
        }
        if (cmd === "redo") {
          onRedo();
          return;
        }
        if (cmd === "toggleAutoItalic") {
          onToggleAutoItalic();
          return;
        }
        if (cmd === "copy" && selectionRangeRef.current) {
          void onCopySelectedLines();
          return;
        }
        if (cmd === "cut" && selectionRangeRef.current) {
          void onCutSelectedLines();
          return;
        }
        const active = getActiveField();
        if (!active) return;
        const { id, mf } = active;
        mf.focus();
        switch (cmd) {
          case "copy":
            void copySelectionFromField(mf);
            break;
          case "cut":
            void cutSelectionFromField(mf, (nextLatex) => onLineChange(id, nextLatex, true));
            break;
          case "paste":
            void pasteIntoField(
              mf,
              id,
              (nextLatex) => onLineChange(id, nextLatex, true),
              onInsertLinesAfter
            );
            break;
          case "bold":
            mf.executeCommand([
              "insert",
              "\\mathbf{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"), true);
            break;
          case "italic":
            mf.executeCommand([
              "insert",
              "\\mathit{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"), true);
            break;
          case "textMode":
            mf.executeCommand([
              "insert",
              "\\text{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"), true);
            break;
        }
      },

      applyColor: (hex: string) => {
        const active = getActiveField();
        if (!active) return;
        active.mf.focus();
        active.mf.executeCommand([
          "insert",
          `\\textcolor{${hex}}{#@}`,
          { insertionMode: "replaceSelection", selectionMode: "placeholder" },
        ]);
        onLineChange(active.id, active.mf.getValue("latex-expanded"), true);
      },

      applyBackgroundColor: (hex: string) => {
        const active = getActiveField();
        if (!active) return;
        active.mf.focus();
        active.mf.executeCommand([
          "insert",
          `\\colorbox{${hex}}{$#@$}`,
          { insertionMode: "replaceSelection", selectionMode: "placeholder" },
        ]);
        onLineChange(active.id, active.mf.getValue("latex-expanded"), true);
      },

      focusLine,

      focusActive: () => {
        const active = getActiveField();
        active?.mf.focus();
      },
    }));

    const lastLineId = lines[lines.length - 1]?.id;
    const effectiveFontSize = Math.round((fontSize * zoom) / 100);
    const selStart = selectionRange ? Math.min(selectionRange.anchor, selectionRange.focus) : -1;
    const selEnd = selectionRange ? Math.max(selectionRange.anchor, selectionRange.focus) : -1;
    const hasMultiSelection = selectionRange !== null;

    return (
      <div
        className="mt-canvas-container"
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            onZoomStep(e.deltaY < 0 ? 15 : -15);
          }
        }}
        onClick={() => {
          onSelectionRangeChange(null);
          if (lastLineId) {
            onActiveLineChange(lastLineId);
            focusLine(lastLineId);
          }
        }}
        style={{
          ["--mt-font-size" as string]: `${effectiveFontSize}px`,
          ["--mt-font-family" as string]: fontFamily,
        }}
      >
        <div className="mt-lines-stack">
          {lines.map((line, index) => (
            <MathLineRow
              key={line.id}
              line={line}
              index={index}
              totalLines={lines.length}
              isActive={line.id === activeLineId}
              isSelected={hasMultiSelection && index >= selStart && index <= selEnd}
              hasMultiSelection={hasMultiSelection}
              autoItalic={autoItalic}
              registerField={registerField}
              onFieldMounted={handleFieldMounted}
              onFocus={handleRowFocus}
              onChange={onLineChange}
              onAddLineAfter={onAddLineAfter}
              onInsertLineBefore={onInsertLineBefore}
              onSplitLine={onSplitLine}
              onBackspaceAtStart={onBackspaceAtStart}
              onInsertLinesAfter={onInsertLinesAfter}
              onDuplicateLines={onDuplicateLines}
              onMoveLines={onMoveLines}
              onRemoveLine={onRemoveLine}
              onSelectAllLines={handleSelectAllLines}
              onExtendSelection={handleExtendSelection}
              onClearSelection={() => onSelectionRangeChange(null)}
              onDeleteSelectedLines={onDeleteSelectedLines}
              onCopySelectedLines={onCopySelectedLines}
              onCutSelectedLines={onCutSelectedLines}
              onReplaceSelectedLines={onReplaceSelectedLines}
              onRowPointerDown={handleRowPointerDown}
              onRowPointerEnter={handleRowPointerEnter}
              onMoveOut={handleMoveOut}
              onCopySingleLine={onCopySingleLine}
              onUndo={onUndo}
              onRedo={onRedo}
            />
          ))}

          <div className="mt-add-line-bar">
            <button
              type="button"
              className="mt-add-line-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectionRangeChange(null);
                if (lastLineId) onAddLineAfter(lastLineId);
              }}
              title="Añadir nueva línea de ecuación (Enter o Ctrl+Enter)"
            >
              <Plus size={14} />
              <span>Nueva línea</span>
              <kbd>Enter</kbd>
            </button>

            {hasMultiSelection && (
              <span className="mt-selection-pill">
                {selEnd - selStart + 1} líneas seleccionadas (Ctrl+C / Ctrl+X / Ctrl+D / Supr)
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }
);

MathCanvas.displayName = "MathCanvas";

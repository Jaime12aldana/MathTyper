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
  onActiveLineChange: (id: string) => void;
  onLineChange: (id: string, latex: string, immediateHistory?: boolean) => void;
  onAddLineAfter: (id: string) => void;
  onInsertLinesAfter: (id: string, extraLines: string[]) => void;
  onRemoveLine: (id: string) => void;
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
  autoItalic: boolean;
  registerField: (id: string, mf: MathfieldElement | null) => void;
  onFieldMounted: (id: string, mf: MathfieldElement) => void;
  onFocus: (id: string) => void;
  onChange: (id: string, latex: string, immediateHistory?: boolean) => void;
  onAddLineAfter: (id: string) => void;
  onInsertLinesAfter: (id: string, extraLines: string[]) => void;
  onRemoveLine: (id: string) => void;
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
  autoItalic,
  registerField,
  onFieldMounted,
  onFocus,
  onChange,
  onAddLineAfter,
  onInsertLinesAfter,
  onRemoveLine,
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
    onInsertLinesAfter,
    onRemoveLine,
    onMoveOut,
    onFieldMounted,
    onUndo,
    onRedo,
    totalLines,
    index,
  });
  callbacksRef.current = {
    onFocus,
    onChange,
    onAddLineAfter,
    onInsertLinesAfter,
    onRemoveLine,
    onMoveOut,
    onFieldMounted,
    onUndo,
    onRedo,
    totalLines,
    index,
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

    // MathLive emits `beforeinput` with inputType="insertLineBreak" (or data="insertLineBreak"
    // on WebKitGTK) when Enter/Return is pressed in math/text mode (NEVER during \latex completion).
    const handleBeforeInput = (e: Event) => {
      const inputEvt = e as InputEvent;
      if (
        inputEvt.inputType === "insertLineBreak" ||
        inputEvt.data === "insertLineBreak"
      ) {
        if (!isCaretInMultilineEnv(mf)) {
          inputEvt.preventDefault();
          mf.blur();
          callbacksRef.current.onAddLineAfter(line.id);
        }
      }
    };

    // Capture-phase listener on host runs BEFORE MathLive's shadow-DOM keydown listener
    // so Ctrl+X / Ctrl+C / Ctrl+V / Ctrl+Z / Ctrl+Y / Ctrl+Enter / Backspace work reliably on WebKitGTK.
    const handleKeyDownCapture = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && !e.altKey) {
        if (key === "enter") {
          e.preventDefault();
          e.stopPropagation();
          mf.blur();
          callbacksRef.current.onAddLineAfter(line.id);
          return;
        }
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          callbacksRef.current.onUndo();
          return;
        }
        if (key === "y" || (key === "z" && e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          callbacksRef.current.onRedo();
          return;
        }
        if (key === "x" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          void cutSelectionFromField(mf, (nextLatex) =>
            callbacksRef.current.onChange(line.id, nextLatex, true)
          );
          return;
        }
        if (key === "c" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          void copySelectionFromField(mf);
          return;
        }
        if (key === "v" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          void pasteIntoField(
            mf,
            line.id,
            (nextLatex) => callbacksRef.current.onChange(line.id, nextLatex, true),
            (id, extras) => callbacksRef.current.onInsertLinesAfter(id, extras)
          );
          return;
        }
      }

      if (e.key === "Backspace" && !mod && !e.altKey) {
        const currentVal = mf.getValue("latex-expanded").trim();
        if (currentVal === "" && callbacksRef.current.totalLines > 1) {
          e.preventDefault();
          e.stopPropagation();
          callbacksRef.current.onRemoveLine(line.id);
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
      className={`mt-line-row ${isActive ? "active" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onFocus(line.id);
        mfRef.current?.focus();
      }}
    >
      {totalLines > 1 && <span className="mt-line-num">{index + 1}</span>}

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
      onActiveLineChange,
      onLineChange,
      onAddLineAfter,
      onInsertLinesAfter,
      onRemoveLine,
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
    const activeLineIdRef = useRef(activeLineId);
    activeLineIdRef.current = activeLineId;
    const linesRef = useRef(lines);
    linesRef.current = lines;

    const applyFocusToField = (mf: MathfieldElement, edge?: "start" | "end") => {
      if (!mf.isConnected) return;
      mf.focus();
      if (edge === "end") {
        mf.executeCommand("moveToMathfieldEnd");
      } else if (edge === "start") {
        mf.executeCommand("moveToMathfieldStart");
      }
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
        // Double-tick focus after WebKitGTK mount ensures keyboard focus transfers reliably
        setTimeout(() => applyFocusToField(mf, edge), 15);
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
      const existing = fieldsMapRef.current.get(id);
      if (existing && existing.isConnected) {
        pendingFocusRef.current = null;
        setTimeout(() => applyFocusToField(existing, edge), 15);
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

    useImperativeHandle(ref, () => ({
      insertLatex: (latex: string) => {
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
              autoItalic={autoItalic}
              registerField={registerField}
              onFieldMounted={handleFieldMounted}
              onFocus={onActiveLineChange}
              onChange={onLineChange}
              onAddLineAfter={onAddLineAfter}
              onInsertLinesAfter={onInsertLinesAfter}
              onRemoveLine={onRemoveLine}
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
                if (lastLineId) onAddLineAfter(lastLineId);
              }}
              title="Añadir nueva línea de ecuación (Enter o Ctrl+Enter)"
            >
              <Plus size={14} />
              <span>Nueva línea</span>
              <kbd>Enter</kbd>
            </button>
          </div>
        </div>
      </div>
    );
  }
);

MathCanvas.displayName = "MathCanvas";

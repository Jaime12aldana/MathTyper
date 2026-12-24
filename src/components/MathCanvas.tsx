import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { MathfieldElement } from "mathlive";
import "mathlive/fonts.css";
import { Copy, Plus, X } from "lucide-react";
import type { EditorCommand, EquationLine } from "../types/math";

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
  onLineChange: (id: string, latex: string) => void;
  onAddLineAfter: (id: string) => void;
  onRemoveLine: (id: string) => void;
  onClearAll: () => void;
  onCopySingleLine: (latex: string) => void;
  fontSize: number;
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
  onFocus: (id: string) => void;
  onChange: (id: string, latex: string) => void;
  onAddLineAfter: (id: string) => void;
  onRemoveLine: (id: string) => void;
  onMoveOut: (index: number, direction: "forward" | "backward" | "upward" | "downward") => void;
  onCopySingleLine: (latex: string) => void;
}

const MathLineRow = ({
  line,
  index,
  totalLines,
  isActive,
  autoItalic,
  registerField,
  onFocus,
  onChange,
  onAddLineAfter,
  onRemoveLine,
  onMoveOut,
  onCopySingleLine,
}: MathLineRowProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const enterPressedAtRef = useRef<number>(0);

  // Keep latest callbacks in refs so MathfieldElement listeners never go stale
  const callbacksRef = useRef({
    onFocus,
    onChange,
    onAddLineAfter,
    onRemoveLine,
    onMoveOut,
    totalLines,
    index,
  });
  callbacksRef.current = {
    onFocus,
    onChange,
    onAddLineAfter,
    onRemoveLine,
    onMoveOut,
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

    const handleInput = () => {
      callbacksRef.current.onChange(line.id, mf.getValue("latex-expanded"));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          e.stopPropagation();
          callbacksRef.current.onAddLineAfter(line.id);
          return;
        }
        if (!e.shiftKey) {
          enterPressedAtRef.current = Date.now();
        }
      } else if (e.key === "Backspace") {
        const currentVal = mf.getValue("latex-expanded").trim();
        if (currentVal === "" && callbacksRef.current.totalLines > 1) {
          e.preventDefault();
          e.stopPropagation();
          callbacksRef.current.onRemoveLine(line.id);
        }
      }
    };

    const handleChange = () => {
      // MathLive fires `change` on Enter ONLY when Enter wasn't consumed by a \latex
      // command completion or matrix row insertion.
      if (Date.now() - enterPressedAtRef.current < 180) {
        enterPressedAtRef.current = 0;
        callbacksRef.current.onAddLineAfter(line.id);
      }
    };

    const handleMoveOut = (e: Event) => {
      const custom = e as CustomEvent<{ direction: "forward" | "backward" | "upward" | "downward" }>;
      if (custom.detail?.direction) {
        custom.preventDefault();
        callbacksRef.current.onMoveOut(callbacksRef.current.index, custom.detail.direction);
      }
    };

    mf.addEventListener("focus", handleFocus);
    mf.addEventListener("input", handleInput);
    mf.addEventListener("keydown", handleKeyDown);
    mf.addEventListener("change", handleChange);
    mf.addEventListener("move-out", handleMoveOut);

    host.innerHTML = "";
    host.appendChild(mf);
    mfRef.current = mf;
    registerField(line.id, mf);

    return () => {
      mf.removeEventListener("focus", handleFocus);
      mf.removeEventListener("input", handleInput);
      mf.removeEventListener("keydown", handleKeyDown);
      mf.removeEventListener("change", handleChange);
      mf.removeEventListener("move-out", handleMoveOut);
      registerField(line.id, null);
      if (host.contains(mf)) {
        host.removeChild(mf);
      }
      mfRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.id]);

  // Sync external updates (e.g. typing in bottom LaTeX box or loading history)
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
            title="Copy only this line (LaTeX puro)"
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
            title="Delete line"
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
      onRemoveLine,
      onClearAll,
      onCopySingleLine,
      fontSize,
      fontFamily,
      autoItalic,
      onToggleAutoItalic,
    },
    ref
  ) => {
    const fieldsMapRef = useRef<Map<string, MathfieldElement>>(new Map());
    const activeLineIdRef = useRef(activeLineId);
    activeLineIdRef.current = activeLineId;
    const linesRef = useRef(lines);
    linesRef.current = lines;

    const registerField = (id: string, mf: MathfieldElement | null) => {
      if (mf) {
        fieldsMapRef.current.set(id, mf);
      } else {
        fieldsMapRef.current.delete(id);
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
      requestAnimationFrame(() => {
        const mf = fieldsMapRef.current.get(id);
        if (!mf) return;
        mf.focus();
        if (edge === "end") {
          mf.executeCommand("moveToMathfieldEnd");
        } else if (edge === "start") {
          mf.executeCommand("moveToMathfieldStart");
        }
      });
    };

    // Focus initial line on mount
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
        onLineChange(active.id, active.mf.getValue("latex-expanded"));
      },

      runCommand: (cmd: EditorCommand) => {
        if (cmd === "clear") {
          onClearAll();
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
            mf.executeCommand("copyToClipboard");
            break;
          case "cut":
            mf.executeCommand("cutToClipboard");
            onLineChange(id, mf.getValue("latex-expanded"));
            break;
          case "paste":
            mf.executeCommand("pasteFromClipboard");
            setTimeout(() => onLineChange(id, mf.getValue("latex-expanded")), 30);
            break;
          case "undo":
            mf.executeCommand("undo");
            onLineChange(id, mf.getValue("latex-expanded"));
            break;
          case "redo":
            mf.executeCommand("redo");
            onLineChange(id, mf.getValue("latex-expanded"));
            break;
          case "bold":
            mf.executeCommand([
              "insert",
              "\\mathbf{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"));
            break;
          case "italic":
            mf.executeCommand([
              "insert",
              "\\mathit{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"));
            break;
          case "textMode":
            mf.executeCommand([
              "insert",
              "\\text{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onLineChange(id, mf.getValue("latex-expanded"));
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
        onLineChange(active.id, active.mf.getValue("latex-expanded"));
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
        onLineChange(active.id, active.mf.getValue("latex-expanded"));
      },

      focusLine,

      focusActive: () => {
        const active = getActiveField();
        active?.mf.focus();
      },
    }));

    const lastLineId = lines[lines.length - 1]?.id;

    return (
      <div
        className="mt-canvas-container"
        onClick={() => {
          if (lastLineId) {
            onActiveLineChange(lastLineId);
            focusLine(lastLineId);
          }
        }}
        style={{
          ["--mt-font-size" as string]: `${fontSize}px`,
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
              onFocus={onActiveLineChange}
              onChange={onLineChange}
              onAddLineAfter={onAddLineAfter}
              onRemoveLine={onRemoveLine}
              onMoveOut={handleMoveOut}
              onCopySingleLine={onCopySingleLine}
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
              title="Add a new equation line (Enter or Ctrl+Enter)"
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

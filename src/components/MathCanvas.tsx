import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { MathfieldElement } from "mathlive";
import "mathlive/fonts.css";
import type { EditorCommand } from "../types/math";

// Ensure MathLive uses Vite-bundled local fonts & never makes network requests for fonts/sounds
MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;

export interface MathCanvasHandle {
  insertLatex: (latex: string) => void;
  runCommand: (cmd: EditorCommand) => void;
  applyColor: (hex: string) => void;
  applyBackgroundColor: (hex: string) => void;
  setLatex: (latex: string) => void;
  focus: () => void;
}

interface MathCanvasProps {
  value: string;
  onChange: (latex: string) => void;
  fontSize: number;
  fontFamily: string;
  autoItalic: boolean;
  onToggleAutoItalic: () => void;
}

export const MathCanvas = forwardRef<MathCanvasHandle, MathCanvasProps>(
  ({ value, onChange, fontSize, fontFamily, autoItalic, onToggleAutoItalic }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const mfRef = useRef<MathfieldElement | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const mf = new MathfieldElement();
      mf.className = "mt-mathfield";
      mf.value = value;
      mf.mathVirtualKeyboardPolicy = "manual";
      mf.smartMode = false;
      mf.smartFence = true;
      mf.smartSuperscript = true;
      mf.removeExtraneousParentheses = false;
      mf.letterShapeStyle = autoItalic ? "tex" : "upright";

      const handleInput = () => {
        onChangeRef.current(mf.getValue("latex-expanded"));
      };

      mf.addEventListener("input", handleInput);
      container.innerHTML = "";
      container.appendChild(mf);
      mfRef.current = mf;

      // Focus immediately on launch
      requestAnimationFrame(() => mf.focus());

      return () => {
        mf.removeEventListener("input", handleInput);
        if (container.contains(mf)) {
          container.removeChild(mf);
        }
        mfRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync external value changes (e.g., user typing in LaTeX box or loading history)
    useEffect(() => {
      const mf = mfRef.current;
      if (!mf) return;
      const current = mf.getValue("latex-expanded");
      if (current !== value) {
        mf.setValue(value, { silenceNotifications: true });
      }
    }, [value]);

    // Sync auto-italic letter shape
    useEffect(() => {
      const mf = mfRef.current;
      if (!mf) return;
      mf.letterShapeStyle = autoItalic ? "tex" : "upright";
    }, [autoItalic]);

    useImperativeHandle(ref, () => ({
      insertLatex: (latex: string) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.focus();
        mf.executeCommand([
          "insert",
          latex,
          {
            insertionMode: "replaceSelection",
            selectionMode: "placeholder",
          },
        ]);
        onChangeRef.current(mf.getValue("latex-expanded"));
      },

      runCommand: (cmd: EditorCommand) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.focus();
        switch (cmd) {
          case "copy":
            mf.executeCommand("copyToClipboard");
            break;
          case "cut":
            mf.executeCommand("cutToClipboard");
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "paste":
            mf.executeCommand("pasteFromClipboard");
            setTimeout(() => onChangeRef.current(mf.getValue("latex-expanded")), 30);
            break;
          case "undo":
            mf.executeCommand("undo");
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "redo":
            mf.executeCommand("redo");
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "bold":
            mf.executeCommand([
              "insert",
              "\\mathbf{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "italic":
            mf.executeCommand([
              "insert",
              "\\mathit{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "toggleAutoItalic":
            onToggleAutoItalic();
            break;
          case "textMode":
            mf.executeCommand([
              "insert",
              "\\text{#@}",
              { insertionMode: "replaceSelection", selectionMode: "placeholder" },
            ]);
            onChangeRef.current(mf.getValue("latex-expanded"));
            break;
          case "clear":
            mf.setValue("", { silenceNotifications: true });
            onChangeRef.current("");
            break;
        }
      },

      applyColor: (hex: string) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.focus();
        mf.executeCommand([
          "insert",
          `\\textcolor{${hex}}{#@}`,
          { insertionMode: "replaceSelection", selectionMode: "placeholder" },
        ]);
        onChangeRef.current(mf.getValue("latex-expanded"));
      },

      applyBackgroundColor: (hex: string) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.focus();
        mf.executeCommand([
          "insert",
          `\\colorbox{${hex}}{$#@$}`,
          { insertionMode: "replaceSelection", selectionMode: "placeholder" },
        ]);
        onChangeRef.current(mf.getValue("latex-expanded"));
      },

      setLatex: (latex: string) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.setValue(latex, { silenceNotifications: true });
        onChangeRef.current(latex);
        mf.focus();
      },

      focus: () => {
        mfRef.current?.focus();
      },
    }));

    return (
      <div
        className="mt-canvas-container"
        onClick={() => mfRef.current?.focus()}
        style={{
          ["--mt-font-size" as string]: `${fontSize}px`,
          ["--mt-font-family" as string]: fontFamily,
        }}
      >
        <div ref={containerRef} className="mt-canvas-host" />
      </div>
    );
  }
);

MathCanvas.displayName = "MathCanvas";

import React, { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  FileCode2,
  FolderOpen,
  History,
  Image as ImageIcon,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type {
  DelimiterStyle,
  EquationHistoryItem,
  ExportTarget,
  PngExportOptions,
} from "../types/math";

interface ExportBarProps {
  rawLinesText: string;
  nonEmptyLineCount: number;
  onRawLinesTextChange: (text: string) => void;
  exportTarget: ExportTarget;
  onExportTargetChange: (target: ExportTarget) => void;
  delimiterStyle: DelimiterStyle;
  onDelimiterStyleChange: (style: DelimiterStyle) => void;
  onCopyPrimary: () => Promise<void>;
  onCopyPng: () => Promise<void>;
  onOpenMarkdown: () => Promise<void>;
  onSaveMarkdown: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportPng: () => Promise<void>;
  pngOptions: PngExportOptions;
  onPngOptionsChange: (opts: PngExportOptions) => void;
  history: EquationHistoryItem[];
  onLoadHistory: (lines: string[]) => void;
  onClearHistory: () => void;
  statusMessage: string | null;
}

const TARGET_OPTIONS: { id: ExportTarget; label: string; hint: string }[] = [
  { id: "notion", label: "Notion", hint: "Con línea en blanco entre fórmulas + salto final" },
  { id: "obsidian", label: "Obsidian", hint: "Sin línea en blanco entre fórmulas + salto final" },
  { id: "pure-latex", label: "LaTeX puro", hint: "Sin delimitadores $" },
];

const DELIMITER_OPTIONS: { id: DelimiterStyle; label: string; title: string }[] = [
  { id: "inline", label: "$...$", title: "Ecuación en línea ($...$)" },
  { id: "block", label: "$$...$$", title: "Bloque de ecuación ($$...$$)" },
];

export const ExportBar: React.FC<ExportBarProps> = ({
  rawLinesText,
  nonEmptyLineCount,
  onRawLinesTextChange,
  exportTarget,
  onExportTargetChange,
  delimiterStyle,
  onDelimiterStyleChange,
  onCopyPrimary,
  onCopyPng,
  onOpenMarkdown,
  onSaveMarkdown,
  onExportSvg,
  onExportPng,
  pngOptions,
  onPngOptionsChange,
  history,
  onLoadHistory,
  onClearHistory,
  statusMessage,
}) => {
  const [showPngSettings, setShowPngSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [justCopiedText, setJustCopiedText] = useState(false);
  const [justCopiedPng, setJustCopiedPng] = useState(false);

  const hasContent = nonEmptyLineCount > 0;
  const lineCount = Math.max(1, rawLinesText.split("\n").length);
  const textareaRows = Math.min(4, Math.max(1, lineCount));

  const handleCopyClick = async () => {
    await onCopyPrimary();
    setJustCopiedText(true);
    setTimeout(() => setJustCopiedText(false), 1400);
  };

  const handleCopyPngClick = async () => {
    await onCopyPng();
    setJustCopiedPng(true);
    setTimeout(() => setJustCopiedPng(false), 1400);
  };

  const targetMeta = TARGET_OPTIONS.find((t) => t.id === exportTarget);
  const copyButtonLabel =
    exportTarget === "notion"
      ? "Copy Notion"
      : exportTarget === "obsidian"
        ? "Copy Obsidian"
        : "Copy LaTeX";

  return (
    <div className="mt-export-dock">
      {showHistory && (
        <div className="mt-history-drawer">
          <div className="mt-history-header">
            <span>Recent Equations ({history.length})</span>
            {history.length > 0 && (
              <button
                type="button"
                className="mt-link-btn"
                onClick={onClearHistory}
                title="Clear history"
              >
                <Trash2 size={13} /> Clear
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <div className="mt-history-empty">
              Copied or exported equations will appear here for quick reuse.
            </div>
          ) : (
            <div className="mt-history-list">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="mt-history-item"
                  onClick={() => {
                    onLoadHistory(item.lines);
                    setShowHistory(false);
                  }}
                >
                  <code>{item.lines.join("  ⏎  ")}</code>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-latex-bar">
        <div className="mt-latex-label">
          <Code2 size={14} />
          <span>LaTeX</span>
          {nonEmptyLineCount > 1 && <span className="mt-line-badge">{nonEmptyLineCount}L</span>}
        </div>
        <textarea
          rows={textareaRows}
          className="mt-latex-textarea"
          value={rawLinesText}
          onChange={(e) => onRawLinesTextChange(e.target.value)}
          placeholder="Escribe visualmente arriba (Enter = nueva línea) o pega fórmulas LaTeX / Notion / Obsidian aquí..."
          spellCheck={false}
        />
      </div>

      <div className="mt-actions-row">
        <div className="mt-format-group">
          <div className="mt-segmented" role="radiogroup" aria-label="Target format">
            {TARGET_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={exportTarget === opt.id}
                className={`mt-seg-btn ${exportTarget === opt.id ? "active" : ""}`}
                title={opt.hint}
                onClick={() => onExportTargetChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {exportTarget !== "pure-latex" && (
            <div className="mt-segmented" role="radiogroup" aria-label="Math delimiters">
              {DELIMITER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={delimiterStyle === opt.id}
                  className={`mt-seg-btn ${delimiterStyle === opt.id ? "active" : ""}`}
                  title={opt.title}
                  onClick={() => onDelimiterStyleChange(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <span className="mt-format-hint">{targetMeta?.hint}</span>
        </div>

        <div className="mt-export-buttons">
          <button
            type="button"
            className="mt-action-btn mt-btn-ghost"
            onClick={() => setShowHistory((v) => !v)}
            title="Historial de ecuaciones recientes"
          >
            <History size={15} />
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={onOpenMarkdown}
            title="Abrir archivo de fórmula .md (Ctrl+O)"
          >
            <FolderOpen size={14} />
            <span>Abrir .md</span>
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={onSaveMarkdown}
            disabled={!hasContent}
            title="Guardar archivo de fórmula .md con el formato seleccionado (Ctrl+S)"
          >
            <Save size={14} />
            <span>Guardar .md</span>
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={onExportSvg}
            disabled={!hasContent}
            title="Exportar archivo SVG vectorial (Ctrl+Shift+S)"
          >
            <FileCode2 size={14} />
            <span>SVG</span>
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={handleCopyPngClick}
            disabled={!hasContent}
            title={`Copiar imagen PNG al portapapeles (${pngOptions.scale}x, ${pngOptions.background}) (Ctrl+Shift+I)`}
          >
            {justCopiedPng ? <Check size={14} /> : <ImageIcon size={14} />}
            <span>{justCopiedPng ? "PNG!" : "Copy PNG"}</span>
          </button>

          <div className="mt-png-split">
            <button
              type="button"
              className="mt-action-btn mt-btn-secondary mt-png-main"
              onClick={onExportPng}
              disabled={!hasContent}
              title={`Guardar archivo PNG (${pngOptions.scale}x, ${pngOptions.background}) (Ctrl+Shift+P)`}
            >
              <ImageIcon size={14} />
              <span>PNG {pngOptions.scale}x</span>
            </button>
            <button
              type="button"
              className="mt-action-btn mt-btn-secondary mt-png-gear"
              onClick={() => setShowPngSettings((v) => !v)}
              title="Ajustes de PNG (resolución y fondo)"
            >
              <SlidersHorizontal size={13} />
            </button>

            {showPngSettings && (
              <div className="mt-popover mt-png-popover">
                <div className="mt-popover-title">PNG Settings (Copy & Export)</div>
                <label className="mt-png-row">
                  <span>Resolution</span>
                  <select
                    value={pngOptions.scale}
                    onChange={(e) =>
                      onPngOptionsChange({
                        ...pngOptions,
                        scale: Number(e.target.value) as 1 | 2 | 3 | 4,
                      })
                    }
                  >
                    <option value={1}>1x (Standard)</option>
                    <option value={2}>2x (Retina)</option>
                    <option value={3}>3x (High DPI)</option>
                    <option value={4}>4x (Print)</option>
                  </select>
                </label>
                <label className="mt-png-row">
                  <span>Background</span>
                  <select
                    value={pngOptions.background}
                    onChange={(e) =>
                      onPngOptionsChange({
                        ...pngOptions,
                        background: e.target.value as "transparent" | "white",
                      })
                    }
                  >
                    <option value="transparent">Transparent</option>
                    <option value="white">White</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          <button
            type="button"
            className="mt-action-btn mt-btn-primary"
            onClick={handleCopyClick}
            disabled={!hasContent}
            title="Copiar al portapapeles (Ctrl+Shift+C)"
          >
            {justCopiedText ? <Check size={15} /> : <Copy size={15} />}
            <span>{justCopiedText ? "Copied!" : copyButtonLabel}</span>
          </button>
        </div>
      </div>

      {statusMessage && <div className="mt-toast">{statusMessage}</div>}
    </div>
  );
};

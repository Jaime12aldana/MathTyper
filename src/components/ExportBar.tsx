import React, { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  FileCode2,
  History,
  Image as ImageIcon,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { CopyFormat, EquationHistoryItem, PngExportOptions } from "../types/math";

interface ExportBarProps {
  latex: string;
  onLatexChange: (latex: string) => void;
  copyFormat: CopyFormat;
  onCopyFormatChange: (fmt: CopyFormat) => void;
  onCopyPrimary: () => Promise<void>;
  onCopySvg: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportPng: () => Promise<void>;
  pngOptions: PngExportOptions;
  onPngOptionsChange: (opts: PngExportOptions) => void;
  history: EquationHistoryItem[];
  onLoadHistory: (latex: string) => void;
  onClearHistory: () => void;
  statusMessage: string | null;
}

const FORMAT_OPTIONS: { id: CopyFormat; label: string; hint: string }[] = [
  { id: "latex", label: "LaTeX", hint: "Notion / Word / LibreOffice" },
  { id: "inline", label: "$...$", hint: "Inline Markdown / LaTeX" },
  { id: "block", label: "$$...$$", hint: "Display block LaTeX" },
  { id: "mathml", label: "MathML", hint: "Native paste into MS Word / LibreOffice" },
];

export const ExportBar: React.FC<ExportBarProps> = ({
  latex,
  onLatexChange,
  copyFormat,
  onCopyFormatChange,
  onCopyPrimary,
  onCopySvg,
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
  const [justCopied, setJustCopied] = useState(false);

  const handleCopyClick = async () => {
    await onCopyPrimary();
    setJustCopied(true);
    setTimeout(() => setJustCopied(false), 1400);
  };

  const activeHint = FORMAT_OPTIONS.find((f) => f.id === copyFormat)?.hint ?? "";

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
                    onLoadHistory(item.latex);
                    setShowHistory(false);
                  }}
                >
                  <code>{item.latex}</code>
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
        </div>
        <input
          type="text"
          className="mt-latex-input"
          value={latex}
          onChange={(e) => onLatexChange(e.target.value)}
          placeholder="Type visually above or paste LaTeX here (e.g. \frac{-b \pm \sqrt{b^2-4ac}}{2a})"
          spellCheck={false}
        />
      </div>

      <div className="mt-actions-row">
        <div className="mt-format-group">
          <div className="mt-segmented" role="radiogroup" aria-label="Clipboard format">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={copyFormat === opt.id}
                className={`mt-seg-btn ${copyFormat === opt.id ? "active" : ""}`}
                title={opt.hint}
                onClick={() => onCopyFormatChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="mt-format-hint">{activeHint}</span>
        </div>

        <div className="mt-export-buttons">
          <button
            type="button"
            className="mt-action-btn mt-btn-ghost"
            onClick={() => setShowHistory((v) => !v)}
            title="Recent equations history"
          >
            <History size={15} />
            <span>History</span>
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={onCopySvg}
            disabled={!latex.trim()}
            title="Copy standalone vector SVG markup to clipboard"
          >
            <FileCode2 size={15} />
            <span>Copy SVG</span>
          </button>

          <button
            type="button"
            className="mt-action-btn mt-btn-secondary"
            onClick={onExportSvg}
            disabled={!latex.trim()}
            title="Save as vector SVG file (Ctrl+Shift+S)"
          >
            <FileCode2 size={15} />
            <span>SVG</span>
          </button>

          <div className="mt-png-split">
            <button
              type="button"
              className="mt-action-btn mt-btn-secondary mt-png-main"
              onClick={onExportPng}
              disabled={!latex.trim()}
              title={`Save as PNG (${pngOptions.scale}x, ${pngOptions.background}) (Ctrl+Shift+P)`}
            >
              <ImageIcon size={15} />
              <span>PNG {pngOptions.scale}x</span>
            </button>
            <button
              type="button"
              className="mt-action-btn mt-btn-secondary mt-png-gear"
              onClick={() => setShowPngSettings((v) => !v)}
              title="PNG export settings"
            >
              <SlidersHorizontal size={13} />
            </button>

            {showPngSettings && (
              <div className="mt-popover mt-png-popover">
                <div className="mt-popover-title">PNG Export Settings</div>
                <label className="mt-png-row">
                  <span>Resolution</span>
                  <select
                    value={pngOptions.scale}
                    onChange={(e) =>
                      onPngOptionsChange({
                        ...pngOptions,
                        scale: Number(e.target.value) as 2 | 3 | 4,
                      })
                    }
                  >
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
            disabled={!latex.trim()}
            title="Copy to clipboard (Ctrl+Shift+C)"
          >
            {justCopied ? <Check size={15} /> : <Copy size={15} />}
            <span>{justCopied ? "Copied!" : `Copy ${copyFormat === "mathml" ? "MathML" : "LaTeX"}`}</span>
          </button>
        </div>
      </div>

      {statusMessage && <div className="mt-toast">{statusMessage}</div>}
    </div>
  );
};

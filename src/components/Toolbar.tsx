import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, PanelRightClose, PanelRightOpen, ZoomIn, ZoomOut } from "lucide-react";
import { TOOLBAR_TABS } from "../data/toolbarTabs";
import type {
  DelimiterStyle,
  EditorCommand,
  ExportTarget,
  MatrixKind,
  TabId,
  ToolbarButton,
  ToolbarGroup,
} from "../types/math";
import { ToolbarGlyph } from "./ToolbarGlyph";
import { MatrixPickerPopover } from "./MatrixPickerPopover";
import { ColorPickerPopover } from "./ColorPickerPopover";

interface ToolbarSharedProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onInsertLatex: (latex: string) => void;
  onInsertMatrix: (kind: MatrixKind, rows: number, cols: number) => void;
  onCommand: (cmd: EditorCommand) => void;
  onApplyColor: (color: string) => void;
  onApplyBgColor: (color: string) => void;
  autoItalic: boolean;
  fontFamily: string;
  onFontFamilyChange: (font: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  exportTarget: ExportTarget;
  delimiterStyle: DelimiterStyle;
  hasContent: boolean;
  onCopyPrimary: () => Promise<void>;
}

interface PopoverPos {
  top: number;
  left: number;
}

type OpenPopover =
  | { type: "dropdown"; groupId: string; pos?: PopoverPos }
  | { type: "matrix"; buttonId: string; kind: MatrixKind; pos?: PopoverPos }
  | { type: "color"; pos?: PopoverPos }
  | { type: "bgColor"; pos?: PopoverPos }
  | null;

const SECTION_LABELS: Record<TabId, string> = {
  general: "General",
  symbols: "Símbolos",
  arrows: "Flechas",
  greek: "Griego y alfabetos",
  matrices: "Matrices y elemental",
  scripts: "Índices y diseño",
  decorations: "Paréntesis y acentos",
  bigops: "Grandes operadores",
  calculus: "Cálculo",
};

function computeFixedPos(el: HTMLElement | null): PopoverPos | undefined {
  if (!el) return undefined;
  const rect = el.getBoundingClientRect();
  const maxLeft = Math.max(8, window.innerWidth - 200);
  const maxTop = Math.max(8, window.innerHeight - 260);
  return {
    top: Math.min(rect.bottom + 4, maxTop),
    left: Math.min(Math.max(8, rect.left), maxLeft),
  };
}

function useToolbarGroups(props: {
  onInsertLatex: (latex: string) => void;
  onInsertMatrix: (kind: MatrixKind, rows: number, cols: number) => void;
  onCommand: (cmd: EditorCommand) => void;
  onApplyColor: (color: string) => void;
  onApplyBgColor: (color: string) => void;
  autoItalic: boolean;
  fontFamily: string;
  onFontFamilyChange: (font: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  useFixedPopovers: boolean;
}) {
  const [popover, setPopover] = useState<OpenPopover>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopover(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopover(null);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleButtonClick = (btn: ToolbarButton, triggerEl: HTMLElement | null) => {
    const pos = props.useFixedPopovers ? computeFixedPos(triggerEl) : undefined;
    switch (btn.action.type) {
      case "insert":
        props.onInsertLatex(btn.action.latex);
        setPopover(null);
        break;
      case "command":
        props.onCommand(btn.action.command);
        setPopover(null);
        break;
      case "matrixPicker": {
        const { matrixKind } = btn.action;
        setPopover((prev) =>
          prev?.type === "matrix" && prev.buttonId === btn.id
            ? null
            : { type: "matrix", buttonId: btn.id, kind: matrixKind, pos }
        );
        break;
      }
      case "colorPicker":
        setPopover((prev) => (prev?.type === "color" ? null : { type: "color", pos }));
        break;
      case "bgColorPicker":
        setPopover((prev) => (prev?.type === "bgColor" ? null : { type: "bgColor", pos }));
        break;
    }
  };

  const renderGroup = (group: ToolbarGroup) => {
    const isDropdownOpen = popover?.type === "dropdown" && popover.groupId === group.id;

    return (
      <div className="mt-group" key={group.id} title={group.label}>
        <div
          className={`mt-group-grid mt-rows-${group.rows}`}
          style={{
            gridTemplateRows: `repeat(${group.rows}, 1fr)`,
          }}
        >
          {group.items.map((btn) => {
            const isHighlighted =
              (btn.id === "fmt-auto" && props.autoItalic) ||
              (popover?.type === "matrix" && popover.buttonId === btn.id) ||
              (popover?.type === "color" && btn.id === "fmt-color") ||
              (popover?.type === "bgColor" && btn.id === "fmt-bg");

            const fixedStyle: React.CSSProperties | undefined =
              props.useFixedPopovers && popover && "pos" in popover && popover.pos
                ? { position: "fixed", top: popover.pos.top, left: popover.pos.left, zIndex: 300 }
                : undefined;

            return (
              <div className="mt-btn-wrap" key={btn.id}>
                <button
                  type="button"
                  className={`mt-btn ${group.rows === 2 ? "mt-btn-lg" : "mt-btn-sm"} ${
                    isHighlighted ? "mt-btn-active" : ""
                  }`}
                  title={btn.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => handleButtonClick(btn, e.currentTarget)}
                >
                  <ToolbarGlyph id={btn.id} label={btn.label} />
                </button>

                {popover?.type === "matrix" && popover.buttonId === btn.id && (
                  <div style={fixedStyle} className={fixedStyle ? "mt-fixed-pop-anchor" : undefined}>
                    <MatrixPickerPopover
                      kind={popover.kind}
                      onSelect={props.onInsertMatrix}
                      onClose={() => setPopover(null)}
                    />
                  </div>
                )}

                {popover?.type === "color" && btn.id === "fmt-color" && (
                  <div style={fixedStyle} className={fixedStyle ? "mt-fixed-pop-anchor" : undefined}>
                    <ColorPickerPopover
                      title="Text Color"
                      initialColor="#000000"
                      onSelect={props.onApplyColor}
                      onClose={() => setPopover(null)}
                    />
                  </div>
                )}

                {popover?.type === "bgColor" && btn.id === "fmt-bg" && (
                  <div style={fixedStyle} className={fixedStyle ? "mt-fixed-pop-anchor" : undefined}>
                    <ColorPickerPopover
                      title="Highlight Color"
                      initialColor="#ffff00"
                      onSelect={props.onApplyBgColor}
                      onClose={() => setPopover(null)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {group.dropdown && group.dropdown.length > 0 && (
          <div className="mt-dropdown-wrap">
            <button
              type="button"
              className={`mt-dropdown-trigger ${isDropdownOpen ? "open" : ""}`}
              title={`More ${group.label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                const pos = props.useFixedPopovers ? computeFixedPos(e.currentTarget) : undefined;
                setPopover((prev) =>
                  prev?.type === "dropdown" && prev.groupId === group.id
                    ? null
                    : { type: "dropdown", groupId: group.id, pos }
                );
              }}
            >
              <span className="mt-caret">▸</span>
            </button>

            {isDropdownOpen && (
              <div
                className="mt-popover mt-flyout"
                style={{
                  gridTemplateColumns: `repeat(${group.dropdownCols ?? 3}, 34px)`,
                  ...(props.useFixedPopovers && popover.pos
                    ? { position: "fixed", top: popover.pos.top, left: popover.pos.left, zIndex: 300 }
                    : {}),
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {group.dropdown.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    className="mt-btn mt-btn-flyout"
                    title={sub.title}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => handleButtonClick(sub, e.currentTarget)}
                  >
                    <ToolbarGlyph id={sub.id} label={sub.label} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderFontControls = () => (
    <div className="mt-group mt-font-controls">
      <select
        className="mt-select"
        aria-label="Math Font"
        value={props.fontFamily}
        onChange={(e) => props.onFontFamilyChange(e.target.value)}
      >
        <option value="KaTeX_Main, serif">— Font (KaTeX) —</option>
        <option value="Cambria Math, STIX Two Math, serif">Cambria / STIX</option>
        <option value="Latin Modern Math, serif">Latin Modern</option>
        <option value="system-ui, sans-serif">Sans-Serif</option>
      </select>

      <select
        className="mt-select"
        aria-label="Font Size"
        value={props.fontSize}
        onChange={(e) => props.onFontSizeChange(Number(e.target.value))}
      >
        <option value={22}>Size: 18pt</option>
        <option value={28}>Size: 24pt</option>
        <option value={34}>Size: 30pt</option>
        <option value={42}>Size: 36pt</option>
        <option value={52}>Size: 48pt</option>
      </select>
    </div>
  );

  return { containerRef, setPopover, renderGroup, renderFontControls };
}

/**
 * Top bar:
 * - Collapsed mode: classic 9-tab MathType ribbon + top-right square Copy button + Zoom + Expand button.
 * - Expanded mode: slim top header with Zoom, Collapse button, and square Copy button (all 9 sections move to the left SidePanel).
 */
export const Toolbar: React.FC<ToolbarSharedProps> = (props) => {
  const {
    activeTab,
    onTabChange,
    isExpanded,
    onToggleExpanded,
    zoom,
    onZoomIn,
    onZoomOut,
    onZoomReset,
    exportTarget,
    delimiterStyle,
    hasContent,
    onCopyPrimary,
  } = props;

  const [justCopied, setJustCopied] = useState(false);
  const { containerRef, setPopover, renderGroup, renderFontControls } = useToolbarGroups({
    ...props,
    useFixedPopovers: false,
  });

  const currentTab = TOOLBAR_TABS.find((t) => t.id === activeTab) ?? TOOLBAR_TABS[0];

  const handleTopCopyClick = async () => {
    if (!hasContent) return;
    await onCopyPrimary();
    setJustCopied(true);
    setTimeout(() => setJustCopied(false), 1400);
  };

  const targetShort =
    exportTarget === "notion"
      ? `Notion ${delimiterStyle === "inline" ? "$" : "$$"}`
      : exportTarget === "obsidian"
        ? `Obsidian ${delimiterStyle === "inline" ? "$" : "$$"}`
        : "LaTeX";

  return (
    <div
      className={`mt-toolbar-shell ${isExpanded ? "mt-toolbar-shell-compact" : ""}`}
      ref={containerRef}
    >
      <div className="mt-top-header">
        {!isExpanded ? (
          <div className="mt-tabs-row" role="tablist" aria-label="Math symbol categories">
            {TOOLBAR_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tab.id === activeTab}
                className={`mt-tab ${tab.id === activeTab ? "active" : ""}`}
                title={SECTION_LABELS[tab.id]}
                onClick={() => {
                  onTabChange(tab.id);
                  setPopover(null);
                }}
              >
                <span className="mt-tab-icon">{tab.iconText}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-expanded-header-title">
            <PanelRightClose size={15} />
            <span>Panel lateral de símbolos</span>
          </div>
        )}

        <div className="mt-top-utilities">
          <div className="mt-zoom-pill" title="Zoom (Ctrl + / Ctrl - / Ctrl 0 / Ctrl+Rueda)">
            <button
              type="button"
              className="mt-zoom-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onZoomOut}
              title="Zoom Out (Ctrl+-)"
            >
              <ZoomOut size={13} />
            </button>
            <button
              type="button"
              className="mt-zoom-value"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onZoomReset}
              title="Restablecer zoom 100% (Ctrl+0)"
            >
              {zoom}%
            </button>
            <button
              type="button"
              className="mt-zoom-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onZoomIn}
              title="Zoom In (Ctrl++)"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          <button
            type="button"
            className={`mt-expand-btn ${isExpanded ? "active" : ""}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onToggleExpanded();
              setPopover(null);
            }}
            title={
              isExpanded
                ? "Volver a vista contraída por pestañas"
                : "Expandir secciones en un panel lateral"
            }
          >
            {isExpanded ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
            <span>{isExpanded ? "Vista por pestañas" : "Panel lateral"}</span>
          </button>

          {isExpanded && (
            <button
              type="button"
              className={`mt-top-copy-square mt-top-copy-square-sm ${justCopied ? "copied" : ""}`}
              disabled={!hasContent}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleTopCopyClick}
              title={`Copiar al portapapeles como ${targetShort} (Ctrl+Shift+C)`}
            >
              {justCopied ? <Check size={18} /> : <Copy size={18} />}
              <span className="mt-top-copy-label">{justCopied ? "Copiado" : "Copiar"}</span>
              <span className="mt-top-copy-sub">{targetShort}</span>
            </button>
          )}
        </div>
      </div>

      {!isExpanded && (
        <div className="mt-ribbon" role="tabpanel">
          <div className="mt-ribbon-groups">
            {currentTab.groups.map((group) => renderGroup(group))}
            {activeTab === "general" && renderFontControls()}
          </div>

          <button
            type="button"
            className={`mt-top-copy-square ${justCopied ? "copied" : ""}`}
            disabled={!hasContent}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleTopCopyClick}
            title={`Copiar al portapapeles como ${targetShort} (Ctrl+Shift+C)`}
          >
            {justCopied ? <Check size={22} /> : <Copy size={22} />}
            <span className="mt-top-copy-label">{justCopied ? "Copiado" : "Copiar"}</span>
            <span className="mt-top-copy-sub">{targetShort}</span>
          </button>
        </div>
      )}
    </div>
  );
};

interface SidePanelProps {
  width: number;
  onInsertLatex: (latex: string) => void;
  onInsertMatrix: (kind: MatrixKind, rows: number, cols: number) => void;
  onCommand: (cmd: EditorCommand) => void;
  onApplyColor: (color: string) => void;
  onApplyBgColor: (color: string) => void;
  autoItalic: boolean;
  fontFamily: string;
  onFontFamilyChange: (font: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
}

/**
 * Expanded mode Right Side Panel showing all 9 sections cleanly labeled and stacked vertically.
 */
export const ExpandedSidePanel: React.FC<SidePanelProps> = (props) => {
  const { containerRef, renderGroup, renderFontControls } = useToolbarGroups({
    ...props,
    useFixedPopovers: true,
  });

  return (
    <aside
      className="mt-side-panel"
      style={{ width: `${props.width}px` }}
      ref={containerRef}
      aria-label="Panel lateral de símbolos"
    >
      {TOOLBAR_TABS.map((tab) => (
        <section className="mt-section-card mt-side-section" key={tab.id}>
          <div className="mt-section-title">{SECTION_LABELS[tab.id]}</div>
          <div className="mt-section-body">
            {tab.groups.map((group) => renderGroup(group))}
            {tab.id === "general" && renderFontControls()}
          </div>
        </section>
      ))}
    </aside>
  );
};

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, ZoomIn, ZoomOut } from "lucide-react";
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

interface ToolbarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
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

type OpenPopover =
  | { type: "dropdown"; groupId: string }
  | { type: "matrix"; buttonId: string; kind: MatrixKind }
  | { type: "color" }
  | { type: "bgColor" }
  | null;

interface VisibleGroupEntry {
  tabId: TabId;
  tabShort: string;
  group: ToolbarGroup;
  isExtra: boolean;
}

const EXTRA_TAB_PRIORITY: TabId[] = [
  "general",
  "greek",
  "calculus",
  "symbols",
  "matrices",
  "arrows",
  "bigops",
  "decorations",
  "scripts",
];

function estimateGroupWidthPx(group: ToolbarGroup): number {
  const cols = Math.ceil(group.items.length / group.rows);
  const colWidth = group.rows === 2 ? 33 : 25;
  const dropdownWidth = group.dropdown && group.dropdown.length > 0 ? 15 : 0;
  return cols * colWidth + dropdownWidth + 16;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTab,
  onTabChange,
  onInsertLatex,
  onInsertMatrix,
  onCommand,
  onApplyColor,
  onApplyBgColor,
  autoItalic,
  fontFamily,
  onFontFamilyChange,
  fontSize,
  onFontSizeChange,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  exportTarget,
  delimiterStyle,
  hasContent,
  onCopyPrimary,
}) => {
  const [popover, setPopover] = useState<OpenPopover>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [ribbonWidth, setRibbonWidth] = useState<number>(1100);
  const [justCopied, setJustCopied] = useState<boolean>(false);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const ribbonBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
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

  useEffect(() => {
    const el = ribbonBodyRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setRibbonWidth(w);
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visibleGroups = useMemo<VisibleGroupEntry[]>(() => {
    const activeTabObj = TOOLBAR_TABS.find((t) => t.id === activeTab) ?? TOOLBAR_TABS[0];

    if (isExpanded) {
      // Show active tab first, followed by all remaining tabs so every symbol is 1 click away
      const orderedTabs = [
        activeTabObj,
        ...TOOLBAR_TABS.filter((t) => t.id !== activeTabObj.id),
      ];
      const all: VisibleGroupEntry[] = [];
      for (const tab of orderedTabs) {
        for (const group of tab.groups) {
          all.push({
            tabId: tab.id,
            tabShort: tab.title,
            group,
            isExtra: tab.id !== activeTabObj.id,
          });
        }
      }
      return all;
    }

    // Smart responsive single-row fill: always show active tab groups, then fill any
    // remaining horizontal width with high-utility groups from other tabs.
    const entries: VisibleGroupEntry[] = activeTabObj.groups.map((group) => ({
      tabId: activeTabObj.id,
      tabShort: activeTabObj.title,
      group,
      isExtra: false,
    }));

    let usedWidth = entries.reduce((sum, e) => sum + estimateGroupWidthPx(e.group), 0);
    if (activeTabObj.id === "general") {
      usedWidth += 135; // font & size selectors
    }

    const available = ribbonWidth - 16;
    if (usedWidth < available - 90) {
      for (const tabId of EXTRA_TAB_PRIORITY) {
        if (tabId === activeTabObj.id) continue;
        const otherTab = TOOLBAR_TABS.find((t) => t.id === tabId);
        if (!otherTab) continue;

        for (const group of otherTab.groups) {
          // Skip redundant edit/format groups when borrowing from general
          if (tabId === "general" && (group.id === "gen-edit" || group.id === "gen-format")) {
            continue;
          }
          const w = estimateGroupWidthPx(group);
          if (usedWidth + w <= available) {
            entries.push({
              tabId: otherTab.id,
              tabShort: otherTab.title,
              group,
              isExtra: true,
            });
            usedWidth += w;
          }
        }
      }
    }

    return entries;
  }, [activeTab, isExpanded, ribbonWidth]);

  const handleButtonClick = (btn: ToolbarButton) => {
    switch (btn.action.type) {
      case "insert":
        onInsertLatex(btn.action.latex);
        setPopover(null);
        break;
      case "command":
        onCommand(btn.action.command);
        setPopover(null);
        break;
      case "matrixPicker": {
        const { matrixKind } = btn.action;
        setPopover((prev) =>
          prev?.type === "matrix" && prev.buttonId === btn.id
            ? null
            : { type: "matrix", buttonId: btn.id, kind: matrixKind }
        );
        break;
      }
      case "colorPicker":
        setPopover((prev) => (prev?.type === "color" ? null : { type: "color" }));
        break;
      case "bgColorPicker":
        setPopover((prev) => (prev?.type === "bgColor" ? null : { type: "bgColor" }));
        break;
    }
  };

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

  const renderGroup = (entry: VisibleGroupEntry) => {
    const { group, isExtra, tabShort } = entry;
    const isDropdownOpen = popover?.type === "dropdown" && popover.groupId === group.id;

    return (
      <div
        className={`mt-group ${isExtra ? "mt-group-extra" : ""}`}
        key={group.id}
        title={`${tabShort} — ${group.label}`}
      >
        <div
          className={`mt-group-grid mt-rows-${group.rows}`}
          style={{
            gridTemplateRows: `repeat(${group.rows}, 1fr)`,
          }}
        >
          {group.items.map((btn) => {
            const isHighlighted =
              (btn.id === "fmt-auto" && autoItalic) ||
              (popover?.type === "matrix" && popover.buttonId === btn.id) ||
              (popover?.type === "color" && btn.id === "fmt-color") ||
              (popover?.type === "bgColor" && btn.id === "fmt-bg");

            return (
              <div className="mt-btn-wrap" key={btn.id}>
                <button
                  type="button"
                  className={`mt-btn ${group.rows === 2 ? "mt-btn-lg" : "mt-btn-sm"} ${
                    isHighlighted ? "mt-btn-active" : ""
                  }`}
                  title={btn.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleButtonClick(btn)}
                >
                  <ToolbarGlyph id={btn.id} label={btn.label} />
                </button>

                {popover?.type === "matrix" && popover.buttonId === btn.id && (
                  <MatrixPickerPopover
                    kind={popover.kind}
                    onSelect={onInsertMatrix}
                    onClose={() => setPopover(null)}
                  />
                )}

                {popover?.type === "color" && btn.id === "fmt-color" && (
                  <ColorPickerPopover
                    title="Text Color"
                    initialColor="#000000"
                    onSelect={onApplyColor}
                    onClose={() => setPopover(null)}
                  />
                )}

                {popover?.type === "bgColor" && btn.id === "fmt-bg" && (
                  <ColorPickerPopover
                    title="Highlight Color"
                    initialColor="#ffff00"
                    onSelect={onApplyBgColor}
                    onClose={() => setPopover(null)}
                  />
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
              onClick={() =>
                setPopover((prev) =>
                  prev?.type === "dropdown" && prev.groupId === group.id
                    ? null
                    : { type: "dropdown", groupId: group.id }
                )
              }
            >
              <span className="mt-caret">▸</span>
            </button>

            {isDropdownOpen && (
              <div
                className="mt-popover mt-flyout"
                style={{
                  gridTemplateColumns: `repeat(${group.dropdownCols ?? 3}, 34px)`,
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
                    onClick={() => handleButtonClick(sub)}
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

  return (
    <div className="mt-toolbar-shell" ref={toolbarRef}>
      <div className="mt-top-header">
        <div className="mt-tabs-row" role="tablist" aria-label="Math symbol categories">
          {TOOLBAR_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === activeTab}
              className={`mt-tab ${tab.id === activeTab ? "active" : ""}`}
              title={tab.title}
              onClick={() => {
                onTabChange(tab.id);
                setPopover(null);
              }}
            >
              <span className="mt-tab-icon">{tab.iconText}</span>
            </button>
          ))}
        </div>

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
              setIsExpanded((v) => !v);
              setPopover(null);
            }}
            title={
              isExpanded
                ? "Contraer barra de símbolos"
                : "Expandir hacia abajo para mostrar todas las pestañas a la vez"
            }
          >
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{isExpanded ? "Contraer" : "Expandir todo"}</span>
          </button>
        </div>
      </div>

      <div className={`mt-ribbon ${isExpanded ? "mt-ribbon-expanded" : ""}`} role="tabpanel">
        <div
          className={`mt-ribbon-groups ${isExpanded ? "mt-ribbon-wrap" : ""}`}
          ref={ribbonBodyRef}
        >
          {visibleGroups.map((entry) => renderGroup(entry))}

          {(activeTab === "general" || isExpanded) && (
            <div className="mt-group mt-font-controls">
              <select
                className="mt-select"
                aria-label="Math Font"
                value={fontFamily}
                onChange={(e) => onFontFamilyChange(e.target.value)}
              >
                <option value="KaTeX_Main, serif">— Font (KaTeX) —</option>
                <option value="Cambria Math, STIX Two Math, serif">Cambria / STIX</option>
                <option value="Latin Modern Math, serif">Latin Modern</option>
                <option value="system-ui, sans-serif">Sans-Serif</option>
              </select>

              <select
                className="mt-select"
                aria-label="Font Size"
                value={fontSize}
                onChange={(e) => onFontSizeChange(Number(e.target.value))}
              >
                <option value={22}>Size: 18pt</option>
                <option value={28}>Size: 24pt</option>
                <option value={34}>Size: 30pt</option>
                <option value={42}>Size: 36pt</option>
                <option value={52}>Size: 48pt</option>
              </select>
            </div>
          )}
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
    </div>
  );
};

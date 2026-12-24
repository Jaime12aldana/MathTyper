import React, { useEffect, useRef, useState } from "react";
import { TOOLBAR_TABS } from "../data/toolbarTabs";
import type { EditorCommand, MatrixKind, TabId, ToolbarButton, ToolbarGroup } from "../types/math";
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
}

type OpenPopover =
  | { type: "dropdown"; groupId: string }
  | { type: "matrix"; buttonId: string; kind: MatrixKind }
  | { type: "color" }
  | { type: "bgColor" }
  | null;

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
}) => {
  const [popover, setPopover] = useState<OpenPopover>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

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

  const currentTab = TOOLBAR_TABS.find((t) => t.id === activeTab) ?? TOOLBAR_TABS[0];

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

      <div className="mt-ribbon" role="tabpanel">
        <div className="mt-ribbon-groups">
          {currentTab.groups.map((group) => renderGroup(group))}

          {activeTab === "general" && (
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
      </div>
    </div>
  );
};

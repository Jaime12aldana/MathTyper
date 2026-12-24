export type TabId =
  | "general"
  | "symbols"
  | "arrows"
  | "greek"
  | "matrices"
  | "scripts"
  | "decorations"
  | "bigops"
  | "calculus";

export type MatrixKind = "matrix" | "vmatrix" | "bmatrix" | "pmatrix";

export type ToolbarItemAction =
  | { type: "insert"; latex: string }
  | { type: "matrixPicker"; matrixKind: MatrixKind }
  | { type: "command"; command: EditorCommand }
  | { type: "colorPicker" }
  | { type: "bgColorPicker" };

export type EditorCommand =
  | "copy"
  | "cut"
  | "paste"
  | "undo"
  | "redo"
  | "bold"
  | "italic"
  | "toggleAutoItalic"
  | "textMode"
  | "clear";

export interface ToolbarButton {
  id: string;
  label: string;
  title: string;
  /** Optional small custom SVG or Math-styled label hint */
  badge?: string;
  action: ToolbarItemAction;
  wide?: boolean;
  tall?: boolean;
}

export interface ToolbarGroup {
  id: string;
  label: string;
  /** Number of rows in this grid group (2 or 3) */
  rows: 2 | 3;
  items: ToolbarButton[];
  /** Optional flyout dropdown items triggered by the right edge arrow */
  dropdown?: ToolbarButton[];
  dropdownCols?: number;
}

export interface ToolbarTab {
  id: TabId;
  title: string;
  iconText: string;
  groups: ToolbarGroup[];
}

export type CopyFormat = "latex" | "inline" | "block" | "mathml";

export interface PngExportOptions {
  scale: 2 | 3 | 4;
  background: "transparent" | "white";
  padding: number;
}

export interface EquationHistoryItem {
  id: string;
  latex: string;
  timestamp: number;
}

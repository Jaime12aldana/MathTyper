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
  badge?: string;
  action: ToolbarItemAction;
  wide?: boolean;
  tall?: boolean;
}

export interface ToolbarGroup {
  id: string;
  label: string;
  rows: 2 | 3;
  items: ToolbarButton[];
  dropdown?: ToolbarButton[];
  dropdownCols?: number;
}

export interface ToolbarTab {
  id: TabId;
  title: string;
  iconText: string;
  groups: ToolbarGroup[];
}

export type ExportTarget = "notion" | "obsidian" | "pure-latex";

export type DelimiterStyle = "inline" | "block";

export interface EquationLine {
  id: string;
  latex: string;
}

export interface PngExportOptions {
  scale: 1 | 2 | 3 | 4;
  background: "transparent" | "white";
  padding: number;
}

export interface EquationHistoryItem {
  id: string;
  lines: string[];
  timestamp: number;
}

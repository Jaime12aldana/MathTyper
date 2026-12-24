import React, { useState } from "react";
import type { MatrixKind } from "../types/math";

interface MatrixPickerPopoverProps {
  kind: MatrixKind;
  onSelect: (kind: MatrixKind, rows: number, cols: number) => void;
  onClose: () => void;
}

const GRID_SIZE = 6;

export const MatrixPickerPopover: React.FC<MatrixPickerPopoverProps> = ({
  kind,
  onSelect,
  onClose,
}) => {
  const [hoverRow, setHoverRow] = useState(2);
  const [hoverCol, setHoverCol] = useState(2);
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);

  const handleCellClick = (r: number, c: number) => {
    onSelect(kind, r, c);
    onClose();
  };

  const handleCustomInsert = (e: React.FormEvent) => {
    e.preventDefault();
    const safeR = Math.max(1, Math.min(12, rows));
    const safeC = Math.max(1, Math.min(12, cols));
    onSelect(kind, safeR, safeC);
    onClose();
  };

  return (
    <div className="mt-popover mt-matrix-popover" onMouseDown={(e) => e.stopPropagation()}>
      <div className="mt-matrix-grid">
        {Array.from({ length: GRID_SIZE }, (_, rIdx) => {
          const r = rIdx + 1;
          return (
            <div className="mt-matrix-row" key={r}>
              {Array.from({ length: GRID_SIZE }, (_, cIdx) => {
                const c = cIdx + 1;
                const active = r <= hoverRow && c <= hoverCol;
                return (
                  <button
                    key={c}
                    type="button"
                    className={`mt-matrix-cell ${active ? "active" : ""}`}
                    onMouseEnter={() => {
                      setHoverRow(r);
                      setHoverCol(c);
                      setRows(r);
                      setCols(c);
                    }}
                    onClick={() => handleCellClick(r, c)}
                    title={`${r} × ${c}`}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      <form className="mt-matrix-controls" onSubmit={handleCustomInsert}>
        <label className="mt-matrix-field">
          <span>Rows:</span>
          <input
            type="number"
            min={1}
            max={12}
            value={rows}
            onChange={(e) => setRows(Number(e.target.value) || 1)}
          />
        </label>
        <label className="mt-matrix-field">
          <span>Columns:</span>
          <input
            type="number"
            min={1}
            max={12}
            value={cols}
            onChange={(e) => setCols(Number(e.target.value) || 1)}
          />
        </label>
        <button type="submit" className="mt-matrix-apply">
          Insert {rows}×{cols}
        </button>
      </form>
    </div>
  );
};

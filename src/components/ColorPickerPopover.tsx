import React, { useState } from "react";
import { MATHTYPE_COLORS } from "../data/toolbarTabs";

interface ColorPickerPopoverProps {
  title: string;
  initialColor?: string;
  onSelect: (hexColor: string) => void;
  onClose: () => void;
}

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  title,
  initialColor = "#000000",
  onSelect,
  onClose,
}) => {
  const [hex, setHex] = useState(initialColor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = hex.startsWith("#") ? hex : `#${hex}`;
    if (/^#[0-9a-fA-F]{3,6}$/.test(normalized)) {
      onSelect(normalized);
      onClose();
    }
  };

  return (
    <div className="mt-popover mt-color-popover" onMouseDown={(e) => e.stopPropagation()}>
      <div className="mt-popover-title">{title}</div>
      <div className="mt-color-grid">
        {MATHTYPE_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className="mt-color-swatch"
            style={{ backgroundColor: color }}
            title={color}
            onClick={() => {
              onSelect(color);
              onClose();
            }}
          />
        ))}
      </div>
      <form className="mt-color-input-row" onSubmit={handleSubmit}>
        <label htmlFor="mt-hex-input">Color:</label>
        <input
          id="mt-hex-input"
          type="text"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          maxLength={7}
          spellCheck={false}
        />
      </form>
    </div>
  );
};

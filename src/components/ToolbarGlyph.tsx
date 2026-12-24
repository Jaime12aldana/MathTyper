import React from "react";

interface ToolbarGlyphProps {
  id: string;
  label: string;
}

const Box = ({ x, y, w = 6, h = 7 }: { x: number; y: number; w?: number; h?: number }) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    rx="0.8"
    fill="#e9f9ee"
    stroke="#1d8348"
    strokeWidth="1.2"
  />
);

/**
 * Renders crisp MathType-style miniature vector icons for structural templates
 * (fractions, roots, scripts, matrices, fences, integrals, limits, etc.),
 * falling back to styled typography for single symbols.
 */
export const ToolbarGlyph: React.FC<ToolbarGlyphProps> = ({ id, label }) => {
  switch (id) {
    case "gen-frac":
    case "scr-dfrac":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={9} y={2} w={6} h={7} />
          <line x1="6" y1="12" x2="18" y2="12" stroke="currentColor" strokeWidth="1.6" />
          <Box x={9} y={15} w={6} h={7} />
        </svg>
      );
    case "scr-tfrac":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={9.5} y={4} w={5} h={5.5} />
          <line x1="7" y1="12" x2="17" y2="12" stroke="currentColor" strokeWidth="1.4" />
          <Box x={9.5} y={14.5} w={5} h={5.5} />
        </svg>
      );
    case "gen-bevel-frac":
    case "scr-bfrac":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={3} y={4} w={5.5} h={6.5} />
          <line x1="15.5" y1="4" x2="8.5" y2="20" stroke="currentColor" strokeWidth="1.5" />
          <Box x={15.5} y={13} w={5.5} h={6.5} />
        </svg>
      );
    case "scr-sfrac":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={4} y={6} w={4.5} h={5} />
          <line x1="15" y1="5" x2="9" y2="19" stroke="currentColor" strokeWidth="1.3" />
          <Box x={15.5} y={13} w={4.5} h={5} />
        </svg>
      );
    case "gen-sqrt":
    case "scr-sqrt":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M2 14 L5 14 L8 20 L11.5 5 L22 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <Box x={13} y={9} w={6.5} h={8.5} />
        </svg>
      );
    case "gen-nthroot":
    case "scr-nth":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={2} y={4} w={4.5} h={5} />
          <path d="M3 14 L6 14 L8.5 20 L12 5 L22 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <Box x={13.5} y={9} w={6.5} h={8.5} />
        </svg>
      );
    case "gen-sup":
    case "scr-sup":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={5} y={9} w={7} h={9.5} />
          <Box x={14} y={4} w={5} h={6} />
        </svg>
      );
    case "gen-sub":
    case "scr-sub":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={5} y={5} w={7} h={9.5} />
          <Box x={14} y={13} w={5} h={6} />
        </svg>
      );
    case "scr-subsup":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={5} y={7} w={7} h={9.5} />
          <Box x={14} y={3} w={4.8} h={5.5} />
          <Box x={14} y={14} w={4.8} h={5.5} />
        </svg>
      );
    case "scr-presup":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={4} y={4} w={4.8} h={5.5} />
          <Box x={11} y={9} w={7} h={9.5} />
        </svg>
      );
    case "scr-presub":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={4} y={13} w={4.8} h={5.5} />
          <Box x={11} y={5} w={7} h={9.5} />
        </svg>
      );
    case "scr-presubsup":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={4} y={3} w={4.6} h={5.2} />
          <Box x={4} y={14} w={4.6} h={5.2} />
          <Box x={11} y={7} w={7} h={9.5} />
        </svg>
      );
    case "gen-paren":
    case "dec-paren":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M7 4 Q3 12 7 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <Box x={9} y={7.5} w={6} h={9} />
          <path d="M17 4 Q21 12 17 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "gen-brack":
    case "dec-brack":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M7.5 4 L4.5 4 L4.5 20 L7.5 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <Box x={9} y={7.5} w={6} h={9} />
          <path d="M16.5 4 L19.5 4 L19.5 20 L16.5 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "gen-abs":
    case "dec-abs":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <line x1="5.5" y1="4" x2="5.5" y2="20" stroke="currentColor" strokeWidth="1.5" />
          <Box x={9} y={7.5} w={6} h={9} />
          <line x1="18.5" y1="4" x2="18.5" y2="20" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "dec-norm":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <line x1="4" y1="4" x2="4" y2="20" stroke="currentColor" strokeWidth="1.3" />
          <line x1="6.5" y1="4" x2="6.5" y2="20" stroke="currentColor" strokeWidth="1.3" />
          <Box x={9} y={7.5} w={6} h={9} />
          <line x1="17.5" y1="4" x2="17.5" y2="20" stroke="currentColor" strokeWidth="1.3" />
          <line x1="20" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case "gen-brace":
    case "dec-brace":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="2.5" y="17.5" fontSize="16" fill="currentColor" fontFamily="serif">{"{"}</text>
          <Box x={9.2} y={7.5} w={5.6} h={9} />
          <text x="15.2" y="17.5" fontSize="16" fill="currentColor" fontFamily="serif">{"}"}</text>
        </svg>
      );
    case "dec-angle":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M7.5 4 L3.5 12 L7.5 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <Box x={9} y={7.5} w={6} h={9} />
          <path d="M16.5 4 L20.5 12 L16.5 20" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "mat-plain":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          {[4, 10, 16].map((x) =>
            [4, 10, 16].map((y) => <Box key={`${x}-${y}`} x={x} y={y} w={3.6} h={4} />)
          )}
        </svg>
      );
    case "mat-det":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <line x1="3.5" y1="3" x2="3.5" y2="21" stroke="currentColor" strokeWidth="1.5" />
          <Box x={6.5} y={5} w={4.2} h={5.5} />
          <Box x={13.2} y={5} w={4.2} h={5.5} />
          <Box x={6.5} y={13} w={4.2} h={5.5} />
          <Box x={13.2} y={13} w={4.2} h={5.5} />
          <line x1="20.5" y1="3" x2="20.5" y2="21" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "mat-brack":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M6 3 L3 3 L3 21 L6 21" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <Box x={6.5} y={5} w={4.2} h={5.5} />
          <Box x={13.2} y={5} w={4.2} h={5.5} />
          <Box x={6.5} y={13} w={4.2} h={5.5} />
          <Box x={13.2} y={13} w={4.2} h={5.5} />
          <path d="M18 3 L21 3 L21 21 L18 21" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "mat-paren":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <path d="M6 3 Q2 12 6 21" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <Box x={6.8} y={5} w={4} h={5.5} />
          <Box x={13.2} y={5} w={4} h={5.5} />
          <Box x={6.8} y={13} w={4} h={5.5} />
          <Box x={13.2} y={13} w={4} h={5.5} />
          <path d="M18 3 Q22 12 18 21" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "big-sum-ab":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={10} y={1} w={4} h={4} />
          <text x="6.5" y="16" fontSize="14" fill="currentColor" fontFamily="serif">Σ</text>
          <Box x={10} y={18.5} w={4} h={4} />
        </svg>
      );
    case "big-sum-b":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="6" y="15.5" fontSize="15" fill="currentColor" fontFamily="serif">Σ</text>
          <Box x={9.5} y={18} w={4.5} h={4.5} />
        </svg>
      );
    case "big-prod-ab":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <Box x={10} y={1} w={4} h={4} />
          <text x="6" y="16" fontSize="14" fill="currentColor" fontFamily="serif">∏</text>
          <Box x={10} y={18.5} w={4} h={4} />
        </svg>
      );
    case "calc-dint":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="6" y="18.5" fontSize="18" fill="currentColor" fontFamily="serif">∫</text>
          <Box x={13} y={2} w={4.5} h={5} />
          <Box x={12} y={16.5} w={4.5} h={5} />
        </svg>
      );
    case "calc-iint":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="6" y="18.5" fontSize="18" fill="currentColor" fontFamily="serif">∫</text>
          <Box x={12} y={16.5} w={4.5} h={5} />
        </svg>
      );
    case "calc-ddx":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="4" y="10" fontSize="9.5" fill="currentColor" fontFamily="serif">d</text>
          <Box x={11} y={3} w={5} h={6.5} />
          <line x1="3" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="1.4" />
          <text x="4" y="21" fontSize="9.5" fill="currentColor" fontFamily="serif">d</text>
          <Box x={11} y={14} w={5} h={6.5} />
        </svg>
      );
    case "calc-ppx":
      return (
        <svg viewBox="0 0 24 24" className="mt-glyph">
          <text x="4" y="10" fontSize="9.5" fill="currentColor" fontFamily="serif">∂</text>
          <Box x={11} y={3} w={5} h={6.5} />
          <line x1="3" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="1.4" />
          <text x="4" y="21" fontSize="9.5" fill="currentColor" fontFamily="serif">∂</text>
          <Box x={11} y={14} w={5} h={6.5} />
        </svg>
      );
    case "fmt-bold":
      return <span className="mt-fmt-bold">B</span>;
    case "fmt-italic":
      return (
        <span className="mt-fmt-italic">
          1<i>b</i>
        </span>
      );
    case "fmt-auto":
      return (
        <span className="mt-fmt-auto">
          1<i>b</i>
        </span>
      );
    case "fmt-color":
      return (
        <span className="mt-fmt-color">
          <span className="mt-fmt-color-a">A</span>
          <span className="mt-fmt-color-dots" />
        </span>
      );
    case "fmt-bg":
      return <span className="mt-fmt-bg">Ω</span>;
    case "fmt-text":
      return <span className="mt-fmt-text">T</span>;
    default:
      return <span className="mt-glyph-text">{label}</span>;
  }
};

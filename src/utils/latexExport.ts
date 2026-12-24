import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";
import { SerializedMmlVisitor } from "mathjax-full/js/core/MmlTree/SerializedMmlVisitor.js";
import { STATE } from "mathjax-full/js/core/MathItem.js";
import type { CopyFormat, PngExportOptions } from "../types/math";

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

const texInput = new TeX({
  packages: AllPackages.filter((pkg) => pkg !== "bussproofs"),
});

const svgOutput = new SVG({
  fontCache: "none",
});

const mathDocument = mathjax.document("", {
  InputJax: texInput,
  OutputJax: svgOutput,
});

const mmlVisitor = new SerializedMmlVisitor();

/**
 * Clean MathLive-specific placeholder / helper macros into portable standard LaTeX
 * compatible with Notion (KaTeX), LibreOffice Math, and Microsoft 365 Word.
 */
export function normalizeLatexForExport(raw: string): string {
  return raw
    .replace(/\\placeholder\{\}/g, "\\square")
    .replace(/\\placeholder\[[^\]]*\]\{\}/g, "\\square")
    .replace(/\\exponentialE\b/g, "e")
    .replace(/\\imaginaryI\b/g, "i")
    .replace(/\\differentialD\b/g, "\\mathrm{d}")
    .replace(/\\doubleStruckCapital([A-Z])/g, "\\mathbb{$1}")
    .trim();
}

export function latexToMathML(rawLatex: string): string {
  const latex = normalizeLatexForExport(rawLatex);
  if (!latex) return "";
  try {
    const mmlNode = mathDocument.convert(latex, {
      display: true,
      end: STATE.CONVERT,
    });
    return mmlVisitor.visitTree(mmlNode);
  } catch {
    return `<math xmlns="http://www.w3.org/1998/Math/MathML"><mtext>${escapeXml(latex)}</mtext></math>`;
  }
}

export function formatForClipboard(rawLatex: string, format: CopyFormat): string {
  const latex = normalizeLatexForExport(rawLatex);
  if (!latex) return "";
  switch (format) {
    case "latex":
      return latex;
    case "inline":
      return `$${latex}$`;
    case "block":
      return `$$\n${latex}\n$$`;
    case "mathml":
      return latexToMathML(latex);
  }
}

/**
 * Converts a LaTeX string to a standalone, font-independent SVG string
 * where all glyphs are vector paths (works offline in Inkscape, Word, LibreOffice, browsers).
 */
export function latexToStandaloneSvg(
  rawLatex: string,
  options: { color?: string; paddingPx?: number; background?: "transparent" | "white" } = {}
): { svg: string; widthPx: number; heightPx: number } {
  const latex = normalizeLatexForExport(rawLatex);
  if (!latex) {
    throw new Error("Equation is empty");
  }

  const color = options.color ?? "#111827";
  const paddingPx = options.paddingPx ?? 12;
  const background = options.background ?? "transparent";

  const container = mathDocument.convert(latex, {
    display: true,
    em: 16,
    ex: 8,
    containerWidth: 1200,
  });

  const outerHtml = adaptor.innerHTML(container);
  const svgMatch = outerHtml.match(/<svg[\s\S]*<\/svg>/);
  if (!svgMatch) {
    throw new Error("Failed to render SVG from LaTeX");
  }

  let svgEl = svgMatch[0];

  // Extract width/height in ex units and convert to crisp px (1ex ≈ 8.5px at 16px base)
  const exToPx = 10;
  const widthMatch = svgEl.match(/\bwidth="([\d.]+)ex"/);
  const heightMatch = svgEl.match(/\bheight="([\d.]+)ex"/);
  const viewBoxMatch = svgEl.match(/\bviewBox="([^"]+)"/);

  const rawWidthPx = widthMatch ? Math.ceil(parseFloat(widthMatch[1]) * exToPx) : 240;
  const rawHeightPx = heightMatch ? Math.ceil(parseFloat(heightMatch[1]) * exToPx) : 64;
  const totalWidth = Math.max(24, rawWidthPx + paddingPx * 2);
  const totalHeight = Math.max(24, rawHeightPx + paddingPx * 2);

  // Extract inner content of MathJax's <svg>
  const innerContent = svgEl
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "")
    .replace(/currentColor/g, color);

  const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${rawWidthPx * 100} ${rawHeightPx * 100}`;
  const bgRect =
    background === "white"
      ? `<rect width="100%" height="100%" fill="#ffffff"/>`
      : "";

  const standaloneSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}">
  ${bgRect}
  <svg x="${paddingPx}" y="${paddingPx}" width="${rawWidthPx}" height="${rawHeightPx}" viewBox="${viewBox}" color="${color}">
    ${innerContent}
  </svg>
</svg>`;

  return {
    svg: standaloneSvg,
    widthPx: totalWidth,
    heightPx: totalHeight,
  };
}

/**
 * Renders the standalone vector SVG onto an offscreen HTML5 Canvas at high DPI
 * and returns a PNG Uint8Array + Blob.
 */
export async function latexToPngBytes(
  rawLatex: string,
  options: PngExportOptions
): Promise<{ bytes: Uint8Array; blob: Blob; width: number; height: number }> {
  const { svg, widthPx, heightPx } = latexToStandaloneSvg(rawLatex, {
    paddingPx: options.padding,
    background: options.background,
  });

  const scale = options.scale;
  const canvasWidth = Math.ceil(widthPx * scale);
  const canvasHeight = Math.ceil(heightPx * scale);

  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not rasterize SVG to PNG"));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable");
    }

    if (options.background === "white") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, widthPx, heightPx);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas PNG encoding failed"));
      }, "image/png");
    });

    const buffer = await pngBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      blob: pngBlob,
      width: canvasWidth,
      height: canvasHeight,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function buildMatrixLatex(
  kind: "matrix" | "vmatrix" | "bmatrix" | "pmatrix",
  rows: number,
  cols: number
): string {
  const rowStr = Array.from({ length: cols }, () => "#?").join(" & ");
  const body = Array.from({ length: rows }, () => rowStr).join(" \\\\ ");
  return `\\begin{${kind}} ${body} \\end{${kind}}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

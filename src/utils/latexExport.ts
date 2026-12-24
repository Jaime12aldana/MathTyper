import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";
import type { DelimiterStyle, ExportTarget, PngExportOptions } from "../types/math";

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

/**
 * Clean MathLive-specific placeholder / helper macros into portable standard LaTeX
 * compatible with Notion (KaTeX), Obsidian (MathJax), LibreOffice, and MS Word.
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

/**
 * Formats one or more equation lines according to the chosen target & delimiter style:
 * - Notion + inline:   $eq1$\n\n$eq2$       (blank line between formulas)
 * - Notion + block:    $$\neq1\n$$\n\n$$\neq2\n$$
 * - Obsidian + inline: $eq1$\n$eq2$         (no blank line between formulas)
 * - Obsidian + block:  $$\neq1\n$$\n$$\neq2\n$$
 * - LaTeX puro:        eq1\neq2             (no delimiters)
 */
export function formatLinesForClipboard(
  rawLines: string[],
  target: ExportTarget,
  delimiter: DelimiterStyle
): string {
  const cleaned = rawLines
    .map((line) => normalizeLatexForExport(line))
    .filter((line) => line.length > 0);

  if (cleaned.length === 0) return "";

  if (target === "pure-latex") {
    return cleaned.join("\n");
  }

  const separator = target === "notion" ? "\n\n" : "\n";

  if (delimiter === "inline") {
    return `${cleaned.map((line) => `$${line}$`).join(separator)}\n`;
  }

  return `${cleaned.map((line) => `$$\n${line}\n$$`).join(separator)}\n`;
}

/**
 * Parses raw or formatted multi-line text pasted into the LaTeX textarea
 * back into clean equation lines (handles Notion blank-line format, Obsidian
 * `$...$` lines, `$$...$$` blocks, and plain multi-line LaTeX).
 */
export function parseMultilineLatexInput(rawInput: string): string[] {
  const normalized = rawInput.replace(/\r\n?/g, "\n");
  if (normalized.trim() === "") return [""];

  // Handle multi-line $$ ... $$ blocks first
  const blockMatches = [...normalized.matchAll(/\$\$([\s\S]*?)\$\$/g)];
  if (blockMatches.length > 0 && normalized.replace(/\$\$[\s\S]*?\$\$/g, "").trim() === "") {
    return blockMatches.map((m) => m[1].trim());
  }

  const rawLines = normalized.split("\n");
  // Check if the user pasted $-wrapped lines (e.g. from Notion or Obsidian)
  const nonEmpty = rawLines.filter((l) => l.trim().length > 0);
  const allDollarWrapped =
    nonEmpty.length > 0 && nonEmpty.every((l) => /^\$[\s\S]+\$$/.test(l.trim()));

  if (allDollarWrapped) {
    return nonEmpty.map((l) => l.trim().replace(/^\$\s*/, "").replace(/\s*\$$/, ""));
  }

  return rawLines;
}

/**
 * Combines multiple equation lines into a single MathJax-renderable LaTeX expression
 * for standalone SVG / PNG export.
 */
export function combineLinesForRender(rawLines: string[]): string {
  const cleaned = rawLines
    .map((line) => normalizeLatexForExport(line))
    .filter((line) => line.length > 0);

  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];

  return `\\begin{array}{l}\n${cleaned.join(" \\\\[0.55em]\n")}\n\\end{array}`;
}

/**
 * Converts one or more LaTeX lines to a standalone, font-independent SVG string
 * where all glyphs are vector paths (works offline in Inkscape, Word, LibreOffice, browsers).
 */
export function latexToStandaloneSvg(
  rawLines: string | string[],
  options: { color?: string; paddingPx?: number; background?: "transparent" | "white" } = {}
): { svg: string; widthPx: number; heightPx: number } {
  const latex = Array.isArray(rawLines)
    ? combineLinesForRender(rawLines)
    : normalizeLatexForExport(rawLines);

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

  const svgEl = svgMatch[0];

  const exToPx = 10;
  const widthMatch = svgEl.match(/\bwidth="([\d.]+)ex"/);
  const heightMatch = svgEl.match(/\bheight="([\d.]+)ex"/);
  const viewBoxMatch = svgEl.match(/\bviewBox="([^"]+)"/);

  const rawWidthPx = widthMatch ? Math.ceil(parseFloat(widthMatch[1]) * exToPx) : 240;
  const rawHeightPx = heightMatch ? Math.ceil(parseFloat(heightMatch[1]) * exToPx) : 64;
  const totalWidth = Math.max(24, rawWidthPx + paddingPx * 2);
  const totalHeight = Math.max(24, rawHeightPx + paddingPx * 2);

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
  rawLines: string | string[],
  options: PngExportOptions
): Promise<{
  bytes: Uint8Array;
  rgba: Uint8Array;
  blob: Blob;
  width: number;
  height: number;
}> {
  const { svg, widthPx, heightPx } = latexToStandaloneSvg(rawLines, {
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

    const imageData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const rgba = new Uint8Array(
      imageData.data.buffer,
      imageData.data.byteOffset,
      imageData.data.byteLength
    ).slice();

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas PNG encoding failed"));
      }, "image/png");
    });

    const buffer = await pngBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      rgba,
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

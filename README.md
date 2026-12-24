# MathTyper

A lightweight, open-source WYSIWYG mathematical equation editor for **Arch Linux** (with **Windows 11** support planned from this same codebase), inspired by [MathType](https://www.wiris.com/en/mathtype/).

Built with **Tauri v2 (Rust)**, **React**, **TypeScript**, **MathLive**, and **MathJax** (100% offline).

## Features

- **MathType-style 9-Tab Ribbon**:
  1. **General**: Fractions, roots, scripts, fences, basic operators, relations, constants, undo/redo/clipboard, bold/italic/auto-italic, 5×5 + hex color picker, background highlight, regular text, font & size selectors.
  2. **Symbols**: Negation, operators, constants & primes, equality/inequality relations, set theory, logic, geometry, shapes, circled operators — all with expandable sub-palettes.
  3. **Arrows**: Standard & double arrows, ellipses, dashes, labeled extensible arrows (`\xrightarrow`, `\xleftarrow`), vector & overline accents.
  4. **Greek & Alphabets**: Full lowercase & uppercase Greek, Blackboard Bold (`\mathbb`), Fraktur (`\mathfrak`), Calligraphic (`\mathcal`), special mathematical letters, and quick chemical elements.
  5. **Matrices & Elementary**: Interactive **6×6 Matrix Grid Picker** (plus custom rows/columns up to 12×12) for plain, determinant, bracket, and parenthesis matrices; vectors; piecewise cases & aligned systems; stacked arithmetic & long division.
  6. **Scripts & Layout**: Display/inline/beveled fractions, radicals, sub/superscripts & prescripts, over/underscripts, over/underbraces, limit positioning, spacing.
  7. **Fences & Accents**: Auto-sizing fences, stretchy accents, top accents, enclosures (`\boxed`, circle), cancellations (`\cancel`, `\bcancel`, `\xcancel`).
  8. **Big Operators**: Summations, products, big unions/intersections, and limits positioning.
  9. **Calculus**: Definite/indefinite integrals, differentials & partial derivatives, limits, vector calculus (`\nabla`), multiple & contour integrals, trig/inverse-trig & log functions.
- **Instant Clipboard Export**:
  - **LaTeX** (clean standard LaTeX ready to paste into **Notion**, **LibreOffice Math**, or **Microsoft 365 Word**).
  - **Inline (`$...$`)** and **Block (`$$...$$`)** Markdown/LaTeX.
  - **MathML** for direct rich equation pasting into MS Word and LibreOffice.
- **Offline Vector & Raster Export**:
  - **Copy SVG** / **Export SVG** — 100% standalone path-based SVG (no external fonts required).
  - **Export PNG** — configurable `2x` / `3x` / `4x` DPI scaling with transparent or white background.
- **Bidirectional LaTeX Bar & Recent History**: Edit visually or type/paste LaTeX directly, and recall recent equations anytime.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + C` | Copy formula in the selected clipboard format (LaTeX / MathML) |
| `Ctrl + Shift + S` | Export standalone `.svg` |
| `Ctrl + Shift + P` | Export high-DPI `.png` |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Tab` / Arrow keys | Navigate between equation placeholders |

## Arch Linux Setup & Build

### Prerequisites

```bash
sudo pacman -S --needed webkit2gtk-4.1 gtk3 librsvg base-devel nodejs npm rust
```

### Run in Development Mode

```bash
git clone https://github.com/Jaime12aldana/MathTyper.git
cd MathTyper
npm install
npm run tauri dev
```

### Build Native Package

```bash
npm run tauri build
```

An Arch Linux `PKGBUILD` template is also included in [`packaging/arch/PKGBUILD`](packaging/arch/PKGBUILD).

## Roadmap

- [x] v0.1 — Core 9-tab MathType UI, MathLive WYSIWYG canvas, LaTeX/MathML clipboard copy, offline SVG & PNG export on Arch Linux.
- [ ] v0.2 — Custom user toolbar / favorite snippets, dark mode toggle, keyboard shortcut cheat sheet, and image-to-clipboard (copy PNG directly).
- [ ] v0.3 — **Windows 11** native installer (`.msi` / `.exe`) via Tauri v2 WebView2 and automated GitHub Releases for both Arch Linux & Windows 11.

## License

MIT License — see [LICENSE](LICENSE) for details.

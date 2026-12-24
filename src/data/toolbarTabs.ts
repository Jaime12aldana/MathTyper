import type { ToolbarTab } from "../types/math";

const ins = (id: string, label: string, latex: string, title?: string, extra?: { wide?: boolean }) => ({
  id,
  label,
  title: title ?? `${label} (${latex})`,
  action: { type: "insert" as const, latex },
  ...extra,
});

export const MATHTYPE_COLORS: string[] = [
  "#ff0000", "#ff00ff", "#0000ff", "#00ffff", "#00ff00",
  "#ffff00", "#800000", "#d4a017", "#8b5a2b", "#800080",
  "#000080", "#008080", "#008000", "#808000", "#000000",
  "#222222", "#3c3c3c", "#595959", "#777777", "#969696",
  "#b4b4b4", "#c8c8c8", "#dcdcdc", "#efefef", "#ffffff",
];

export const TOOLBAR_TABS: ToolbarTab[] = [
  // =========================================================================
  // TAB 1: GENERAL
  // =========================================================================
  {
    id: "general",
    title: "General",
    iconText: "√□ □/□",
    groups: [
      {
        id: "gen-frac-roots",
        label: "Fractions & Roots",
        rows: 2,
        items: [
          ins("gen-frac", "□/□", "\\frac{#@}{#?}", "Fraction"),
          ins("gen-sqrt", "√□", "\\sqrt{#@}", "Square root"),
          ins("gen-bevel-frac", "□⁄□", "{#@}/{#?}", "Beveled fraction"),
          ins("gen-nthroot", "ⁿ√□", "\\sqrt[#?]{#@}", "Nth root"),
        ],
      },
      {
        id: "gen-scripts",
        label: "Scripts",
        rows: 2,
        items: [
          ins("gen-sup", "□ⁿ", "{#@}^{#?}", "Superscript"),
          ins("gen-sub", "□ₙ", "{#@}_{#?}", "Subscript"),
        ],
      },
      {
        id: "gen-fences",
        label: "Fences",
        rows: 2,
        items: [
          ins("gen-paren", "(□)", "\\left(#@\\right)", "Parentheses"),
          ins("gen-brack", "[□]", "\\left[#@\\right]", "Square brackets"),
          ins("gen-abs", "|□|", "\\left|#@\\right|", "Absolute value"),
          ins("gen-brace", "{□}", "\\left\\{#@\\right\\}", "Curly braces"),
        ],
      },
      {
        id: "gen-ops",
        label: "Basic Operators",
        rows: 3,
        items: [
          ins("gen-plus", "+", "+", "Plus"),
          ins("gen-slash", "/", "/", "Slash"),
          ins("gen-times", "×", "\\times", "Multiply"),
          ins("gen-pm", "±", "\\pm", "Plus-minus"),
          ins("gen-minus", "−", "-", "Minus"),
          ins("gen-div", "÷", "\\div", "Division"),
        ],
      },
      {
        id: "gen-rel",
        label: "Relations & Sets",
        rows: 3,
        items: [
          ins("gen-ge", "≥", "\\ge", "Greater than or equal"),
          ins("gen-le", "≤", "\\le", "Less than or equal"),
          ins("gen-in", "∈", "\\in", "Element of"),
          ins("gen-subset", "⊂", "\\subset", "Subset"),
          ins("gen-cup", "∪", "\\cup", "Union"),
          ins("gen-cap", "∩", "\\cap", "Intersection"),
        ],
      },
      {
        id: "gen-const",
        label: "Constants",
        rows: 3,
        items: [
          ins("gen-empty", "∅", "\\emptyset", "Empty set"),
          ins("gen-inf", "∞", "\\infty", "Infinity"),
          ins("gen-pi", "π", "\\pi", "Pi"),
        ],
      },
      {
        id: "gen-edit",
        label: "Edit",
        rows: 3,
        items: [
          { id: "cmd-copy", label: "⧉", title: "Copy selection", action: { type: "command", command: "copy" } },
          { id: "cmd-undo", label: "↶", title: "Undo (Ctrl+Z)", action: { type: "command", command: "undo" } },
          { id: "cmd-cut", label: "✂", title: "Cut selection", action: { type: "command", command: "cut" } },
          { id: "cmd-redo", label: "↷", title: "Redo (Ctrl+Y)", action: { type: "command", command: "redo" } },
          { id: "cmd-paste", label: "📋", title: "Paste", action: { type: "command", command: "paste" } },
          { id: "cmd-clear", label: "⌫", title: "Clear equation", action: { type: "command", command: "clear" } },
        ],
      },
      {
        id: "gen-format",
        label: "Format",
        rows: 3,
        items: [
          { id: "fmt-bold", label: "B", title: "Bold (\\mathbf)", action: { type: "command", command: "bold" } },
          { id: "fmt-color", label: "A", title: "Text Color", action: { type: "colorPicker" } },
          { id: "fmt-italic", label: "1b", title: "Italic (\\mathit)", action: { type: "command", command: "italic" } },
          { id: "fmt-bg", label: "Ω", title: "Highlight Background", action: { type: "bgColorPicker" } },
          { id: "fmt-auto", label: "1b*", title: "Auto-italic", action: { type: "command", command: "toggleAutoItalic" } },
          { id: "fmt-text", label: "T", title: "Regular Text (\\text)", action: { type: "command", command: "textMode" } },
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 2: SYMBOLS
  // =========================================================================
  {
    id: "symbols",
    title: "Symbols",
    iconText: "∈ ∞",
    groups: [
      {
        id: "sym-not",
        label: "Negate",
        rows: 2,
        items: [ins("sym-not-op", "̸□", "\\not{#@}", "Negate symbol (\\not)")],
      },
      {
        id: "sym-ops",
        label: "Operators",
        rows: 3,
        items: [
          ins("sym-plus", "+", "+"),
          ins("sym-times", "×", "\\times"),
          ins("sym-cdot", "·", "\\cdot"),
          ins("sym-minus", "−", "-"),
          ins("sym-div", "÷", "\\div"),
          ins("sym-slash", "/", "/"),
          ins("sym-pm", "±", "\\pm"),
          ins("sym-ast", "*", "*"),
          ins("sym-circ", "∘", "\\circ"),
        ],
        dropdownCols: 1,
        dropdown: [
          ins("sym-backslash", "\\", "\\backslash", "Backslash"),
          ins("sym-setminus", "∖", "\\setminus", "Set minus"),
          ins("sym-mp", "∓", "\\mp", "Minus-plus"),
        ],
      },
      {
        id: "sym-const",
        label: "Constants & Primes",
        rows: 3,
        items: [
          ins("sym-pi", "π", "\\pi"),
          ins("sym-partial", "∂", "\\partial"),
          ins("sym-deg", "°", "^\\circ", "Degree"),
          ins("sym-inf", "∞", "\\infty"),
          ins("sym-Delta", "Δ", "\\Delta"),
          ins("sym-prime", "′", "'", "Prime"),
          ins("sym-empty", "∅", "\\emptyset"),
          ins("sym-nabla", "∇", "\\nabla"),
          ins("sym-dprime", "″", "''", "Double prime"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-tprime", "‴", "'''", "Triple prime"),
          ins("sym-hbar", "ℏ", "\\hbar", "Reduced Planck constant"),
          ins("sym-ell", "ℓ", "\\ell", "Script l"),
          ins("sym-wp", "℘", "\\wp", "Weierstrass p"),
        ],
      },
      {
        id: "sym-eq",
        label: "Equality",
        rows: 3,
        items: [
          ins("sym-equal", "=", "="),
          ins("sym-equiv", "≡", "\\equiv"),
          ins("sym-sim", "~", "\\sim"),
          ins("sym-approx", "≈", "\\approx"),
          ins("sym-simeq", "≃", "\\simeq"),
          ins("sym-cong", "≅", "\\cong"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-neq", "≠", "\\neq", "Not equal"),
          ins("sym-napprox", "≉", "\\not\\approx", "Not approximately equal"),
          ins("sym-nequiv", "≢", "\\not\\equiv", "Not equivalent"),
          ins("sym-nsim", "≁", "\\nsim", "Not similar"),
        ],
      },
      {
        id: "sym-ineq",
        label: "Inequalities",
        rows: 3,
        items: [
          ins("sym-gt", ">", ">"),
          ins("sym-lt", "<", "<"),
          ins("sym-ge", "≥", "\\ge"),
          ins("sym-le", "≤", "\\le"),
          ins("sym-geqs", "⩾", "\\geqslant"),
          ins("sym-leqs", "⩽", "\\leqslant"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-gg", "≫", "\\gg", "Much greater than"),
          ins("sym-ll", "≪", "\\ll", "Much less than"),
          ins("sym-ngtr", "≯", "\\ngtr", "Not greater than"),
          ins("sym-nless", "≮", "\\nless", "Not less than"),
          ins("sym-ngeq", "≱", "\\ngeq", "Not greater or equal"),
          ins("sym-nleq", "≰", "\\nleq", "Not less or equal"),
          ins("sym-propto", "∝", "\\propto", "Proportional to"),
        ],
      },
      {
        id: "sym-sets",
        label: "Sets",
        rows: 3,
        items: [
          ins("sym-in", "∈", "\\in"),
          ins("sym-ni", "∋", "\\ni"),
          ins("sym-cup", "∪", "\\cup"),
          ins("sym-cap", "∩", "\\cap"),
          ins("sym-sub", "⊂", "\\subset"),
          ins("sym-sup", "⊃", "\\supset"),
        ],
        dropdownCols: 4,
        dropdown: [
          ins("sym-notin", "∉", "\\notin", "Not an element of"),
          ins("sym-notni", "∌", "\\not\\ni", "Does not contain"),
          ins("sym-sube", "⊆", "\\subseteq", "Subset or equal"),
          ins("sym-supe", "⊇", "\\supseteq", "Superset or equal"),
          ins("sym-sqsub", "⊏", "\\sqsubset", "Square subset"),
          ins("sym-sqsup", "⊐", "\\sqsupset", "Square superset"),
          ins("sym-sqsube", "⊑", "\\sqsubseteq", "Square subset or equal"),
          ins("sym-sqsupe", "⊒", "\\sqsupseteq", "Square superset or equal"),
          ins("sym-sqcap", "⊓", "\\sqcap", "Square cap"),
          ins("sym-sqcup", "⊔", "\\sqcup", "Square cup"),
        ],
      },
      {
        id: "sym-logic",
        label: "Logic",
        rows: 3,
        items: [
          ins("sym-land", "∧", "\\land"),
          ins("sym-lor", "∨", "\\lor"),
          ins("sym-neg", "¬", "\\neg"),
          ins("sym-forall", "∀", "\\forall"),
          ins("sym-exists", "∃", "\\exists"),
          ins("sym-nexists", "∄", "\\nexists"),
        ],
        dropdownCols: 1,
        dropdown: [
          ins("sym-therefore", "∴", "\\therefore", "Therefore"),
          ins("sym-because", "∵", "\\because", "Because"),
          ins("sym-top", "⊤", "\\top", "Tautology / Top"),
          ins("sym-bot", "⊥", "\\bot", "Contradiction / Bottom"),
          ins("sym-vdash", "⊢", "\\vdash", "Proves"),
          ins("sym-models", "⊨", "\\models", "Models"),
        ],
      },
      {
        id: "sym-geom",
        label: "Geometry",
        rows: 3,
        items: [
          ins("sym-angle", "∠", "\\angle"),
          ins("sym-parallel", "∥", "\\parallel"),
          ins("sym-perp", "⊥", "\\perp"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-nparallel", "∦", "\\nparallel", "Not parallel"),
          ins("sym-lozenge", "◊", "\\lozenge", "Lozenge"),
          ins("sym-mangle", "∡", "\\measuredangle", "Measured angle"),
          ins("sym-sangle", "∢", "\\sphericalangle", "Spherical angle"),
        ],
      },
      {
        id: "sym-shapes",
        label: "Shapes",
        rows: 3,
        items: [
          ins("sym-square", "□", "\\square"),
          ins("sym-tri", "△", "\\triangle"),
          ins("sym-circle", "○", "\\bigcirc"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-diamond", "◇", "\\diamond"),
          ins("sym-star", "★", "\\star"),
        ],
      },
      {
        id: "sym-circled",
        label: "Circled Operators",
        rows: 3,
        items: [
          ins("sym-oplus", "⊕", "\\oplus"),
          ins("sym-otimes", "⊗", "\\otimes"),
          ins("sym-odot", "⊙", "\\odot"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sym-ominus", "⊖", "\\ominus", "Circled minus"),
          ins("sym-bullet", "•", "\\bullet", "Bullet"),
          ins("sym-circledast", "⊛", "\\circledast", "Circled asterisk"),
          ins("sym-oslash", "⊘", "\\oslash", "Circled slash"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 3: ARROWS
  // =========================================================================
  {
    id: "arrows",
    title: "Arrows",
    iconText: "→ ⋱",
    groups: [
      {
        id: "arr-basic",
        label: "Arrows",
        rows: 3,
        items: [
          ins("arr-l", "←", "\\leftarrow"),
          ins("arr-r", "→", "\\rightarrow"),
          ins("arr-lr", "↔", "\\leftrightarrow"),
          ins("arr-L", "⇐", "\\Leftarrow"),
          ins("arr-R", "⇒", "\\Rightarrow"),
          ins("arr-LR", "⇔", "\\Leftrightarrow"),
          ins("arr-mapsfrom", "↤", "\\mapsfrom"),
          ins("arr-mapsto", "↦", "\\mapsto"),
        ],
        dropdownCols: 3,
        dropdown: [
          ins("arr-u", "↑", "\\uparrow"),
          ins("arr-d", "↓", "\\downarrow"),
          ins("arr-ud", "↕", "\\updownarrow"),
          ins("arr-U", "⇑", "\\Uparrow"),
          ins("arr-D", "⇓", "\\Downarrow"),
          ins("arr-UD", "⇕", "\\Updownarrow"),
          ins("arr-ne", "↗", "\\nearrow"),
          ins("arr-se", "↘", "\\searrow"),
          ins("arr-sw", "↙", "\\swarrow"),
          ins("arr-nw", "↖", "\\nwarrow"),
          ins("arr-rlh", "⇌", "\\rightleftharpoons"),
          ins("arr-hookr", "↪", "\\hookrightarrow"),
        ],
      },
      {
        id: "arr-dots",
        label: "Ellipses",
        rows: 3,
        items: [
          ins("arr-vdots", "⋮", "\\vdots"),
          ins("arr-iddots", "⋰", "\\iddots"),
          ins("arr-ldots", "…", "\\ldots"),
          ins("arr-ddots", "⋱", "\\ddots"),
          ins("arr-cdots", "⋯", "\\cdots"),
        ],
      },
      {
        id: "arr-dashes",
        label: "Dashes",
        rows: 3,
        items: [
          ins("arr-hyphen", "-", "-"),
          ins("arr-endash", "–", "\\text{–}", "En dash"),
          ins("arr-emdash", "—", "\\text{—}", "Em dash"),
        ],
      },
      {
        id: "arr-ext",
        label: "Labeled Arrows",
        rows: 2,
        items: [
          ins("arr-xr-up", "→̂", "\\xrightarrow{#?}", "Right arrow with superscript"),
          ins("arr-xr-dn", "→̬", "\\xrightarrow[#?]{}", "Right arrow with subscript"),
          ins("arr-xr-both", "→̬̂", "\\xrightarrow[#?]{#?}", "Right arrow with above & below"),
          ins("arr-xl-up", "←̂", "\\xleftarrow{#?}", "Left arrow with superscript"),
          ins("arr-xl-dn", "←̬", "\\xleftarrow[#?]{}", "Left arrow with subscript"),
          ins("arr-xl-both", "←̬̂", "\\xleftarrow[#?]{#?}", "Left arrow with above & below"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("arr-xR-up", "⇒̂", "\\xRightarrow{#?}", "Double right arrow with superscript"),
          ins("arr-xL-up", "⇐̂", "\\xLeftarrow{#?}", "Double left arrow with superscript"),
          ins("arr-xlr-up", "↔̂", "\\xleftrightarrow{#?}", "Left-right arrow with superscript"),
          ins("arr-xLR-up", "⇔̂", "\\xLeftrightarrow{#?}", "Double left-right arrow with superscript"),
        ],
      },
      {
        id: "arr-over",
        label: "Vector Accents",
        rows: 2,
        items: [
          ins("arr-overr", "□⃗", "\\overrightarrow{#@}", "Over right arrow"),
          ins("arr-overlr", "□⃡", "\\overleftrightarrow{#@}", "Over left-right arrow"),
          ins("arr-vec", "v⃗", "\\vec{#@}", "Vector accent"),
          ins("arr-overl", "□̄", "\\overline{#@}", "Overline"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 4: GREEK & ALPHABETS
  // =========================================================================
  {
    id: "greek",
    title: "Greek & Alphabets",
    iconText: "α Ω",
    groups: [
      {
        id: "grk-lower",
        label: "Greek Letters",
        rows: 3,
        items: [
          ins("g-alpha", "α", "\\alpha"),
          ins("g-beta", "β", "\\beta"),
          ins("g-gamma", "γ", "\\gamma"),
          ins("g-delta", "δ", "\\delta"),
          ins("g-eps", "ε", "\\varepsilon"),
          ins("g-zeta", "ζ", "\\zeta"),
          ins("g-eta", "η", "\\eta"),
          ins("g-theta", "θ", "\\theta"),
          ins("g-vtheta", "ϑ", "\\vartheta"),
          ins("g-iota", "ι", "\\iota"),
          ins("g-kappa", "κ", "\\kappa"),
          ins("g-lambda", "λ", "\\lambda"),
          ins("g-mu", "μ", "\\mu"),
          ins("g-nu", "ν", "\\nu"),
          ins("g-xi", "ξ", "\\xi"),
          ins("g-o", "ο", "o"),
          ins("g-pi", "π", "\\pi"),
          ins("g-vpi", "ϖ", "\\varpi"),
          ins("g-rho", "ρ", "\\rho"),
          ins("g-vsigma", "ς", "\\varsigma"),
          ins("g-sigma", "σ", "\\sigma"),
          ins("g-tau", "τ", "\\tau"),
          ins("g-ups", "υ", "\\upsilon"),
          ins("g-vphi", "φ", "\\varphi"),
          ins("g-phi", "ϕ", "\\phi"),
          ins("g-chi", "χ", "\\chi"),
          ins("g-psi", "ψ", "\\psi"),
          ins("g-omega", "ω", "\\omega"),
        ],
        dropdownCols: 4,
        dropdown: [
          ins("G-Gamma", "Γ", "\\Gamma"),
          ins("G-Delta", "Δ", "\\Delta"),
          ins("G-Theta", "Θ", "\\Theta"),
          ins("G-Lambda", "Λ", "\\Lambda"),
          ins("G-Xi", "Ξ", "\\Xi"),
          ins("G-Pi", "Π", "\\Pi"),
          ins("G-Sigma", "Σ", "\\Sigma"),
          ins("G-Upsilon", "Υ", "\\Upsilon"),
          ins("G-Phi", "Φ", "\\Phi"),
          ins("G-Psi", "Ψ", "\\Psi"),
          ins("G-Omega", "Ω", "\\Omega"),
          ins("g-eps2", "ϵ", "\\epsilon"),
        ],
      },
      {
        id: "grk-bb",
        label: "Blackboard Bold",
        rows: 3,
        items: [
          ins("bb-N", "ℕ", "\\mathbb{N}"),
          ins("bb-Z", "ℤ", "\\mathbb{Z}"),
          ins("bb-Q", "ℚ", "\\mathbb{Q}"),
          ins("bb-C", "ℂ", "\\mathbb{C}"),
          ins("bb-R", "ℝ", "\\mathbb{R}"),
          ins("bb-P", "ℙ", "\\mathbb{P}"),
        ],
        dropdownCols: 5,
        dropdown: ["A", "B", "D", "E", "F", "G", "H", "I", "K", "L", "M", "O", "S", "T", "U"].map((ch) =>
          ins(`bb-${ch}`, ch, `\\mathbb{${ch}}`, `Blackboard ${ch}`)
        ),
      },
      {
        id: "grk-frak",
        label: "Fraktur",
        rows: 3,
        items: [
          ins("fk-A", "𝔄", "\\mathfrak{A}"),
          ins("fk-B", "𝔅", "\\mathfrak{B}"),
          ins("fk-C", "ℭ", "\\mathfrak{C}"),
        ],
        dropdownCols: 4,
        dropdown: ["D", "F", "G", "H", "L", "M", "P", "R", "S", "X", "g", "p"].map((ch) =>
          ins(`fk-${ch}`, ch, `\\mathfrak{${ch}}`, `Fraktur ${ch}`)
        ),
      },
      {
        id: "grk-cal",
        label: "Calligraphic",
        rows: 3,
        items: [
          ins("cal-A", "𝒜", "\\mathcal{A}"),
          ins("cal-B", "ℬ", "\\mathcal{B}"),
          ins("cal-C", "𝒞", "\\mathcal{C}"),
        ],
        dropdownCols: 4,
        dropdown: ["D", "E", "F", "G", "H", "L", "M", "N", "O", "P", "R", "S"].map((ch) =>
          ins(`cal-${ch}`, ch, `\\mathcal{${ch}}`, `Calligraphic ${ch}`)
        ),
      },
      {
        id: "grk-spec",
        label: "Special",
        rows: 3,
        items: [
          ins("sp-Im", "ℑ", "\\Im"),
          ins("sp-Re", "ℜ", "\\Re"),
          ins("sp-ell", "ℓ", "\\ell"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("sp-aleph", "ℵ", "\\aleph"),
          ins("sp-hbar", "ℏ", "\\hbar"),
          ins("sp-wp", "℘", "\\wp"),
          ins("sp-mho", "℧", "\\mho"),
        ],
      },
      {
        id: "grk-chem",
        label: "Elements",
        rows: 3,
        items: [
          ins("el-H", "H", "\\mathrm{H}", "Hydrogen"),
          ins("el-C", "C", "\\mathrm{C}", "Carbon"),
          ins("el-N", "N", "\\mathrm{N}", "Nitrogen"),
          ins("el-O", "O", "\\mathrm{O}", "Oxygen"),
          ins("el-F", "F", "\\mathrm{F}", "Fluorine"),
          ins("el-S", "S", "\\mathrm{S}", "Sulfur"),
        ],
        dropdownCols: 3,
        dropdown: ["Na", "Cl", "K", "Ca", "Fe", "Cu", "Mg", "P", "Ag"].map((el) =>
          ins(`el-${el}`, el, `\\mathrm{${el}}`, el)
        ),
      },
    ],
  },

  // =========================================================================
  // TAB 5: MATRICES & ELEMENTARY
  // =========================================================================
  {
    id: "matrices",
    title: "Matrices & Elementary",
    iconText: "[□□]{□",
    groups: [
      {
        id: "mat-grid",
        label: "Matrices",
        rows: 2,
        items: [
          {
            id: "mat-plain",
            label: "⋮⋮⋮",
            title: "Plain Matrix (choose rows × cols)",
            action: { type: "matrixPicker", matrixKind: "matrix" },
          },
          {
            id: "mat-det",
            label: "|□□|",
            title: "Determinant Matrix (choose rows × cols)",
            action: { type: "matrixPicker", matrixKind: "vmatrix" },
          },
          {
            id: "mat-brack",
            label: "[□□]",
            title: "Square Bracket Matrix (choose rows × cols)",
            action: { type: "matrixPicker", matrixKind: "bmatrix" },
          },
          {
            id: "mat-paren",
            label: "(□□)",
            title: "Parenthesis Matrix (choose rows × cols)",
            action: { type: "matrixPicker", matrixKind: "pmatrix" },
          },
        ],
      },
      {
        id: "mat-vectors",
        label: "Vectors",
        rows: 2,
        items: [
          ins("vec-col3", "⋮", "\\begin{matrix} #? \\\\ #? \\\\ #? \\end{matrix}", "3×1 column"),
          ins("vec-bcol2", "[⋮]", "\\begin{bmatrix} #? \\\\ #? \\end{bmatrix}", "2×1 bracket column"),
          ins("vec-pcol2", "(⋮)", "\\begin{pmatrix} #? \\\\ #? \\end{pmatrix}", "2×1 paren column"),
          ins("vec-row3", "□□□", "\\begin{matrix} #? & #? & #? \\end{matrix}", "1×3 row"),
          ins("vec-brow2", "[□□]", "\\begin{bmatrix} #? & #? \\end{bmatrix}", "1×2 bracket row"),
          ins("vec-prow2", "(□□)", "\\begin{pmatrix} #? & #? \\end{pmatrix}", "1×2 paren row"),
        ],
      },
      {
        id: "mat-cases",
        label: "Cases & Systems",
        rows: 2,
        items: [
          ins("case-left", "{⋮", "\\begin{cases} #? \\\\ #? \\end{cases}", "Left brace cases"),
          ins("case-2x2", "{□□", "\\begin{cases} #? & #? \\\\ #? & #? \\end{cases}", "Piecewise 2×2"),
          ins("case-right", "⋮}", "\\left.\\begin{aligned} #? \\\\ #? \\end{aligned}\\right\\}", "Right brace"),
          ins("case-align", "□=□", "\\begin{aligned} #? &= #? \\\\ #? &= #? \\end{aligned}", "Aligned equations"),
        ],
      },
      {
        id: "mat-dots",
        label: "Matrix Dots",
        rows: 2,
        items: [
          ins("md-v", "⋮", "\\vdots"),
          ins("md-id", "⋰", "\\iddots"),
          ins("md-c", "⋯", "\\cdots"),
          ins("md-d", "⋱", "\\ddots"),
        ],
      },
      {
        id: "mat-elem",
        label: "Elementary Arithmetic",
        rows: 2,
        items: [
          ins("el-add", "+□", "\\begin{array}{r} #? \\\\ + #? \\\\ \\hline #? \\end{array}", "Stacked addition"),
          ins("el-ldiv", "□)□", "#? \\overline{\\left)#?\\right.}", "Long division"),
        ],
        dropdownCols: 3,
        dropdown: [
          ins("el-stack", "□/□", "\\begin{array}{r} #? \\\\ \\hline #? \\end{array}", "Stacked expression"),
          ins("el-sub", "−□", "\\begin{array}{r} #? \\\\ - #? \\\\ \\hline #? \\end{array}", "Stacked subtraction"),
          ins("el-mul", "×□", "\\begin{array}{r} #? \\\\ \\times #? \\\\ \\hline #? \\end{array}", "Stacked multiplication"),
          ins("el-ediv1", "□|□", "\\begin{array}{r|l} #? & #? \\\\ \\cline{2-2} #? & #? \\end{array}", "European division"),
          ins("el-ediv2", "□⌊□", "\\begin{array}{r|l} #? & #? \\\\ \\hline #? & #? \\end{array}", "Division table"),
          ins("el-ldiv2", "□)□", "\\begin{array}{r} #? \\\\ #? \\overline{\\left)#?\\right.} \\end{array}", "Long division with quotient"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 6: SCRIPTS & LAYOUT
  // =========================================================================
  {
    id: "scripts",
    title: "Scripts & Layout",
    iconText: "□ⁿ □ₙ",
    groups: [
      {
        id: "scr-frac",
        label: "Fractions",
        rows: 2,
        items: [
          ins("scr-dfrac", "□/□", "\\dfrac{#@}{#?}", "Display fraction"),
          ins("scr-tfrac", "▫/▫", "\\tfrac{#@}{#?}", "Small text fraction"),
          ins("scr-bfrac", "□⁄□", "{#@}/{#?}", "Beveled fraction"),
          ins("scr-sfrac", "▫⁄▫", "^{#@}/_{#?}", "Small beveled fraction"),
        ],
      },
      {
        id: "scr-rad",
        label: "Radicals",
        rows: 2,
        items: [
          ins("scr-sqrt", "√□", "\\sqrt{#@}", "Square root"),
          ins("scr-nth", "ⁿ√□", "\\sqrt[#?]{#@}", "Nth root"),
        ],
      },
      {
        id: "scr-pos",
        label: "Sub & Superscripts",
        rows: 2,
        items: [
          ins("scr-sup", "□ⁿ", "{#@}^{#?}", "Superscript"),
          ins("scr-subsup", "□ₙⁿ", "{#@}_{#?}^{#?}", "Subscript & superscript"),
          ins("scr-sub", "□ₙ", "{#@}_{#?}", "Subscript"),
          ins("scr-presup", "ⁿ□", "{}^{#?}#@", "Presuperscript"),
          ins("scr-presubsup", "ₙⁿ□", "{}_{#?}^{#?}#@", "Pre sub & superscript"),
          ins("scr-presub", "ₙ□", "{}_{#?}#@", "Presubscript"),
        ],
      },
      {
        id: "scr-over",
        label: "Overscript & Underscript",
        rows: 2,
        items: [
          ins("scr-overset", "□̂", "\\overset{#?}{#@}", "Overscript"),
          ins("scr-underset", "□̬", "\\underset{#?}{#@}", "Underscript"),
          ins("scr-both", "□̬̂", "\\underset{#?}{\\overset{#?}{#@}}", "Overscript & underscript"),
        ],
      },
      {
        id: "scr-brace",
        label: "Over & Underbraces",
        rows: 2,
        items: [
          ins("scr-obrace", "⏞", "\\overbrace{#@}^{#?}", "Overbrace"),
          ins("scr-ubrace", "⏟", "\\underbrace{#@}_{#?}", "Underbrace"),
        ],
      },
      {
        id: "scr-limits",
        label: "Limits Position",
        rows: 2,
        items: [
          ins("scr-lim-ab", "□̬̂", "\\mathop{#@}\\limits_{#?}^{#?}", "Above and below limits"),
          ins("scr-lim-side", "□ₙⁿ", "\\mathop{#@}\\nolimits_{#?}^{#?}", "Side limits"),
          ins("scr-lim-b", "□̬", "\\mathop{#@}\\limits_{#?}", "Below limit"),
          ins("scr-lim-sb", "□ₙ", "\\mathop{#@}\\nolimits_{#?}", "Side lower limit"),
        ],
      },
      {
        id: "scr-space",
        label: "Spaces",
        rows: 2,
        items: [
          ins("scr-quad", "□ □", "\\quad", "Quad space (\\quad)"),
          ins("scr-med", "□□", "\\;", "Medium space (\\;)"),
          ins("scr-thin", "▫", "\\,", "Thin space (\\,)"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 7: FENCES & ACCENTS
  // =========================================================================
  {
    id: "decorations",
    title: "Fences & Accents",
    iconText: "(□) □̂",
    groups: [
      {
        id: "dec-fences",
        label: "Fences",
        rows: 2,
        items: [
          ins("dec-paren", "(□)", "\\left(#@\\right)", "Parentheses"),
          ins("dec-abs", "|□|", "\\left|#@\\right|", "Absolute value"),
          ins("dec-angle", "⟨□⟩", "\\left\\langle#@\\right\\rangle", "Angle brackets"),
          ins("dec-brack", "[□]", "\\left[#@\\right]", "Square brackets"),
          ins("dec-norm", "‖□‖", "\\left\\|#@\\right\\|", "Norm"),
          ins("dec-brace", "{□}", "\\left\\{#@\\right\\}", "Curly braces"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("dec-floor", "⌊□⌋", "\\left\\lfloor#@\\right\\rfloor", "Floor"),
          ins("dec-ceil", "⌈□⌉", "\\left\\lceil#@\\right\\rceil", "Ceiling"),
          ins("dec-open-l", "(□]", "\\left(#@\\right]", "Half-open left"),
          ins("dec-open-r", "[□)", "\\left[#@\\right)", "Half-open right"),
        ],
      },
      {
        id: "dec-stretch",
        label: "Stretchy Accents",
        rows: 2,
        items: [
          ins("dec-what", "□̂", "\\widehat{#@}", "Wide hat"),
          ins("dec-wtilde", "□̃", "\\widetilde{#@}", "Wide tilde"),
          ins("dec-ubar", "□̱", "\\underline{#@}", "Underline"),
          ins("dec-ubrace", "□⏟", "\\underbrace{#@}", "Underbrace"),
        ],
      },
      {
        id: "dec-accents",
        label: "Top Accents",
        rows: 3,
        items: [
          ins("dec-overr", "□⃗", "\\overrightarrow{#@}", "Over right arrow"),
          ins("dec-vec", "v⃗", "\\vec{#@}", "Vector"),
          ins("dec-overlr", "□⃡", "\\overleftrightarrow{#@}", "Over left-right arrow"),
          ins("dec-bar", "□̄", "\\bar{#@}", "Bar"),
          ins("dec-hat", "□̂", "\\hat{#@}", "Hat"),
          ins("dec-tilde", "□̃", "\\tilde{#@}", "Tilde"),
          ins("dec-ddot", "□̈", "\\ddot{#@}", "Double dot"),
          ins("dec-dot", "□̇", "\\dot{#@}", "Single dot"),
        ],
      },
      {
        id: "dec-enclose",
        label: "Enclosures",
        rows: 2,
        items: [
          ins("dec-oline", "‾□", "\\overline{#@}", "Overline"),
          ins("dec-lbar", "|□", "\\left|#@\\right.", "Left bar"),
          ins("dec-box", "⊡", "\\boxed{#@}", "Boxed"),
          ins("dec-uline", "_□", "\\underline{#@}", "Underline"),
          ins("dec-rbar", "□|", "\\left.#@\\right|", "Right bar"),
          ins("dec-circ", "◯", "\\enclose{circle}{#@}", "Circle enclosure"),
        ],
        dropdownCols: 2,
        dropdown: [
          ins("dec-rbox", "▢", "\\enclose{roundedbox}{#@}", "Rounded box"),
          ins("dec-tb", "═", "\\overline{\\underline{#@}}", "Top & bottom bar"),
        ],
      },
      {
        id: "dec-cancel",
        label: "Cancellations",
        rows: 2,
        items: [
          ins("dec-cancel", "⁄□", "\\cancel{#@}", "Cancel (up-right)"),
          ins("dec-sout", "─□", "\\sout{#@}", "Horizontal strike"),
          ins("dec-bcancel", "∖□", "\\bcancel{#@}", "Back-cancel"),
          ins("dec-xcancel", "✕□", "\\xcancel{#@}", "Cross-cancel"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 8: BIG OPERATORS
  // =========================================================================
  {
    id: "bigops",
    title: "Big Operators",
    iconText: "Σ ⋃",
    groups: [
      {
        id: "big-sum",
        label: "Summation",
        rows: 2,
        items: [
          ins("big-sum-ab", "∑̬̂", "\\sum_{#?}^{#?}", "Sum with upper & lower limits"),
          ins("big-sum-side", "∑ₙⁿ", "\\sum\\nolimits_{#?}^{#?}", "Sum with side limits"),
          ins("big-sum-b", "∑̬", "\\sum_{#?}", "Sum with lower limit"),
          ins("big-sum-sb", "∑ₙ", "\\sum\\nolimits_{#?}", "Sum with side lower limit"),
        ],
      },
      {
        id: "big-prod",
        label: "Product",
        rows: 2,
        items: [
          ins("big-prod-ab", "∏̬̂", "\\prod_{#?}^{#?}", "Product with upper & lower limits"),
          ins("big-prod-side", "∏ₙⁿ", "\\prod\\nolimits_{#?}^{#?}", "Product with side limits"),
          ins("big-prod-b", "∏̬", "\\prod_{#?}", "Product with lower limit"),
          ins("big-prod-sb", "∏ₙ", "\\prod\\nolimits_{#?}", "Product with side lower limit"),
        ],
      },
      {
        id: "big-gen",
        label: "Big Union & Intersection",
        rows: 2,
        items: [
          ins("big-cup-ab", "⋃̬̂", "\\bigcup_{#?}^{#?}", "Big union with upper & lower limits"),
          ins("big-cap-ab", "⋂̬̂", "\\bigcap_{#?}^{#?}", "Big intersection with upper & lower limits"),
          ins("big-cup-b", "⋃̬", "\\bigcup_{#?}", "Big union with lower limit"),
          ins("big-cap-b", "⋂̬", "\\bigcap_{#?}", "Big intersection with lower limit"),
        ],
      },
      {
        id: "big-syms",
        label: "Symbols",
        rows: 2,
        items: [
          ins("big-cap", "⋂", "\\bigcap", "Big intersection"),
          ins("big-cup", "⋃", "\\bigcup", "Big union"),
        ],
        dropdownCols: 3,
        dropdown: [
          ins("big-sqcap", "⊓", "\\sqcap", "Square cap"),
          ins("big-prod-s", "∏", "\\prod", "Product"),
          ins("big-sum-s", "∑", "\\sum", "Summation"),
          ins("big-sqcup", "⊔", "\\bigsqcup", "Big square cup"),
          ins("big-coprod", "∐", "\\coprod", "Coproduct"),
          ins("big-oplus", "⨁", "\\bigoplus", "Big direct sum"),
          ins("big-otimes", "⨂", "\\bigotimes", "Big tensor product"),
        ],
      },
    ],
  },

  // =========================================================================
  // TAB 9: CALCULUS
  // =========================================================================
  {
    id: "calculus",
    title: "Calculus",
    iconText: "∫ lim",
    groups: [
      {
        id: "calc-int",
        label: "Integrals",
        rows: 2,
        items: [
          ins("calc-dint", "∫ₐᵇ", "\\int_{#?}^{#?}", "Definite integral"),
          ins("calc-dint-dx", "∫ₐᵇ□d□", "\\int_{#?}^{#?} #? \\,\\mathrm{d}#?", "Definite integral with dx"),
          ins("calc-iint", "∫ₐ", "\\int_{#?}", "Integral with lower limit"),
          ins("calc-iint-dx", "∫□d□", "\\int_{#?} #? \\,\\mathrm{d}#?", "Integral with lower limit & dx"),
        ],
      },
      {
        id: "calc-diff",
        label: "Derivatives",
        rows: 2,
        items: [
          ins("calc-d", "d", "\\mathrm{d}", "Differential d"),
          ins("calc-ddx", "d□/d□", "\\frac{\\mathrm{d}#@}{\\mathrm{d}#?}", "Derivative"),
          ins("calc-p", "∂", "\\partial", "Partial symbol"),
          ins("calc-ppx", "∂□/∂□", "\\frac{\\partial#@}{\\partial#?}", "Partial derivative"),
        ],
      },
      {
        id: "calc-lim",
        label: "Limits",
        rows: 2,
        items: [
          ins("calc-lim-inf", "lim→∞", "\\lim_{#? \\to \\infty}", "Limit to infinity"),
          ins("calc-lim", "lim□", "\\lim_{#?}", "Limit"),
        ],
      },
      {
        id: "calc-vec",
        label: "Vector Calculus",
        rows: 2,
        items: [
          ins("calc-curl", "∇×□", "\\nabla \\times #@", "Curl"),
          ins("calc-grad", "∇□", "\\nabla #@", "Gradient"),
          ins("calc-div", "∇·□", "\\nabla \\cdot #@", "Divergence"),
          ins("calc-lap", "Δ□", "\\Delta #@", "Laplacian"),
        ],
      },
      {
        id: "calc-mint",
        label: "Multiple & Contour Integrals",
        rows: 2,
        items: [
          ins("calc-i1", "∫", "\\int"),
          ins("calc-i2", "∬", "\\iint"),
          ins("calc-oi1", "∮", "\\oint"),
          ins("calc-oi2", "∯", "\\oiint"),
        ],
        dropdownCols: 1,
        dropdown: [
          ins("calc-i3", "∭", "\\iiint", "Triple integral"),
          ins("calc-oi3", "∰", "\\oiiint", "Volume contour integral"),
        ],
      },
      {
        id: "calc-fn",
        label: "Functions",
        rows: 2,
        items: [
          ins("fn-sin", "sin", "\\sin"),
          ins("fn-cos", "cos", "\\cos"),
          ins("fn-tan", "tan", "\\tan"),
          ins("fn-log", "log", "\\log"),
          ins("fn-logb", "log□", "\\log_{#?}"),
          ins("fn-ln", "ln", "\\ln"),
        ],
        dropdownCols: 3,
        dropdown: [
          ins("fn-csc", "csc", "\\csc"),
          ins("fn-sec", "sec", "\\sec"),
          ins("fn-cot", "cot", "\\cot"),
          ins("fn-asin", "sin⁻¹", "\\sin^{-1}"),
          ins("fn-acos", "cos⁻¹", "\\cos^{-1}"),
          ins("fn-atan", "tan⁻¹", "\\tan^{-1}"),
          ins("fn-sinh", "sinh", "\\sinh"),
          ins("fn-cosh", "cosh", "\\cosh"),
          ins("fn-tanh", "tanh", "\\tanh"),
        ],
      },
    ],
  },
];

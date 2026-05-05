# Highlight Preview

> All-in-one Highlight & Preview Extension — TODO Highlights, Symbol Matching, Color Preview, URL Image Preview, and More

**English** | [中文](README_ZH.md)

## ✨ Features

### 📋 TODO Highlight

- **Multi-keyword Highlight**: Supports TODO, FIXME, HACK, XXX, NOTE, BUG, WARN, PERF with distinct colors
- **Inline Decoration**: Colorful background highlight for each keyword
- **Hover Preview**: Hover over any TODO to see the keyword and description
- **Tree View**: Sidebar tree organized by keyword → file → item, click to navigate
- **Customizable**: Configure your own keywords and colors in settings

### 🔧 Symbol Highlight & Auto-Fix

- **Bracket Matching**: Highlights matched bracket pairs (parentheses, brackets, braces)
- **Unmatched Detection**: Marks unmatched close brackets in 🔴 red (error), unmatched open brackets in 🟠 orange (warning)
- **Ghost Brackets**: Shows missing closing brackets as ghost text at end of line
- **Current Pair Highlight**: Highlights the bracket pair under cursor with distinct colors per type
- **Auto-Fix**: Quick-fix for symbol issues at cursor (`Alt+Shift+F7`) or entire document (`Alt+Shift+F8`)
- **17 Languages**: Go, Java, Python, JavaScript, TypeScript, JSX, TSX, HTML, CSS, SCSS, Less, Vue, JSON, JSONC, Rust, C, C++

### 🎨 Color Highlight

- **Inline Color Box**: Shows a small colored box before each color value (disables VSCode's built-in color decorators to avoid duplication)
- **Hover Preview**: Hover to see color in other formats (no redundant info — only shows relevant conversions)
- **Format Conversion**: Pick color at cursor (`Alt+Shift+C`) and convert between formats
- **Color Tree**: Sidebar tree organized by format → file → item
- **Named Colors**: Supports 148 CSS named colors (aliceblue, coral, etc.)

### 🖼️ URL Image Preview

- **Hover Preview**: Hover over any image URL to see the preview inline
- **Local Paths**: Also supports local relative image paths in quotes
- **Configurable Size**: Set max preview size in settings

### 🔍 Regex Preview

- **Hover Preview**: Hover over regex literals to see pattern breakdown
- **Flag Explanation**: Explains each regex flag (g, i, m, s, u, y)
- **Test Matching**: Shows common test inputs and whether they match
- **Validation**: Shows whether the regex is valid or has errors

### 📊 Log Level Highlight

- **6 Levels**: TRACE, DEBUG, INFO, WARN, ERROR, FATAL with distinct colors
- **Inline Decoration**: Color-coded background for each log level keyword

### 📏 Enhanced Scrollbar & Minimap

- **Error/Warning Markers**: 🔴 Red for unmatched close brackets (errors), 🟠 orange for unmatched open brackets (warnings) — visible in both scrollbar and minimap
- **Info Markers**: TODO and color values shown in scrollbar only (not minimap, to avoid clutter)
- **Minimap Size**: Configurable `proportional` or `fill` mode — `fill` makes the minimap wider so markers are easier to see
- **Configurable Width**: Adjust scrollbar decoration width in settings

### 📈 Dashboard

- **Statistics Panel**: Overview of TODOs, colors, and symbol issues
- **Bar Charts**: Visual breakdown by keyword, format, and issue type
- **Summary Cards**: Quick stats with counts and percentages

## ⌨️ Keyboard Shortcuts

| Shortcut | Command |
|---|---|
| `Alt+Shift+F7` | Fix symbol at cursor |
| `Alt+Shift+F8` | Fix all symbols in document |
| `Alt+Shift+C` | Pick/convert color at cursor |
| `Alt+Shift+P` | Preview URL image |
| `Alt+Shift+R` | Test regex at cursor |

## ⚙️ Configuration

All settings are under `highlightPreview.*`:

| Setting | Default | Description |
|---|---|---|
| `todo.enabled` | `true` | Enable TODO highlight |
| `todo.keywords` | `["TODO","FIXME",...]` | Keywords to highlight |
| `todo.colors` | `{...}` | Background colors per keyword |
| `symbol.enabled` | `true` | Enable symbol highlight |
| `symbol.highlightUnmatched` | `true` | Highlight unmatched symbols |
| `color.enabled` | `true` | Enable color highlight |
| `color.showBox` | `true` | Show inline color box |
| `color.boxSize` | `14` | Color box size in pixels |
| `urlPreview.enabled` | `true` | Enable URL image preview |
| `urlPreview.maxSize` | `400` | Max preview image size |
| `regex.enabled` | `true` | Enable regex preview |
| `logLevel.enabled` | `true` | Enable log level highlight |
| `scrollbar.enhanced` | `true` | Enable enhanced scrollbar |
| `scrollbar.width` | `4` | Scrollbar decoration width |
| `minimap.size` | `"fill"` | Minimap size: `proportional` or `fill` (wider, markers more visible) |

## 🏗️ Architecture

```
highlight-preview/
├── src/
│   ├── extension.ts           # Extension entry point
│   ├── core/
│   │   ├── types.ts           # Type definitions
│   │   ├── constants.ts       # Constants & regex patterns
│   │   └── store.ts           # Central state store
│   ├── utils/
│   │   ├── decorator.ts       # Decoration factory & helpers
│   │   ├── color.ts           # Color parsing & conversion
│   │   ├── tree.ts            # Tree node factory & BaseTreeProvider
│   │   ├── scanner.ts         # Line scanning & text utilities
│   │   └── index.ts           # Barrel export
│   ├── features/
│   │   ├── todo/              # TODO highlight
│   │   ├── symbol/            # Symbol highlight & fix
│   │   ├── color/             # Color highlight & picker
│   │   ├── url-preview/       # URL image preview
│   │   ├── regex/             # Regex preview
│   │   ├── log-level/         # Log level highlight
│   │   └── scrollbar/         # Enhanced scrollbar
│   └── providers/
│       ├── todoTree.ts        # TODO tree view
│       ├── colorTree.ts       # Color tree view
│       ├── symbolTree.ts      # Symbol issues tree view
│       └── dashboard.ts       # Dashboard webview panel
├── assets/icon.svg
├── package.json
├── tsconfig.json
├── webpack.config.js
└── .vscodeignore
```

## 🚀 Development

```bash
# Install dependencies
npm install

# Compile
npm run compile

# Watch mode
npm run watch

# Package VSIX
npm run package
```

Press `F5` in VSCode to launch Extension Development Host.

## 📄 License

MIT

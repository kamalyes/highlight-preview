import { ExtensionContext, languages, window, workspace, commands, Uri, ViewColumn, Position, Range, Selection, StatusBarAlignment } from 'vscode'
import { HighlightStore } from '@/core/store'
import { ColorItem } from '@/core/types'
import { TodoHighlighter } from '@/features/todo/highlighter'
import { TodoScanner } from '@/features/todo/scanner'
import { SymbolHighlighter } from '@/features/symbol/highlighter'
import { SymbolMatcher } from '@/features/symbol/matcher'
import { ColorHighlighter } from '@/features/color/highlighter'
import { ColorScanner } from '@/features/color/scanner'
import { ColorHoverProvider } from '@/features/color/hoverProvider'
import { UrlImageHoverProvider } from '@/features/url-preview/hoverProvider'
import { RegexHoverProvider } from '@/features/regex/hoverProvider'
import { LogLevelHighlighter } from '@/features/log-level/highlighter'
import { ScrollbarEnhancer } from '@/features/scrollbar/enhancer'
import { TrailingWhitespaceHighlighter } from '@/features/trailing-whitespace/highlighter'
import { DebugStatementHighlighter } from '@/features/debug-statement/highlighter'
import { SecretDetectionHighlighter } from '@/features/secret-detection/highlighter'
import { TodoTreeProvider } from '@/providers/todoTree'
import { ColorTreeProvider } from '@/providers/colorTree'
import { SymbolTreeProvider } from '@/providers/symbolTree'
import { InvisibleTreeProvider } from '@/providers/invisibleTree'
import { DashboardPanel } from '@/providers/dashboard'
import { ColorPickerPanel } from '@/providers/colorPicker'

let store: HighlightStore | null = null
let todoHighlighter: TodoHighlighter | null = null
let symbolHighlighter: SymbolHighlighter | null = null
let colorHighlighter: ColorHighlighter | null = null
let logLevelHighlighter: LogLevelHighlighter | null = null
let scrollbarEnhancer: ScrollbarEnhancer | null = null
let trailingWhitespaceHighlighter: TrailingWhitespaceHighlighter | null = null
let debugStatementHighlighter: DebugStatementHighlighter | null = null
let secretDetectionHighlighter: SecretDetectionHighlighter | null = null
let todoTreeProvider: TodoTreeProvider | null = null
let colorTreeProvider: ColorTreeProvider | null = null
let symbolTreeProvider: SymbolTreeProvider | null = null
let invisibleTreeProvider: InvisibleTreeProvider | null = null
let dashboardPanel: DashboardPanel | null = null
let colorPickerPanel: ColorPickerPanel | null = null
let minimapStatusBarItem: import('vscode').StatusBarItem | null = null

function getMinimapLabel(size: string): string {
  return size === 'fill' ? '$(screen-full) Minimap: Fill' : '$(screen-normal) Minimap: Fit'
}

function syncMinimapSize(size: string) {
  const vscodeMinimapCfg = workspace.getConfiguration('editor.minimap')
  vscodeMinimapCfg.update('size', size, true)
  if (minimapStatusBarItem) {
    minimapStatusBarItem.text = getMinimapLabel(size)
  }
}

export async function activate(context: ExtensionContext) {
  const rootPath = workspace.workspaceFolders?.[0]?.uri.fsPath
  if (!rootPath) return

  store = new HighlightStore(rootPath)

  const minimapSize = store.getConfig().minimap.size
  syncMinimapSize(minimapSize)

  const colorCfg = workspace.getConfiguration('editor')
  colorCfg.update('colorDecorators', false, true)

  minimapStatusBarItem = window.createStatusBarItem(StatusBarAlignment.Right, 100)
  minimapStatusBarItem.text = getMinimapLabel(minimapSize)
  minimapStatusBarItem.tooltip = 'Click to toggle minimap width (Fill / Fit)'
  minimapStatusBarItem.command = 'highlightPreview.minimap.toggleSize'
  minimapStatusBarItem.show()
  context.subscriptions.push(minimapStatusBarItem)

  todoHighlighter = new TodoHighlighter(store)
  symbolHighlighter = new SymbolHighlighter(store)
  colorHighlighter = new ColorHighlighter(store)
  logLevelHighlighter = new LogLevelHighlighter(store)
  scrollbarEnhancer = new ScrollbarEnhancer(store)
  trailingWhitespaceHighlighter = new TrailingWhitespaceHighlighter(store)
  debugStatementHighlighter = new DebugStatementHighlighter(store)
  secretDetectionHighlighter = new SecretDetectionHighlighter(store)

  todoTreeProvider = new TodoTreeProvider(store)
  colorTreeProvider = new ColorTreeProvider(store)
  symbolTreeProvider = new SymbolTreeProvider(store)
  invisibleTreeProvider = new InvisibleTreeProvider(store)
  dashboardPanel = new DashboardPanel(store)
  colorPickerPanel = new ColorPickerPanel()

  context.subscriptions.push(
    window.createTreeView('highlightPreview.todoTree', {
      treeDataProvider: todoTreeProvider,
      showCollapseAll: true,
    }),
    window.createTreeView('highlightPreview.colorTree', {
      treeDataProvider: colorTreeProvider,
      showCollapseAll: true,
    }),
    window.createTreeView('highlightPreview.symbolTree', {
      treeDataProvider: symbolTreeProvider,
      showCollapseAll: true,
    }),
    window.createTreeView('highlightPreview.invisibleTree', {
      treeDataProvider: invisibleTreeProvider,
      showCollapseAll: true,
    }),
  )

  const allSelector = [
    { scheme: 'file', language: 'go' },
    { scheme: 'file', language: 'java' },
    { scheme: 'file', language: 'python' },
    { scheme: 'file', language: 'javascript' },
    { scheme: 'file', language: 'typescript' },
    { scheme: 'file', language: 'javascriptreact' },
    { scheme: 'file', language: 'typescriptreact' },
    { scheme: 'file', language: 'html' },
    { scheme: 'file', language: 'css' },
    { scheme: 'file', language: 'scss' },
    { scheme: 'file', language: 'less' },
    { scheme: 'file', language: 'vue' },
    { scheme: 'file', language: 'json' },
    { scheme: 'file', language: 'jsonc' },
    { scheme: 'file', language: 'rust' },
    { scheme: 'file', language: 'c' },
    { scheme: 'file', language: 'cpp' },
  ]

  context.subscriptions.push(
    languages.registerHoverProvider(allSelector, new UrlImageHoverProvider()),
    languages.registerHoverProvider(allSelector, new RegexHoverProvider()),
    languages.registerHoverProvider(allSelector, new ColorHoverProvider(store)),
  )

  registerCommands(context)
  registerEventListeners(context)

  if (window.activeTextEditor) {
    highlightAll(window.activeTextEditor)
  }
}

function registerCommands(context: ExtensionContext) {
  context.subscriptions.push(
    commands.registerCommand('highlightPreview.showDashboard', () => {
      dashboardPanel?.show()
    }),
    commands.registerCommand('highlightPreview.refresh', async () => {
      const editor = window.activeTextEditor
      if (editor) {
        highlightAll(editor)
      }
      todoTreeProvider?.refresh()
      colorTreeProvider?.refresh()
      symbolTreeProvider?.refresh()
      invisibleTreeProvider?.refresh()
      dashboardPanel?.refresh()
      window.showInformationMessage('Highlights refreshed')
    }),
    commands.registerCommand('highlightPreview.todo.goto', async (item: any) => {
      if (!item?.file) return
      const doc = await workspace.openTextDocument(Uri.file(item.file))
      const editor = await window.showTextDocument(doc, ViewColumn.One)
      const position = new Position(item.line, item.column)
      editor.selection = new Selection(position, position)
      editor.revealRange(new Range(position, position))
    }),
    commands.registerCommand('highlightPreview.todo.toggleHighlight', () => {
      todoHighlighter?.toggle()
    }),
    commands.registerCommand('highlightPreview.symbol.fixCurrent', async () => {
      const editor = window.activeTextEditor
      if (editor && symbolHighlighter) {
        await symbolHighlighter.fixCurrentSymbol(editor)
      }
    }),
    commands.registerCommand('highlightPreview.symbol.fixAll', async () => {
      const editor = window.activeTextEditor
      if (editor && symbolHighlighter) {
        await symbolHighlighter.fixAllSymbols(editor)
      }
    }),
    commands.registerCommand('highlightPreview.color.pick', async (arg?: any) => {
      const editor = window.activeTextEditor
      if (!editor) return
      let colorItem: ColorItem | undefined
      if (arg) {
        const data = Array.isArray(arg) ? arg[0] : arg
        if (data && data.color && data.line !== undefined) {
          colorItem = data as ColorItem
        }
      }
      if (colorItem) {
        const freshItems = new ColorScanner().scanDocument(editor.document)
        const fresh = freshItems.find(i =>
          i.line === colorItem!.line && i.column === colorItem!.column && i.color === colorItem!.color
        )
        colorPickerPanel?.show(editor, fresh || colorItem)
        return
      }
      const items = new ColorScanner().scanDocument(editor.document)
      const position = editor.selection.active
      const currentItem = items.find(i =>
        i.line === position.line && position.character >= i.column && position.character <= i.endColumn
      )
      if (currentItem) {
        colorPickerPanel?.show(editor, currentItem)
      } else {
        const storeColors = store?.colors || []
        const fileColors = storeColors.filter(c => c.file === editor.document.uri.fsPath)
        if (fileColors.length > 0) {
          const picked = await window.showQuickPick(
            fileColors.map(c => ({
              label: c.color,
              description: `L${c.line + 1}`,
              detail: c.format,
              item: c,
            })),
            { placeHolder: 'Select a color to open picker' },
          )
          if (picked) {
            colorPickerPanel?.show(editor, picked.item)
          }
        } else {
          window.showInformationMessage('No color found at cursor')
        }
      }
    }),
    commands.registerCommand('highlightPreview.color.replace', async () => {
      const editor = window.activeTextEditor
      if (editor && colorHighlighter) {
        await colorHighlighter.pickColorAtCursor(editor)
      }
    }),
    commands.registerCommand('highlightPreview.url.preview', async () => {
      window.showInformationMessage('Hover over an image URL to preview it')
    }),
    commands.registerCommand('highlightPreview.regex.test', async () => {
      window.showInformationMessage('Hover over a regex pattern to see test results')
    }),
    commands.registerCommand('highlightPreview.invisible.remove', async () => {
      const editor = window.activeTextEditor
      if (editor && trailingWhitespaceHighlighter) {
        await trailingWhitespaceHighlighter.removeAllInvisibleChars(editor)
      }
    }),
    commands.registerCommand('highlightPreview.invisible.removeAll', async () => {
      if (invisibleTreeProvider) {
        await invisibleTreeProvider.removeAll()
      }
    }),
    commands.registerCommand('highlightPreview.invisible.goto', async (item) => {
      const editor = window.activeTextEditor
      if (editor && item) {
        const pos = new Position(item.line, item.col)
        editor.selection = new Selection(pos, pos)
        editor.revealRange(new Range(pos, pos))
      }
    }),
    commands.registerCommand('highlightPreview.logLevel.highlight', () => {
      const editor = window.activeTextEditor
      if (editor && logLevelHighlighter) {
        logLevelHighlighter.highlightDocument(editor)
      }
    }),
    commands.registerCommand('highlightPreview.scrollbar.toggle', () => {
      const config = workspace.getConfiguration('highlightPreview')
      const current = config.get<boolean>('scrollbar.enhanced', true)
      config.update('scrollbar.enhanced', !current, true)
      window.showInformationMessage(`Enhanced scrollbar ${!current ? 'enabled' : 'disabled'}`)
    }),
    commands.registerCommand('highlightPreview.minimap.toggleSize', async () => {
      const config = workspace.getConfiguration('highlightPreview')
      const current = config.get<string>('minimap.size', 'fill')
      const next = current === 'fill' ? 'proportional' : 'fill'
      config.update('minimap.size', next, true)
      syncMinimapSize(next)
      window.showInformationMessage(`Minimap size: ${next === 'fill' ? 'Fill (wider)' : 'Fit (proportional)'}`)
    }),
  )
}

let highlightTimer: ReturnType<typeof setTimeout> | null = null

function registerEventListeners(context: ExtensionContext) {
  context.subscriptions.push(
    window.onDidChangeActiveTextEditor(editor => {
      if (editor) {
        highlightAll(editor)
      }
    }),
    workspace.onDidChangeTextDocument(e => {
      const targetEditor = window.visibleTextEditors.find(ed => ed.document === e.document)
      if (targetEditor) {
        if (highlightTimer) clearTimeout(highlightTimer)
        highlightTimer = setTimeout(() => highlightAll(targetEditor), 80)
      }
    }),
    workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('highlightPreview')) {
        const editor = window.activeTextEditor
        if (editor) {
          highlightAll(editor)
        }
      }
    }),
  )
}

function highlightAll(editor: import('vscode').TextEditor) {
  try {
    todoHighlighter?.highlightDocument(editor)
    symbolHighlighter?.highlightDocument(editor)
    colorHighlighter?.highlightDocument(editor)
    logLevelHighlighter?.highlightDocument(editor)
    trailingWhitespaceHighlighter?.highlightDocument(editor)
    debugStatementHighlighter?.highlightDocument(editor)
    secretDetectionHighlighter?.highlightDocument(editor)

    const todos = store?.todos || []
    const issues = store?.symbolIssues || []
    const colors = store?.colors || []
    scrollbarEnhancer?.updateDecorations(editor, todos, issues, colors)

    todoTreeProvider?.refresh()
    colorTreeProvider?.refresh()
    symbolTreeProvider?.refresh()
    invisibleTreeProvider?.refresh()
  } catch (err: any) {
    console.error('Highlight Preview error:', err.message)
  }
}

export function deactivate() {
  todoHighlighter?.dispose()
  symbolHighlighter?.dispose()
  colorHighlighter?.dispose()
  logLevelHighlighter?.dispose()
  scrollbarEnhancer?.dispose()
  trailingWhitespaceHighlighter?.dispose()
  debugStatementHighlighter?.dispose()
  secretDetectionHighlighter?.dispose()
}

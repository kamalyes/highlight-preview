import { EventEmitter } from 'events'
import { workspace, WorkspaceFolder } from 'vscode'
import { HighlightConfig, TodoItem, ColorItem, SymbolIssue, UrlImageItem, RegexItem, LogLevelItem } from './types'
import { TODO_DEFAULT_KEYWORDS, TODO_DEFAULT_COLORS } from './constants'

export class HighlightStore extends EventEmitter {
  private rootPath: string
  private _todos: TodoItem[] = []
  private _colors: ColorItem[] = []
  private _symbolIssues: SymbolIssue[] = []
  private _urlImages: UrlImageItem[] = []
  private _regexItems: RegexItem[] = []
  private _logLevels: LogLevelItem[] = []

  constructor(rootPath: string) {
    super()
    this.rootPath = rootPath
  }

  get todos(): TodoItem[] { return this._todos }
  get colors(): ColorItem[] { return this._colors }
  get symbolIssues(): SymbolIssue[] { return this._symbolIssues }
  get urlImages(): UrlImageItem[] { return this._urlImages }
  get regexItems(): RegexItem[] { return this._regexItems }
  get logLevels(): LogLevelItem[] { return this._logLevels }

  getConfig(): HighlightConfig {
    const cfg = workspace.getConfiguration('highlightPreview')
    return {
      todo: {
        enabled: cfg.get('todo.enabled', true),
        keywords: cfg.get('todo.keywords', TODO_DEFAULT_KEYWORDS),
        colors: cfg.get('todo.colors', TODO_DEFAULT_COLORS),
      },
      symbol: {
        enabled: cfg.get('symbol.enabled', true),
        highlightUnmatched: cfg.get('symbol.highlightUnmatched', true),
      },
      color: {
        enabled: cfg.get('color.enabled', true),
        showBox: cfg.get('color.showBox', true),
        boxSize: cfg.get('color.boxSize', 10),
      },
      urlPreview: {
        enabled: cfg.get('urlPreview.enabled', true),
        maxSize: cfg.get('urlPreview.maxSize', 400),
      },
      regex: {
        enabled: cfg.get('regex.enabled', true),
      },
      logLevel: {
        enabled: cfg.get('logLevel.enabled', true),
      },
      scrollbar: {
        enhanced: cfg.get('scrollbar.enhanced', true),
        width: cfg.get('scrollbar.width', 4),
      },
      minimap: {
        size: cfg.get('minimap.size', 'fill'),
      },
      trailingWhitespace: {
        enabled: cfg.get('trailingWhitespace.enabled', true),
      },
      debugStatement: {
        enabled: cfg.get('debugStatement.enabled', true),
      },
      secretDetection: {
        enabled: cfg.get('secretDetection.enabled', true),
      },
    }
  }

  setTodos(items: TodoItem[]) {
    this._todos = items
    this.emit('todosChanged')
  }

  setColors(items: ColorItem[]) {
    this._colors = items
    this.emit('colorsChanged')
  }

  setSymbolIssues(items: SymbolIssue[]) {
    this._symbolIssues = items
    this.emit('symbolsChanged')
  }

  setUrlImages(items: UrlImageItem[]) {
    this._urlImages = items
    this.emit('urlImagesChanged')
  }

  setRegexItems(items: RegexItem[]) {
    this._regexItems = items
    this.emit('regexChanged')
  }

  setLogLevels(items: LogLevelItem[]) {
    this._logLevels = items
    this.emit('logLevelsChanged')
  }

  getTodoStats(): { total: number; byKeyword: Record<string, number> } {
    const byKeyword: Record<string, number> = {}
    for (const item of this._todos) {
      byKeyword[item.keyword] = (byKeyword[item.keyword] || 0) + 1
    }
    return { total: this._todos.length, byKeyword }
  }

  getColorStats(): { total: number; uniqueColors: number; byFormat: Record<string, number> } {
    const uniqueColors = new Set(this._colors.map(c => c.color.toLowerCase()))
    const byFormat: Record<string, number> = {}
    for (const item of this._colors) {
      byFormat[item.format] = (byFormat[item.format] || 0) + 1
    }
    return { total: this._colors.length, uniqueColors: uniqueColors.size, byFormat }
  }

  getSymbolStats(): { total: number; byType: Record<string, number> } {
    const byType: Record<string, number> = {}
    for (const item of this._symbolIssues) {
      byType[item.type] = (byType[item.type] || 0) + 1
    }
    return { total: this._symbolIssues.length, byType }
  }
}

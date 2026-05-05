import {
  window, TextEditor, Range, Position,
  TextEditorDecorationType,
} from 'vscode'
import { HighlightStore } from '@/core/store'
import { LOG_LEVEL_COLORS } from '@/core/constants'
import { LogLevelItem } from '@/core/types'
import { createDecorationType, createKeywordDecorationMap, clearDecorationList, disposeDecorationList, scanLines } from '@/utils'

const LOG_LEVEL_REGEX = /\b(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\b/g

export class LogLevelHighlighter {
  private store: HighlightStore
  private decorationTypes: Map<string, TextEditorDecorationType> = new Map()

  constructor(store: HighlightStore) {
    this.store = store
    this.initDecorations()
  }

  private initDecorations() {
    const bgColors: Record<string, string> = {}
    const fgColors: Record<string, string> = {}
    for (const [level, colors] of Object.entries(LOG_LEVEL_COLORS)) {
      bgColors[level] = colors.bg
      fgColors[level] = colors.fg
    }
    this.decorationTypes = createKeywordDecorationMap(bgColors, fgColors)
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.logLevel.enabled) return

    const matches = scanLines(editor.document.getText(), LOG_LEVEL_REGEX)
    const items: LogLevelItem[] = []
    const groups = new Map<string, import('vscode').DecorationOptions[]>()

    for (const m of matches) {
      const level = m.match as LogLevelItem['level']
      items.push({
        level,
        text: editor.document.lineAt(m.line).text.trim(),
        file: editor.document.uri.fsPath,
        line: m.line,
        column: m.column,
      })

      if (!groups.has(level)) groups.set(level, [])
      groups.get(level)!.push({
        range: new Range(new Position(m.line, m.column), new Position(m.line, m.endColumn)),
        hoverMessage: `**${level}** log level`,
      })
    }

    for (const [level, decorationType] of this.decorationTypes) {
      editor.setDecorations(decorationType, groups.get(level) || [])
    }

    this.store.setLogLevels(items)
  }

  clearDecorations(editor: TextEditor) {
    clearDecorationList(editor, [...this.decorationTypes.values()])
  }

  dispose() {
    disposeDecorationList([...this.decorationTypes.values()])
    this.decorationTypes.clear()
  }
}

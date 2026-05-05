import {
  TextEditor, Range, Position,
  TextEditorDecorationType, OverviewRulerLane,
} from 'vscode'
import { HighlightStore } from '@/core/store'
import { TodoItem, SymbolIssue, ColorItem } from '@/core/types'
import { createDecorationType, clearDecorationList, disposeDecorationList, toDecorationOption } from '@/utils'

function withMinimap(options: any, minimapColor: string): any {
  return {
    ...options,
    minimap: {
      color: minimapColor,
      position: 'inline',
    },
  }
}

const MINIMAP_COLORS = {
  warning: '#ff9800',
  error: '#ff4444',
}

export class ScrollbarEnhancer {
  private store: HighlightStore
  private todoDecoration: TextEditorDecorationType
  private symbolErrorDecoration: TextEditorDecorationType
  private symbolWarningDecoration: TextEditorDecorationType
  private colorDecoration: TextEditorDecorationType

  constructor(store: HighlightStore) {
    this.store = store

    this.todoDecoration = createDecorationType({
      overviewRulerColor: '#ffcc00',
      overviewRulerLane: OverviewRulerLane.Full,
    })

    this.symbolErrorDecoration = createDecorationType(withMinimap({
      overviewRulerColor: MINIMAP_COLORS.error,
      overviewRulerLane: OverviewRulerLane.Full,
    }, MINIMAP_COLORS.error))

    this.symbolWarningDecoration = createDecorationType(withMinimap({
      overviewRulerColor: MINIMAP_COLORS.warning,
      overviewRulerLane: OverviewRulerLane.Full,
    }, MINIMAP_COLORS.warning))

    this.colorDecoration = createDecorationType({
      overviewRulerColor: '#4fc3f7',
      overviewRulerLane: OverviewRulerLane.Full,
    })
  }

  updateDecorations(editor: TextEditor, todos: TodoItem[], issues: SymbolIssue[], colors: ColorItem[]) {
    const config = this.store.getConfig()
    if (!config.scrollbar.enhanced) return

    const filePath = editor.document.uri.fsPath

    const todoOptions = todos
      .filter(t => t.file === filePath)
      .map(t => toDecorationOption(t.line, t.column, t.endLine, t.endColumn, `TODO: ${t.keyword} - ${t.text}`))

    const errorOptions = issues
      .filter(i => i.file === filePath && i.type === 'unmatched-close')
      .map(i => toDecorationOption(i.line, i.column, i.line, i.column + 1, `🔴 Error: ${i.type} - ${i.symbol}`))

    const warningOptions = issues
      .filter(i => i.file === filePath && i.type !== 'unmatched-close')
      .map(i => toDecorationOption(i.line, i.column, i.line, i.column + 1, `🟠 Warning: ${i.type} - ${i.symbol}`))

    const colorOptions = colors
      .filter(c => c.file === filePath)
      .map(c => toDecorationOption(c.line, c.column, c.line, c.endColumn, `🎨 ${c.color}`))

    editor.setDecorations(this.todoDecoration, todoOptions)
    editor.setDecorations(this.symbolErrorDecoration, errorOptions)
    editor.setDecorations(this.symbolWarningDecoration, warningOptions)
    editor.setDecorations(this.colorDecoration, colorOptions)
  }

  clearDecorations(editor: TextEditor) {
    clearDecorationList(editor, [this.todoDecoration, this.symbolErrorDecoration, this.symbolWarningDecoration, this.colorDecoration])
  }

  dispose() {
    disposeDecorationList([this.todoDecoration, this.symbolErrorDecoration, this.symbolWarningDecoration, this.colorDecoration])
  }
}

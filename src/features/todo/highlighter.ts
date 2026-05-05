import { TextEditor, window } from 'vscode'
import { HighlightStore } from '@/core/store'
import { TodoScanner } from './scanner'
import { TODO_DEFAULT_COLORS, TODO_FOREGROUND_COLORS } from '@/core/constants'
import { createKeywordDecorationMap, applyKeywordDecorations, clearDecorationList, disposeDecorationList } from '@/utils'

export class TodoHighlighter {
  private store: HighlightStore
  private scanner: TodoScanner
  private decorationTypes: Map<string, import('vscode').TextEditorDecorationType> = new Map()
  private enabled: boolean = true

  constructor(store: HighlightStore) {
    this.store = store
    this.scanner = new TodoScanner()
    this.initDecorationTypes()
  }

  private initDecorationTypes() {
    const config = this.store.getConfig()
    this.decorationTypes = createKeywordDecorationMap(config.todo.colors, TODO_FOREGROUND_COLORS)
  }
  
  highlightDocument(editor: TextEditor) {
    if (!this.enabled) return
    const config = this.store.getConfig()
    if (!config.todo.enabled) return

    const items = this.scanner.scanDocument(editor.document)
    applyKeywordDecorations(editor, items, this.decorationTypes)
    this.store.setTodos(items)
  }

  async highlightWorkspace() {
    const items = await this.scanner.scanWorkspace(this.store.getConfig().todo.keywords.join(','))
    this.store.setTodos(items)
  }

  clearDecorations(editor: TextEditor) {
    clearDecorationList(editor, [...this.decorationTypes.values()])
  }

  toggle() {
    this.enabled = !this.enabled
    const editor = window.activeTextEditor
    if (editor) {
      if (this.enabled) {
        this.highlightDocument(editor)
      } else {
        this.clearDecorations(editor)
      }
    }
  }

  dispose() {
    disposeDecorationList([...this.decorationTypes.values()])
    this.decorationTypes.clear()
  }
}

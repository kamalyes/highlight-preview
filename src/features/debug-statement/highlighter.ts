import { TextEditor, TextEditorDecorationType, Range, Position, ThemeColor, OverviewRulerLane } from 'vscode'
import { HighlightStore } from '@/core/store'
import { createDecorationType, disposeDecorationList } from '@/utils'

const DEBUG_PATTERNS = [
  /\bconsole\.(log|debug|info|warn|error|trace|dir|table|group|groupEnd|time|timeEnd|assert|count|clear)\s*\(/g,
  /\bdebugger\b/g,
  /\bprint\s*\(/g,
  /\bfmt\.Print(ln)?\s*\(/g,
  /\bfmt\.Fprint(ln)?\s*\(/g,
  /\bfmt\.Sprint(ln)?\s*\(/g,
  /\bSystem\.out\.print(ln)?\s*\(/g,
  /\bprintln!\s*\(/g,
  /\bprintf!\s*\(/g,
  /\beprintln!\s*\(/g,
  /\blog\.(Debug|Info|Warn|Error|Fatal|Print|Printf|Println)\s*\(/g,
  /\blogger\.(Debug|Info|Warn|Error|Fatal|Print|Printf|Println)\s*\(/g,
  /\bdprint(?:ln)?!\s*\(/g,
  /\bNSLog\s*\(/g,
  /\bos\.println\s*\(/g,
  /\bSystem\.err\.print(ln)?\s*\(/g,
]

export class DebugStatementHighlighter {
  private store: HighlightStore
  private decorationType: TextEditorDecorationType
  private decorations: TextEditorDecorationType[] = []

  constructor(store: HighlightStore) {
    this.store = store
    this.decorationType = createDecorationType({
      backgroundColor: 'rgba(255, 193, 7, 0.12)',
      overviewRulerColor: 'rgba(255, 193, 7, 0.6)',
      overviewRulerLane: OverviewRulerLane.Full,
      after: {
        contentText: ' 🐛',
        margin: '0 0 0 4px',
      },
    })
    this.decorations.push(this.decorationType)
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.debugStatement?.enabled) return

    const text = editor.document.getText()
    const lines = text.split('\n')
    const ranges: Range[] = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      for (const pattern of DEBUG_PATTERNS) {
        const regex = new RegExp(pattern.source, pattern.flags)
        let m: RegExpExecArray | null
        while ((m = regex.exec(line)) !== null) {
          const isInString = this.isInsideString(line, m.index)
          if (!isInString) {
            ranges.push(new Range(
              new Position(i, m.index),
              new Position(i, m.index + m[0].length),
            ))
          }
        }
      }
    }

    editor.setDecorations(this.decorationType, ranges)
  }

  private isInsideString(line: string, index: number): boolean {
    let inSingle = false
    let inDouble = false
    let inTemplate = false
    for (let i = 0; i < index; i++) {
      const ch = line[i]
      const prev = i > 0 ? line[i - 1] : ''
      if (prev === '\\') continue
      if (ch === "'" && !inDouble && !inTemplate) inSingle = !inSingle
      if (ch === '"' && !inSingle && !inTemplate) inDouble = !inDouble
      if (ch === '`' && !inSingle && !inDouble) inTemplate = !inTemplate
    }
    return inSingle || inDouble || inTemplate
  }

  clearDecorations(editor: TextEditor) {
    editor.setDecorations(this.decorationType, [])
  }

  dispose() {
    disposeDecorationList(this.decorations)
    this.decorations = []
  }
}

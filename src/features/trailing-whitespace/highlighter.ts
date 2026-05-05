﻿﻿import { TextEditor, TextEditorDecorationType, Range, Position, window, workspace, Uri, TextEdit } from 'vscode'
import { HighlightStore } from '@/core/store'
import { createDecorationType, clearAndDisposeDecorations, disposeDecorationList } from '@/utils'

const INVISIBLE_CHARS: { pattern: RegExp; name: string }[] = [
  { pattern: /\u200B/g, name: 'Zero-Width Space' },
  { pattern: /\u200C/g, name: 'Zero-Width Non-Joiner' },
  { pattern: /\u200D/g, name: 'Zero-Width Joiner' },
  { pattern: /\uFEFF/g, name: 'BOM' },
  { pattern: /\u200E/g, name: 'Left-to-Right Mark' },
  { pattern: /\u200F/g, name: 'Right-to-Left Mark' },
  { pattern: /\u202A/g, name: 'LTR Embedding' },
  { pattern: /\u202B/g, name: 'RTL Embedding' },
  { pattern: /\u202C/g, name: 'Pop Directional' },
  { pattern: /\u202D/g, name: 'LTR Override' },
  { pattern: /\u202E/g, name: 'RTL Override' },
  { pattern: /\u2060/g, name: 'Word Joiner' },
  { pattern: /\u2061/g, name: 'Function Application' },
  { pattern: /\u2062/g, name: 'Invisible Times' },
  { pattern: /\u2063/g, name: 'Invisible Separator' },
  { pattern: /\u2064/g, name: 'Invisible Plus' },
  { pattern: /\u180E/g, name: 'Mongolian Vowel Separator' },
  { pattern: /[\u0000-\u0008\u000B\u000E-\u001F\u007F]/g, name: 'Control Character' },
]

export class TrailingWhitespaceHighlighter {
  private store: HighlightStore
  private decorationType: TextEditorDecorationType
  private invisibleDecorationType: TextEditorDecorationType
  private decorations: TextEditorDecorationType[] = []

  constructor(store: HighlightStore) {
    this.store = store
    this.decorationType = createDecorationType({
      backgroundColor: 'rgba(255, 0, 0, 0.15)',
      borderColor: 'rgba(255, 0, 0, 0.4)',
      borderWidth: '0 0 1px 0',
      borderStyle: 'dotted',
      after: {
        contentText: '·',
        color: 'rgba(255, 80, 80, 0.6)',
        margin: '0 0 0 2px',
      },
    })
    this.invisibleDecorationType = createDecorationType({
      backgroundColor: 'rgba(255, 165, 0, 0.25)',
      borderColor: 'rgba(255, 165, 0, 0.6)',
      borderWidth: '0 0 1px 0',
      borderStyle: 'dashed',
      after: {
        contentText: '⚠',
        color: 'rgba(255, 165, 0, 0.8)',
        margin: '0 0 0 1px',
      },
    })
    this.decorations.push(this.decorationType, this.invisibleDecorationType)
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.trailingWhitespace?.enabled) return

    const text = editor.document.getText()
    const lines = text.split('\n')
    const trailingRanges: Range[] = []
    const invisibleRanges: Range[] = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trailingMatch = line.match(/([\t ]+)$/)
      if (trailingMatch && trailingMatch.index !== undefined) {
        const start = new Position(i, trailingMatch.index)
        const end = new Position(i, line.length)
        trailingRanges.push(new Range(start, end))
      }

      for (const { pattern } of INVISIBLE_CHARS) {
        const re = new RegExp(pattern.source, pattern.flags)
        let m
        while ((m = re.exec(line)) !== null) {
          const pos = new Position(i, m.index)
          invisibleRanges.push(new Range(pos, new Position(i, m.index + m[0].length)))
        }
      }
    }

    editor.setDecorations(this.decorationType, trailingRanges)
    editor.setDecorations(this.invisibleDecorationType, invisibleRanges)
  }

  clearDecorations(editor: TextEditor) {
    editor.setDecorations(this.decorationType, [])
    editor.setDecorations(this.invisibleDecorationType, [])
  }

  async removeAllInvisibleChars(editor: TextEditor) {
    const text = editor.document.getText()
    let cleaned = text
    for (const { pattern } of INVISIBLE_CHARS) {
      cleaned = cleaned.replace(new RegExp(pattern.source, pattern.flags), '')
    }
    if (cleaned === text) {
      window.showInformationMessage('No invisible characters found.')
      return
    }
    const fullRange = new Range(
      editor.document.positionAt(0),
      editor.document.positionAt(text.length),
    )
    const success = await editor.edit(editBuilder => {
      editBuilder.replace(fullRange, cleaned)
    })
    if (success) {
      const diff = text.length - cleaned.length
      window.showInformationMessage(`Removed ${diff} invisible character(s).`)
    }
  }

  dispose() {
    disposeDecorationList(this.decorations)
    this.decorations = []
  }
}

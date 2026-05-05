import {
  window, TextEditor, Range, Position,
  TextEditorDecorationType,
} from 'vscode'
import { HighlightStore } from '@/core/store'
import { ColorScanner } from './scanner'
import { ColorItem, ColorFormat } from '@/core/types'
import { createDecorationType, clearAndDisposeDecorations, disposeDecorationMap } from '@/utils'

export class ColorHighlighter {
  private store: HighlightStore
  private scanner: ColorScanner
  private colorDecorations: Map<string, TextEditorDecorationType> = new Map()

  constructor(store: HighlightStore) {
    this.store = store
    this.scanner = new ColorScanner()
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.color.enabled) return

    this.clearDecorations(editor)

    const items = this.scanner.scanDocument(editor.document)
    this.store.setColors(items)

    if (!config.color.showBox) return

    const size = config.color.boxSize

    for (const item of items) {
      const decorationKey = `color_${item.color}_${item.line}_${item.column}`
      const decorationType = createDecorationType({
        before: {
          contentText: ' ',
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: item.color,
          border: '1px solid rgba(255,255,255,0.3)',
          margin: `0 4px 0 0`,
        },
      })

      this.colorDecorations.set(decorationKey, decorationType)

      const range = new Range(
        new Position(item.line, item.column),
        new Position(item.line, item.endColumn),
      )

      editor.setDecorations(decorationType, [{ range }])
    }
  }

  async pickColorAtCursor(editor: TextEditor) {
    const items = this.scanner.scanDocument(editor.document)
    const position = editor.selection.active
    const currentItem = items.find(i =>
      i.line === position.line && position.character >= i.column && position.character <= i.endColumn
    )

    if (!currentItem) {
      const storeColors = this.store.colors
      const fileColors = storeColors.filter(c => c.file === editor.document.uri.fsPath)
      if (fileColors.length > 0) {
        const picked = await window.showQuickPick(
          fileColors.map(c => ({
            label: c.color,
            description: `L${c.line + 1}`,
            detail: c.format,
            item: c,
          })),
          { placeHolder: 'Select a color to convert' },
        )
        if (picked) {
          await this.convertColorFormat(editor, picked.item)
        }
        return
      }
      window.showInformationMessage('No color found at cursor')
      return
    }

    await this.convertColorFormat(editor, currentItem)
  }

  private async convertColorFormat(editor: TextEditor, currentItem: ColorItem) {
    const formats: string[] = ['hex', 'hexa', 'rgb', 'rgba', 'hsl', 'hsla']
    const currentFormat = currentItem.format
    const otherFormats = formats.filter(f => f !== currentFormat)

    const targetFormat = await window.showQuickPick(otherFormats, {
      placeHolder: `Current: ${currentFormat} - ${currentItem.color}. Convert to:`,
    })

    if (!targetFormat) return

    const newColor = this.scanner.convertColor(currentItem.color, targetFormat as ColorFormat)
    const range = new Range(
      new Position(currentItem.line, currentItem.column),
      new Position(currentItem.line, currentItem.endColumn),
    )

    await editor.edit(editBuilder => {
      editBuilder.replace(range, newColor)
    })

    window.showInformationMessage(`Converted ${currentItem.color} → ${newColor}`)
    this.highlightDocument(editor)
  }

  clearDecorations(editor: TextEditor) {
    clearAndDisposeDecorations(editor, this.colorDecorations)
  }

  dispose() {
    disposeDecorationMap(this.colorDecorations)
  }
}

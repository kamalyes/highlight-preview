import {
  HoverProvider, TextDocument, Position, CancellationToken, Hover, MarkdownString,
} from 'vscode'
import { HighlightStore } from '@/core/store'
import { ColorScanner } from './scanner'
import { ColorItem } from '@/core/types'
import { rgbToHex } from '@/utils'

export class ColorHoverProvider implements HoverProvider {
  private store: HighlightStore
  private scanner: ColorScanner

  constructor(store: HighlightStore) {
    this.store = store
    this.scanner = new ColorScanner()
  }

  provideHover(document: TextDocument, position: Position, _token: CancellationToken): Hover | undefined {
    const config = this.store.getConfig()
    if (!config.color.enabled) return undefined

    const items = this.scanner.scanDocument(document)
    const item = items.find((i: ColorItem) =>
      i.line === position.line && position.character >= i.column && position.character <= i.endColumn
    )

    if (!item) return undefined

    const md = new MarkdownString(undefined, true)
    md.isTrusted = true
    md.supportHtml = true

    const lines: string[] = []

    const conversions: string[] = []
    if (item.rgb) {
      const hex = rgbToHex(item.rgb.r, item.rgb.g, item.rgb.b, item.rgb.a)
      if (item.format !== 'hex' && item.format !== 'hexa') {
        conversions.push(`HEX: \`${hex}\``)
      }
      if (item.format !== 'rgb' && item.format !== 'rgba') {
        const hasAlpha = item.rgb.a !== undefined && item.rgb.a < 1
        conversions.push(hasAlpha
          ? `RGBA: \`rgba(${item.rgb.r}, ${item.rgb.g}, ${item.rgb.b}, ${item.rgb.a})\``
          : `RGB: \`rgb(${item.rgb.r}, ${item.rgb.g}, ${item.rgb.b})\``)
      }
    }
    if (item.hsl) {
      if (item.format !== 'hsl' && item.format !== 'hsla') {
        const hasAlpha = item.hsl.a !== undefined && item.hsl.a < 1
        conversions.push(hasAlpha
          ? `HSLA: \`hsla(${item.hsl.h}, ${item.hsl.s}%, ${item.hsl.l}%, ${item.hsl.a})\``
          : `HSL: \`hsl(${item.hsl.h}, ${item.hsl.s}%, ${item.hsl.l}%)\``)
      }
    }
    for (const c of conversions) {
      lines.push(`- ${c}`)
    }

    lines.push(`\n---\n`)
    lines.push(`[✏️ Open Color Picker](command:highlightPreview.color.pick?${encodeURIComponent(JSON.stringify([item]))})`)

    md.appendMarkdown(lines.join('\n'))

    return new Hover(md)
  }
}

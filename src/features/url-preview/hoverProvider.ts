import {
  HoverProvider, Hover, TextDocument, Position, CancellationToken,
  MarkdownString, workspace,
} from 'vscode'
import { URL_REGEX } from '@/core/constants'
import { findMatchAtPosition, scanLines, truncate, escapeMarkdown } from '@/utils'

export class UrlImageHoverProvider implements HoverProvider {
  async provideHover(document: TextDocument, position: Position, _token: CancellationToken): Promise<Hover | undefined> {
    const config = workspace.getConfiguration('highlightPreview')
    if (!config.get<boolean>('urlPreview.enabled', true)) return undefined

    const line = document.lineAt(position.line).text
    const maxSize = config.get<number>('urlPreview.maxSize', 400)

    const matches = scanLines(line, URL_REGEX)
    const m = findMatchAtPosition(matches, 0, position.character)

    if (m) {
      const url = m.match
      const contents = new MarkdownString()
      contents.isTrusted = true

      contents.appendMarkdown(`### 🖼️ Image Preview\n\n`)
      contents.appendMarkdown(`![${url}](${url}|width=${maxSize})\n\n`)
      contents.appendMarkdown(`**URL:** \`${truncate(url)}\`\n\n`)

      const isLocal = url.startsWith('file://') || !url.startsWith('http')
      if (!isLocal) {
        contents.appendMarkdown(`[🔗 Open in Browser](${url})`)
      }

      return new Hover(contents)
    }

    return this.checkLocalImagePath(document, position, line)
  }

  private checkLocalImagePath(document: TextDocument, position: Position, line: string): Hover | undefined {
    const pathRegex = /['"`]([^'"`]+\.(?:png|jpg|jpeg|gif|svg|webp|bmp|ico))['"`]/gi
    const matches = scanLines(line, pathRegex)

    for (const m of matches) {
      const start = m.column + 1
      const end = start + m.groups[0].length

      if (position.character >= start && position.character <= end) {
        const filePath = m.groups[0]
        const contents = new MarkdownString()
        contents.isTrusted = true

        const docDir = document.uri.fsPath.substring(0, document.uri.fsPath.lastIndexOf('/'))
        const fullPath = filePath.startsWith('/') ? filePath : `${docDir}/${filePath}`
        const fileUri = document.uri.with({ path: fullPath })

        contents.appendMarkdown(`### 🖼️ Image Preview\n\n`)
        contents.appendMarkdown(`![${filePath}](${fileUri}|width=400)\n\n`)
        contents.appendMarkdown(`**Path:** \`${filePath}\``)

        return new Hover(contents)
      }
    }

    return undefined
  }
}

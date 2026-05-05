import {
  window, TextEditor, TextEditorDecorationType, DecorationRenderOptions,
  DecorationOptions, Range, Position, OverviewRulerLane,
} from 'vscode'

export function createDecorationType(options: DecorationRenderOptions): TextEditorDecorationType {
  return window.createTextEditorDecorationType(options)
}

export function clearAndDisposeDecorations(
  editor: TextEditor,
  decorations: Map<string, TextEditorDecorationType>,
) {
  for (const [, decorationType] of decorations) {
    editor.setDecorations(decorationType, [])
    decorationType.dispose()
  }
  decorations.clear()
}

export function disposeDecorationMap(decorations: Map<string, TextEditorDecorationType>) {
  for (const [, decorationType] of decorations) {
    decorationType.dispose()
  }
  decorations.clear()
}

export function clearDecorationList(editor: TextEditor, decorations: TextEditorDecorationType[]) {
  for (const decorationType of decorations) {
    editor.setDecorations(decorationType, [])
  }
}

export function disposeDecorationList(decorations: TextEditorDecorationType[]) {
  for (const decorationType of decorations) {
    decorationType.dispose()
  }
}

export function toRange(line: number, startCol: number, endLine?: number, endCol?: number): Range {
  return new Range(new Position(line, startCol), new Position(endLine ?? line, endCol ?? startCol + 1))
}

export function toDecorationOption(line: number, startCol: number, endLine: number, endCol: number, hoverMessage?: string): DecorationOptions {
  const range = new Range(new Position(line, startCol), new Position(endLine, endCol))
  return hoverMessage ? { range, hoverMessage } : { range }
}

export function createKeywordDecorationMap(
  colors: Record<string, string>,
  fgColors: Record<string, string>,
  overviewRulerLane: number = OverviewRulerLane.Full,
): Map<string, TextEditorDecorationType> {
  const map = new Map<string, TextEditorDecorationType>()
  for (const [keyword, bgColor] of Object.entries(colors)) {
    const fgColor = fgColors[keyword] || '#000000'
    map.set(keyword, createDecorationType({
      backgroundColor: bgColor,
      color: fgColor,
      borderRadius: '3px',
      fontWeight: 'bold',
      overviewRulerColor: bgColor,
      overviewRulerLane,
    }))
  }
  return map
}

export function applyKeywordDecorations(
  editor: TextEditor,
  items: { keyword: string; line: number; column: number; endLine: number; endColumn: number; text?: string }[],
  decorationMap: Map<string, TextEditorDecorationType>,
) {
  const groups = new Map<string, DecorationOptions[]>()
  for (const item of items) {
    if (!groups.has(item.keyword)) groups.set(item.keyword, [])
    groups.get(item.keyword)!.push({
      range: new Range(new Position(item.line, item.column), new Position(item.endLine, item.endColumn)),
      hoverMessage: `**${item.keyword}**: ${item.text || '(no description)'}`,
    })
  }
  for (const [keyword, decorationType] of decorationMap) {
    editor.setDecorations(decorationType, groups.get(keyword) || [])
  }
}

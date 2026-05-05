import {
  window, TextEditor, DecorationOptions, Range, Position,
  TextEditorDecorationType, ThemeColor, TextEdit, WorkspaceEdit, workspace, OverviewRulerLane,
} from 'vscode'
import { HighlightStore } from '@/core/store'
import { SymbolMatcher } from './matcher'
import { SymbolPair, SymbolIssue } from '@/core/types'
import { createDecorationType, clearDecorationList, disposeDecorationList } from '@/utils'

const BRACKET_COLORS: Record<string, { border: string; bg: string; ghost: string }> = {
  '(': { border: '#ffd700aa', bg: '#ffd70015', ghost: '#ffd70066' },
  ')': { border: '#ffd700aa', bg: '#ffd70015', ghost: '#ffd70066' },
  '[': { border: '#4fc3f7aa', bg: '#4fc3f715', ghost: '#4fc3f766' },
  ']': { border: '#4fc3f7aa', bg: '#4fc3f715', ghost: '#4fc3f766' },
  '{': { border: '#66bb6aaa', bg: '#66bb6a15', ghost: '#66bb6a66' },
  '}': { border: '#66bb6aaa', bg: '#66bb6a15', ghost: '#66bb6a66' },
  '<': { border: '#ce93d8aa', bg: '#ce93d815', ghost: '#ce93d866' },
  '>': { border: '#ce93d8aa', bg: '#ce93d815', ghost: '#ce93d866' },
}

const DEFAULT_BRACKET_COLOR = { border: '#ffd700aa', bg: '#ffd70015', ghost: '#ffd70066' }

function getBracketColor(symbol: string) {
  return BRACKET_COLORS[symbol] || DEFAULT_BRACKET_COLOR
}

export class SymbolHighlighter {
  private store: HighlightStore
  private currentPairDecorations: Map<string, TextEditorDecorationType> = new Map()
  private unmatchedOpenDecoration: TextEditorDecorationType
  private unmatchedCloseDecoration: TextEditorDecorationType
  private ghostBracketDecoration: TextEditorDecorationType

  constructor(store: HighlightStore) {
    this.store = store

    this.unmatchedOpenDecoration = createDecorationType({
      borderWidth: '0 0 2px 0',
      borderStyle: 'dashed',
      borderColor: new ThemeColor('editorWarning.foreground'),
      overviewRulerColor: new ThemeColor('editorWarning.foreground'),
      overviewRulerLane: OverviewRulerLane.Full,
      minimap: {
        color: new ThemeColor('editorWarning.foreground'),
        position: 'inline' as any,
      },
    } as any)

    this.unmatchedCloseDecoration = createDecorationType({
      borderWidth: '0 0 2px 0',
      borderStyle: 'wavy',
      borderColor: new ThemeColor('editorError.foreground'),
      backgroundColor: '#ff444418',
      overviewRulerColor: new ThemeColor('editorError.foreground'),
      overviewRulerLane: OverviewRulerLane.Full,
      minimap: {
        color: new ThemeColor('editorError.foreground'),
        position: 'inline' as any,
      },
    } as any)

    this.ghostBracketDecoration = createDecorationType({
      after: {
        color: '#ff980088',
        fontStyle: 'italic',
      },
    })

    this.initCurrentPairDecorations()
  }

  private initCurrentPairDecorations() {
    const symbols = ['(', ')', '[', ']', '{', '}']
    for (const s of symbols) {
      const c = getBracketColor(s)
      this.currentPairDecorations.set(s, createDecorationType({
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: c.border,
        backgroundColor: c.bg,
      }))
    }
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.symbol.enabled) return

    const text = editor.document.getText()
    const matcher = new SymbolMatcher(editor.document.languageId)
    const pairs = matcher.findMatchingPairs(text)
    const issues = matcher.findIssues(text, editor.document.uri.fsPath)

    this.store.setSymbolIssues(issues)

    this.applyUnmatchedDecorations(editor, issues)
    this.applyGhostBrackets(editor, issues)
    this.highlightCurrentPair(editor, pairs)
  }

  private applyUnmatchedDecorations(editor: TextEditor, issues: SymbolIssue[]) {
    const openOptions: DecorationOptions[] = []
    const closeOptions: DecorationOptions[] = []

    for (const issue of issues) {
      const range = new Range(issue.line, issue.column, issue.line, issue.column + 1)
      const hover = issue.type === 'unmatched-open'
        ? `⚠️ Missing **${issue.expected}** to close **${issue.symbol}**`
        : `⚠️ Unmatched **${issue.symbol}**${issue.expected ? `, should follow **${issue.expected}**` : ''}`

      if (issue.type === 'unmatched-open') {
        openOptions.push({ range, hoverMessage: hover })
      } else {
        closeOptions.push({ range, hoverMessage: hover })
      }
    }

    editor.setDecorations(this.unmatchedOpenDecoration, openOptions)
    editor.setDecorations(this.unmatchedCloseDecoration, closeOptions)
  }

  private applyGhostBrackets(editor: TextEditor, issues: SymbolIssue[]) {
    const ghostOptions: DecorationOptions[] = []

    for (const issue of issues) {
      if (issue.type === 'unmatched-open' && issue.expected) {
        const line = editor.document.lineAt(issue.line)
        const range = new Range(issue.line, line.range.end.character, issue.line, line.range.end.character)
        const c = getBracketColor(issue.symbol)
        ghostOptions.push({
          range,
          hoverMessage: `💡 Expected **${issue.expected}** here`,
          renderOptions: {
            after: {
              contentText: issue.expected,
              color: c.ghost,
              fontStyle: 'italic',
            },
          },
        })
      }
    }

    editor.setDecorations(this.ghostBracketDecoration, ghostOptions)
  }

  private highlightCurrentPair(editor: TextEditor, pairs: SymbolPair[]) {
    for (const [, decoration] of this.currentPairDecorations) {
      editor.setDecorations(decoration, [])
    }

    const position = editor.selection.active
    const offset = editor.document.offsetAt(position)

    const currentPair = pairs.find(p => {
      const openOffset = editor.document.offsetAt(new Position(p.openLine, p.openCol))
      const closeOffset = editor.document.offsetAt(new Position(p.closeLine, p.closeCol))
      return (offset >= openOffset && offset <= openOffset + 1)
        || (offset >= closeOffset && offset <= closeOffset + 1)
    })

    if (!currentPair) return

    const openDec = this.currentPairDecorations.get(currentPair.open)
    const closeDec = this.currentPairDecorations.get(currentPair.close)
    if (!openDec || !closeDec) return

    const openRange = new Range(
      new Position(currentPair.openLine, currentPair.openCol),
      new Position(currentPair.openLine, currentPair.openCol + 1),
    )
    const closeRange = new Range(
      new Position(currentPair.closeLine, currentPair.closeCol),
      new Position(currentPair.closeLine, currentPair.closeCol + 1),
    )

    const hoverOpen = `Matches **${currentPair.close}** at L${currentPair.closeLine + 1}`
    const hoverClose = `Matches **${currentPair.open}** at L${currentPair.openLine + 1}`

    editor.setDecorations(openDec, [{ range: openRange, hoverMessage: hoverOpen }])
    editor.setDecorations(closeDec, [{ range: closeRange, hoverMessage: hoverClose }])
  }

  async fixCurrentSymbol(editor: TextEditor) {
    const text = editor.document.getText()
    const matcher = new SymbolMatcher(editor.document.languageId)
    const issues = matcher.findIssues(text, editor.document.uri.fsPath)
    const position = editor.selection.active

    const currentIssue = issues.find(i => i.line === position.line && i.column === position.character)
    if (!currentIssue) {
      window.showInformationMessage('No symbol issue at cursor position')
      return
    }

    if (currentIssue.type === 'unmatched-open' && currentIssue.expected) {
      const line = editor.document.lineAt(currentIssue.line)
      await editor.edit(editBuilder => {
        editBuilder.insert(line.range.end, currentIssue.expected!)
      })
      window.showInformationMessage(`Added closing '${currentIssue.expected}' at line ${currentIssue.line + 1}`)
    } else if (currentIssue.type === 'unmatched-close') {
      const range = new Range(
        new Position(currentIssue.line, currentIssue.column),
        new Position(currentIssue.line, currentIssue.column + 1),
      )
      await editor.edit(editBuilder => {
        editBuilder.delete(range)
      })
      window.showInformationMessage(`Removed unmatched '${currentIssue.symbol}' at line ${currentIssue.line + 1}`)
    }

    this.highlightDocument(editor)
  }

  async fixAllSymbols(editor: TextEditor) {
    const text = editor.document.getText()
    const matcher = new SymbolMatcher(editor.document.languageId)
    const issues = matcher.findIssues(text, editor.document.uri.fsPath)

    if (issues.length === 0) {
      window.showInformationMessage('No symbol issues found')
      return
    }

    const edits: TextEdit[] = []
    for (const issue of [...issues].reverse()) {
      if (issue.type === 'unmatched-close') {
        edits.push(TextEdit.delete(new Range(
          new Position(issue.line, issue.column),
          new Position(issue.line, issue.column + 1),
        )))
      } else if (issue.type === 'unmatched-open' && issue.expected) {
        const line = editor.document.lineAt(issue.line)
        edits.push(TextEdit.insert(line.range.end, issue.expected))
      }
    }

    const workspaceEdit = new WorkspaceEdit()
    for (const edit of edits) {
      workspaceEdit.replace(editor.document.uri, edit.range, edit.newText)
    }
    await workspace.applyEdit(workspaceEdit)

    window.showInformationMessage(`Fixed ${issues.length} symbol issues`)
    this.highlightDocument(editor)
  }

  clearDecorations(editor: TextEditor) {
    clearDecorationList(editor, [
      this.unmatchedOpenDecoration,
      this.unmatchedCloseDecoration,
      this.ghostBracketDecoration,
      ...this.currentPairDecorations.values(),
    ])
  }

  dispose() {
    disposeDecorationList([
      this.unmatchedOpenDecoration,
      this.unmatchedCloseDecoration,
      this.ghostBracketDecoration,
      ...this.currentPairDecorations.values(),
    ])
    this.currentPairDecorations.clear()
  }
}

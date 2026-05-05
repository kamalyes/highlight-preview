import { TextEditor, TextEditorDecorationType, Range, Position, OverviewRulerLane } from 'vscode'
import { HighlightStore } from '@/core/store'
import { createDecorationType, disposeDecorationList } from '@/utils'

const SECRET_PATTERNS = [
  { pattern: /(['"`])(?:sk|sk-)[a-zA-Z0-9]{20,}\1/g, label: 'OpenAI API Key' },
  { pattern: /(['"`])(?:AKIA|ASIA)[A-Z0-9]{16}\1/g, label: 'AWS Access Key' },
  { pattern: /(['"`])[A-Za-z0-9/+=]{40}\1/g, label: 'AWS Secret Key' },
  { pattern: /(['"`])ghp_[A-Za-z0-9]{36}\1/g, label: 'GitHub Token' },
  { pattern: /(['"`])gho_[A-Za-z0-9]{36}\1/g, label: 'GitHub OAuth' },
  { pattern: /(['"`])ghu_[A-Za-z0-9]{36}\1/g, label: 'GitHub User Token' },
  { pattern: /(['"`])ghs_[A-Za-z0-9]{36}\1/g, label: 'GitHub App Token' },
  { pattern: /(['"`])glpat-[A-Za-z0-9\-]{20,}\1/g, label: 'GitLab Token' },
  { pattern: /(['"`])xox[bpsa]-[A-Za-z0-9\-]{10,}\1/g, label: 'Slack Token' },
  { pattern: /(['"`])hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+\1/g, label: 'Slack Webhook' },
  { pattern: /(?:password|passwd|pwd)\s*[:=]\s*(['"`])[^\s'"`]{6,}\1/gi, label: 'Password' },
  { pattern: /(?:secret|token|api[_-]?key|access[_-]?key|private[_-]?key)\s*[:=]\s*(['"`])[^\s'"`]{8,}\1/gi, label: 'Credential' },
  { pattern: /(['"`])eyJ[A-Za-z0-9_-]*\.eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\1/g, label: 'JWT' },
  { pattern: /(['"`])AIza[A-Za-z0-9_\\-]{35}\1/g, label: 'Google API Key' },
  { pattern: /(['"`])eyJ[A-Za-z0-9_\\-]{100,}\1/g, label: 'Base64 Token' },
]

export class SecretDetectionHighlighter {
  private store: HighlightStore
  private decorationType: TextEditorDecorationType
  private decorations: TextEditorDecorationType[] = []

  constructor(store: HighlightStore) {
    this.store = store
    this.decorationType = createDecorationType({
      backgroundColor: 'rgba(244, 67, 54, 0.12)',
      border: '1px dashed rgba(244, 67, 54, 0.5)',
      overviewRulerColor: 'rgba(244, 67, 54, 0.8)',
      overviewRulerLane: OverviewRulerLane.Full,
      after: {
        contentText: ' 🔑',
        margin: '0 0 0 4px',
      },
    })
    this.decorations.push(this.decorationType)
  }

  highlightDocument(editor: TextEditor) {
    const config = this.store.getConfig()
    if (!config.secretDetection?.enabled) return

    const text = editor.document.getText()
    const lines = text.split('\n')
    const ranges: Range[] = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()
      if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('*') || trimmed.startsWith('<!--')) continue

      for (const { pattern } of SECRET_PATTERNS) {
        const regex = new RegExp(pattern.source, pattern.flags)
        let m: RegExpExecArray | null
        while ((m = regex.exec(line)) !== null) {
          ranges.push(new Range(
            new Position(i, m.index),
            new Position(i, m.index + m[0].length),
          ))
        }
      }
    }

    editor.setDecorations(this.decorationType, ranges)
  }

  clearDecorations(editor: TextEditor) {
    editor.setDecorations(this.decorationType, [])
  }

  dispose() {
    disposeDecorationList(this.decorations)
    this.decorations = []
  }
}

import {
  HoverProvider, Hover, TextDocument, Position, CancellationToken,
  MarkdownString, workspace,
} from 'vscode'
import { REGEX_LITERAL_REGEX } from '@/core/constants'
import { scanLines, findMatchAtPosition, escapeMarkdown } from '@/utils'

export class RegexHoverProvider implements HoverProvider {
  async provideHover(document: TextDocument, position: Position, _token: CancellationToken): Promise<Hover | undefined> {
    const config = workspace.getConfiguration('highlightPreview')
    if (!config.get<boolean>('regex.enabled', true)) return undefined

    const supportedLangs = ['javascript', 'typescript', 'javascriptreact', 'typescriptreact', 'python', 'go', 'java', 'rust', 'ruby', 'php']
    if (!supportedLangs.includes(document.languageId)) return undefined

    const line = document.lineAt(position.line).text
    const matches = scanLines(line, REGEX_LITERAL_REGEX)
    const m = findMatchAtPosition(matches, 0, position.character)

    if (!m) return undefined

    const fullMatch = m.match
    const lastSlash = fullMatch.lastIndexOf('/')
    const pattern = fullMatch.substring(1, lastSlash)
    const flags = fullMatch.substring(lastSlash + 1)

    const contents = new MarkdownString()
    contents.isTrusted = true

    contents.appendMarkdown(`### 🔍 Regex Preview\n\n`)
    contents.appendMarkdown(`**Pattern:** \`${escapeMarkdown(pattern)}\`\n\n`)
    contents.appendMarkdown(`**Flags:** \`${flags || 'none'}\`\n\n`)

    const flagExplanations = this.explainFlags(flags)
    if (flagExplanations.length > 0) {
      contents.appendMarkdown(`**Flag meanings:**\n`)
      for (const exp of flagExplanations) {
        contents.appendMarkdown(`- \`${exp.flag}\` - ${exp.description}\n`)
      }
      contents.appendMarkdown('\n')
    }

    try {
      new RegExp(pattern, flags)
      contents.appendMarkdown(`✅ **Valid regex**\n\n`)

      const testResults = this.testRegex(pattern, flags)
      if (testResults.length > 0) {
        contents.appendMarkdown(`**Common test matches:**\n`)
        for (const result of testResults) {
          contents.appendMarkdown(`- \`${result.input}\` → ${result.matches ? '✅ matches' : '❌ no match'}\n`)
        }
      }
    } catch (e: any) {
      contents.appendMarkdown(`❌ **Invalid regex:** ${e.message}\n\n`)
    }

    return new Hover(contents)
  }

  private explainFlags(flags: string): { flag: string; description: string }[] {
    const flagMap: Record<string, string> = {
      g: 'Global - find all matches',
      i: 'Case insensitive',
      m: 'Multiline - ^ and $ match line boundaries',
      s: 'Dotall - . matches newlines',
      u: 'Unicode',
      y: 'Sticky - match from lastIndex',
    }
    return [...flags].filter(ch => flagMap[ch]).map(ch => ({ flag: ch, description: flagMap[ch] }))
  }

  private testRegex(pattern: string, flags: string): { input: string; matches: boolean }[] {
    const testInputs = ['hello', 'test', '123', 'abc', 'foo@bar.com', '2024-01-01', 'https://example.com']
    try {
      const regex = new RegExp(pattern, flags)
      return testInputs.map(input => ({ input, matches: regex.test(input) }))
    } catch {
      return []
    }
  }
}

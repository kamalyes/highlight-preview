import { TextDocument, workspace } from 'vscode'

export interface LineMatch {
  line: number
  column: number
  endColumn: number
  match: string
  groups: string[]
}

export function scanLines(text: string, regex: RegExp): LineMatch[] {
  const results: LineMatch[] = []
  const lines = text.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let m: RegExpExecArray | null
    const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g')

    while ((m = re.exec(line)) !== null) {
      results.push({
        line: i,
        column: m.index,
        endColumn: m.index + m[0].length,
        match: m[0],
        groups: m.slice(1),
      })
    }
  }

  return results
}

export function scanDocumentLines(document: TextDocument, regex: RegExp): LineMatch[] {
  return scanLines(document.getText(), regex)
}

export function isPositionInMatch(line: number, character: number, match: LineMatch): boolean {
  return line === match.line && character >= match.column && character <= match.endColumn
}

export function findMatchAtPosition(matches: LineMatch[], line: number, character: number): LineMatch | undefined {
  return matches.find(m => isPositionInMatch(line, character, m))
}

export async function scanWorkspaceFiles(
  regex: RegExp,
  exclude: string = '**/node_modules/**',
  maxFiles: number = 5000,
): Promise<Map<string, LineMatch[]>> {
  const results = new Map<string, LineMatch[]>()
  const files = await workspace.findFiles('**/*.*', exclude, maxFiles)

  for (const file of files) {
    try {
      const doc = await workspace.openTextDocument(file)
      const matches = scanDocumentLines(doc, regex)
      if (matches.length > 0) {
        results.set(doc.uri.fsPath, matches)
      }
    } catch {
      // skip binary or unreadable files
    }
  }

  return results
}

export function escapeMarkdown(text: string): string {
  return text.replace(/[`*|\\]/g, '\\$&')
}

export function truncate(text: string, maxLength: number = 60): string {
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text
}

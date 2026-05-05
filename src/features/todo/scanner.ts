import { TextDocument, workspace } from 'vscode'
import { TodoItem } from '@/core/types'
import { TODO_DEFAULT_KEYWORDS } from '@/core/constants'

const COMMENT_START = /(?:^|\s)(\/\/|#|\/\*|\*|<!--|;|--)\s*/

function extractTodoFromLine(lineText: string, line: number, keywords: string[]): TodoItem | null {
  const commentMatch = lineText.match(COMMENT_START)
  if (!commentMatch) return null

  const commentStart = commentMatch.index! + commentMatch[0].length
  const afterComment = lineText.substring(commentStart)

  const keywordPattern = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const todoRegex = new RegExp(`^(${keywordPattern})\\b(?=[\\s:]|$)[:\\s]?(.*)`, 'i')
  const todoMatch = afterComment.match(todoRegex)

  if (!todoMatch) return null

  const matchedKeyword = todoMatch[1].toUpperCase()
  const todoText = todoMatch[2] ? todoMatch[2].trim() : ''
  const keywordStart = commentStart + todoMatch.index!

  return {
    keyword: matchedKeyword,
    text: todoText,
    file: '',
    line,
    column: keywordStart,
    endLine: line,
    endColumn: keywordStart + todoMatch[1].length,
  }
}

export class TodoScanner {
  scanDocument(document: TextDocument): TodoItem[] {
    const config = workspace.getConfiguration('highlightPreview')
    const keywords = config.get<string[]>('todo.keywords', TODO_DEFAULT_KEYWORDS)
    const text = document.getText()
    const items: TodoItem[] = []
    const lines = text.split('\n')

    for (let i = 0; i < lines.length; i++) {
      const item = extractTodoFromLine(lines[i], i, keywords)
      if (item) {
        item.file = document.uri.fsPath
        items.push(item)
      }
    }

    return items
  }

  async scanWorkspace(rootPath: string): Promise<TodoItem[]> {
    const config = workspace.getConfiguration('highlightPreview')
    const keywords = config.get<string[]>('todo.keywords', TODO_DEFAULT_KEYWORDS)
    const items: TodoItem[] = []

    const files = await workspace.findFiles('**/*.*', '**/node_modules/**', 5000)
    for (const file of files) {
      try {
        const doc = await workspace.openTextDocument(file)
        const fileItems = this.scanDocument(doc)
        items.push(...fileItems)
      } catch {
        // skip binary or unreadable files
      }
    }

    return items
  }
}

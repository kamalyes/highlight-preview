import { SymbolPair, SymbolIssue } from '@/core/types'
import { SYMBOL_PAIRS } from '@/core/constants'

interface LanguageConfig {
  lineComment: string[]
  blockComment: [string, string]
  stringDelimiters: string[]
  bracketPairs: [string, string][]
}

interface BracketEvent {
  type: 'open' | 'close'
  symbol: string
  pairIndex: number
  line: number
  col: number
}

const LANGUAGE_CONFIGS: Record<string, LanguageConfig> = {
  go: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', '`', "'"], bracketPairs: SYMBOL_PAIRS },
  java: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: SYMBOL_PAIRS },
  python: { lineComment: ['#'], blockComment: ['"""', '"""'], stringDelimiters: ['"', "'", '"""', "'''"], bracketPairs: [['(', ')'], ['[', ']'], ['{', '}']] },
  javascript: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'", '`'], bracketPairs: SYMBOL_PAIRS },
  typescript: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'", '`'], bracketPairs: SYMBOL_PAIRS },
  typescriptreact: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'", '`'], bracketPairs: SYMBOL_PAIRS },
  javascriptreact: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'", '`'], bracketPairs: SYMBOL_PAIRS },
  html: { lineComment: [], blockComment: ['<!--', '-->'], stringDelimiters: ['"', "'"], bracketPairs: [['(', ')'], ['[', ']'], ['{', '}'], ['<', '>']] },
  css: { lineComment: [], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: [['(', ')'], ['[', ']'], ['{', '}']] },
  scss: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: [['(', ')'], ['[', ']'], ['{', '}']] },
  less: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: [['(', ')'], ['[', ']'], ['{', '}']] },
  vue: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'", '`'], bracketPairs: SYMBOL_PAIRS },
  json: { lineComment: [], blockComment: ['', ''], stringDelimiters: ['"'], bracketPairs: [['{', '}'], ['[', ']']] },
  jsonc: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"'], bracketPairs: [['{', '}'], ['[', ']']] },
  rust: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: SYMBOL_PAIRS },
  c: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: SYMBOL_PAIRS },
  cpp: { lineComment: ['//'], blockComment: ['/*', '*/'], stringDelimiters: ['"', "'"], bracketPairs: SYMBOL_PAIRS },
}

export class SymbolMatcher {
  private config: LanguageConfig

  constructor(languageId: string) {
    this.config = LANGUAGE_CONFIGS[languageId] || LANGUAGE_CONFIGS['javascript']
  }

  private scanBracketEvents(text: string): BracketEvent[] {
    const events: BracketEvent[] = []
    const lines = text.split('\n')
    let inBlockComment = false
    const templateDepthStack: number[] = []

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx]
      let inString: string | null = null
      let inRegex = false
      let escapeNext = false
      let lastSignificantChar = ''
      let colIdx = 0

      while (colIdx < line.length) {
        const ch = line[colIdx]
        const rest = line.substring(colIdx)

        if (escapeNext) { escapeNext = false; colIdx++; continue }
        if (ch === '\\' && (inString || inRegex)) { escapeNext = true; colIdx++; continue }

        if (inBlockComment) {
          const blockEnd = this.config.blockComment[1]
          if (blockEnd && rest.startsWith(blockEnd)) {
            inBlockComment = false
            colIdx += blockEnd.length
            continue
          }
          colIdx++
          continue
        }

        if (inRegex) {
          if (ch === '/') {
            inRegex = false
            colIdx++
            while (colIdx < line.length && /[gimsuy]/.test(line[colIdx])) { colIdx++ }
            lastSignificantChar = '/'
          } else {
            colIdx++
          }
          continue
        }

        if (inString && inString !== '`') {
          if (ch === inString) { inString = null; lastSignificantChar = ch }
          colIdx++
          continue
        }

        if (inString === '`') {
          if (ch === '`') {
            inString = null
            lastSignificantChar = '`'
            colIdx++
            continue
          }
          if (ch === '$' && colIdx + 1 < line.length && line[colIdx + 1] === '{') {
            templateDepthStack.push(0)
            events.push({ type: 'open', symbol: '{', pairIndex: this.findPairIndex('{'), line: lineIdx, col: colIdx + 1 })
            inString = null
            colIdx += 2
            continue
          }
          colIdx++
          continue
        }

        if (ch === '/' && colIdx + 1 < line.length && line[colIdx + 1] !== '/') {
          if (this.isRegexStart(lastSignificantChar, line, colIdx)) {
            inRegex = true
            colIdx++
            continue
          }
        }

        for (const startComment of this.config.lineComment) {
          if (startComment && rest.startsWith(startComment)) {
            colIdx = line.length
            break
          }
        }
        if (colIdx >= line.length) continue

        const blockStart = this.config.blockComment[0]
        if (blockStart && rest.startsWith(blockStart)) {
          inBlockComment = true
          colIdx += blockStart.length
          continue
        }

        for (const delim of this.config.stringDelimiters) {
          if (ch === delim[0] && rest.startsWith(delim)) {
            inString = delim
            colIdx += delim.length
            break
          }
        }
        if (inString) { lastSignificantChar = ch; continue }

        let bracketMatched = false
        for (let pi = 0; pi < this.config.bracketPairs.length; pi++) {
          const [open, close] = this.config.bracketPairs[pi]
          if (ch === open) {
            events.push({ type: 'open', symbol: open, pairIndex: pi, line: lineIdx, col: colIdx })
            if (templateDepthStack.length > 0 && open === '{') {
              templateDepthStack[templateDepthStack.length - 1]++
            }
            bracketMatched = true
            break
          }
          if (ch === close) {
            if (templateDepthStack.length > 0 && close === '}') {
              templateDepthStack[templateDepthStack.length - 1]--
              if (templateDepthStack[templateDepthStack.length - 1] < 0) {
                templateDepthStack.pop()
                events.push({ type: 'close', symbol: close, pairIndex: pi, line: lineIdx, col: colIdx })
                inString = '`'
                bracketMatched = true
                colIdx++
                break
              }
            }
            events.push({ type: 'close', symbol: close, pairIndex: pi, line: lineIdx, col: colIdx })
            bracketMatched = true
            break
          }
        }

        if (bracketMatched) {
          lastSignificantChar = ch
        } else if (/\S/.test(ch)) {
          lastSignificantChar = ch
        }

        colIdx++
      }
    }

    return events
  }

  private findPairIndex(symbol: string): number {
    for (let i = 0; i < this.config.bracketPairs.length; i++) {
      if (this.config.bracketPairs[i][0] === symbol) return i
    }
    return 0
  }

  private isRegexStart(lastChar: string, line: string, colIdx: number): boolean {
    if (lastChar === '' || ',([!&|?:;{}>+-~^%'.includes(lastChar)) return true
    if (lastChar === '=') {
      const before = line.substring(0, colIdx).trimEnd()
      if (before.endsWith('==') || before.endsWith('!=') || before.endsWith('===') || before.endsWith('!==')) return true
      if (before.endsWith('=>')) return true
      return false
    }
    const keywords = ['return', 'typeof', 'instanceof', 'in', 'of', 'delete', 'void', 'throw', 'new', 'case', 'yield', 'await']
    const before = line.substring(0, colIdx).trimEnd()
    for (const kw of keywords) {
      if (before.endsWith(kw)) return true
    }
    return false
  }

  findMatchingPairs(text: string): SymbolPair[] {
    const pairs: SymbolPair[] = []
    const events = this.scanBracketEvents(text)
    const stack: BracketEvent[] = []

    for (const event of events) {
      if (event.type === 'open') {
        stack.push(event)
      } else if (event.type === 'close') {
        let matchIdx = -1
        for (let si = stack.length - 1; si >= 0; si--) {
          if (stack[si].pairIndex === event.pairIndex) { matchIdx = si; break }
        }
        if (matchIdx >= 0) {
          const open = stack[matchIdx]
          pairs.push({
            open: open.symbol,
            close: event.symbol,
            openLine: open.line,
            openCol: open.col,
            closeLine: event.line,
            closeCol: event.col,
          })
          stack.splice(matchIdx, 1)
        }
      }
    }

    return pairs
  }

  findIssues(text: string, filePath: string): SymbolIssue[] {
    const issues: SymbolIssue[] = []
    const events = this.scanBracketEvents(text)
    const stack: BracketEvent[] = []

    for (const event of events) {
      if (event.type === 'open') {
        stack.push(event)
      } else if (event.type === 'close') {
        let matchIdx = -1
        for (let si = stack.length - 1; si >= 0; si--) {
          if (stack[si].pairIndex === event.pairIndex) { matchIdx = si; break }
        }
        if (matchIdx < 0) {
          const pair = this.config.bracketPairs[event.pairIndex]
          issues.push({
            type: 'unmatched-close',
            symbol: event.symbol,
            expected: pair[0],
            file: filePath,
            line: event.line,
            column: event.col,
          })
        } else {
          stack.splice(matchIdx, 1)
        }
      }
    }

    for (const item of stack) {
      const pair = this.config.bracketPairs[item.pairIndex]
      issues.push({
        type: 'unmatched-open',
        symbol: item.symbol,
        expected: pair[1],
        file: filePath,
        line: item.line,
        column: item.col,
      })
    }

    return issues
  }

  static getSupportedLanguages(): string[] {
    return Object.keys(LANGUAGE_CONFIGS)
  }
}

export interface TodoItem {
  keyword: string
  text: string
  file: string
  line: number
  column: number
  endLine: number
  endColumn: number
}

export interface ColorItem {
  color: string
  format: ColorFormat
  file: string
  line: number
  column: number
  endColumn: number
  rgb?: { r: number; g: number; b: number; a?: number }
  hsl?: { h: number; s: number; l: number; a?: number }
}

export type ColorFormat = 'hex' | 'hexa' | 'rgb' | 'rgba' | 'hsl' | 'hsla' | 'named'

export interface SymbolIssue {
  type: 'unmatched-open' | 'unmatched-close' | 'mismatched'
  symbol: string
  expected?: string
  file: string
  line: number
  column: number
}

export interface SymbolPair {
  open: string
  close: string
  openLine: number
  openCol: number
  closeLine: number
  closeCol: number
}

export interface UrlImageItem {
  url: string
  file: string
  line: number
  column: number
}

export interface RegexItem {
  pattern: string
  flags: string
  file: string
  line: number
  column: number
  isValid: boolean
  error?: string
}

export interface LogLevelItem {
  level: 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL'
  text: string
  file: string
  line: number
  column: number
}

export interface HighlightConfig {
  todo: {
    enabled: boolean
    keywords: string[]
    colors: Record<string, string>
  }
  symbol: {
    enabled: boolean
    highlightUnmatched: boolean
  }
  color: {
    enabled: boolean
    showBox: boolean
    boxSize: number
  }
  urlPreview: {
    enabled: boolean
    maxSize: number
  }
  regex: {
    enabled: boolean
  }
  logLevel: {
    enabled: boolean
  }
  scrollbar: {
    enhanced: boolean
    width: number
  }
  minimap: {
    size: 'proportional' | 'fill'
  }
  trailingWhitespace: {
    enabled: boolean
  }
  debugStatement: {
    enabled: boolean
  }
  secretDetection: {
    enabled: boolean
  }
}

export type TreeNodeType = 'todoGroup' | 'todoItem' | 'colorGroup' | 'colorItem' | 'symbolGroup' | 'symbolItem'

export interface TreeNode {
  type: TreeNodeType
  label: string
  description?: string
  tooltip?: string
  children?: TreeNode[]
  command?: { command: string; title: string; arguments?: any[] }
  iconPath?: string
  contextValue?: string
}

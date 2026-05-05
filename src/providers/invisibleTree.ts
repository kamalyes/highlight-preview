import { TreeDataProvider, TreeItem, TreeItemCollapsibleState, EventEmitter, Event, window, Range, Position, workspace } from 'vscode'
import { HighlightStore } from '@/core/store'

const INVISIBLE_CHARS: { code: number; name: string }[] = [
  { code: 0x200B, name: 'Zero-Width Space' },
  { code: 0x200C, name: 'Zero-Width Non-Joiner' },
  { code: 0x200D, name: 'Zero-Width Joiner' },
  { code: 0xFEFF, name: 'BOM' },
  { code: 0x00A0, name: 'Non-Breaking Space' },
  { code: 0x00AD, name: 'Soft Hyphen' },
  { code: 0x200E, name: 'Left-to-Right Mark' },
  { code: 0x200F, name: 'Right-to-Left Mark' },
  { code: 0x202A, name: 'LTR Embedding' },
  { code: 0x202B, name: 'RTL Embedding' },
  { code: 0x202C, name: 'Pop Directional' },
  { code: 0x202D, name: 'LTR Override' },
  { code: 0x202E, name: 'RTL Override' },
  { code: 0x2060, name: 'Word Joiner' },
  { code: 0x2061, name: 'Function Application' },
  { code: 0x2062, name: 'Invisible Times' },
  { code: 0x2063, name: 'Invisible Separator' },
  { code: 0x2064, name: 'Invisible Plus' },
  { code: 0x180E, name: 'Mongolian Vowel Sep' },
]

const INVISIBLE_MAP = new Map(INVISIBLE_CHARS.map(c => [c.code, c.name]))

export interface InvisibleCharItem {
  line: number
  col: number
  charCode: number
  name: string
}

type TreeNode = InvisibleGroup | InvisibleLeaf

class InvisibleGroup extends TreeItem {
  constructor(public readonly name: string, public readonly items: InvisibleLeaf[]) {
    super(name, TreeItemCollapsibleState.Expanded)
    this.iconPath = undefined
    this.description = `${items.length}`
  }
}

class InvisibleLeaf extends TreeItem {
  constructor(public readonly item: InvisibleCharItem) {
    super(`L${item.line + 1}:C${item.col + 1} — U+${item.charCode.toString(16).toUpperCase().padStart(4, '0')}`, TreeItemCollapsibleState.None)
    this.description = item.name
    this.iconPath = undefined
    this.command = {
      command: 'highlightPreview.invisible.goto',
      title: 'Go to Invisible Char',
      arguments: [item],
    }
  }
}

export class InvisibleTreeProvider implements TreeDataProvider<TreeNode> {
  private _onDidChangeTreeData = new EventEmitter<TreeNode | null>()
  readonly onDidChangeTreeData: Event<TreeNode | null> = this._onDidChangeTreeData.event
  private store: HighlightStore
  private items: InvisibleCharItem[] = []

  constructor(store: HighlightStore) {
    this.store = store
  }

  refresh() {
    this.scanCurrentFile()
    this._onDidChangeTreeData.fire(null)
  }

  private scanCurrentFile() {
    this.items = []
    const editor = window.activeTextEditor
    if (!editor) return

    const config = this.store.getConfig()
    if (!config.trailingWhitespace?.enabled) return

    const text = editor.document.getText()
    const lines = text.split('\n')

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      for (let c = 0; c < line.length; c++) {
        const code = line.charCodeAt(c)
        if (INVISIBLE_MAP.has(code)) {
          this.items.push({
            line: i,
            col: c,
            charCode: code,
            name: INVISIBLE_MAP.get(code)!,
          })
        } else if (code <= 0x001F || code === 0x007F) {
          this.items.push({
            line: i,
            col: c,
            charCode: code,
            name: 'Control Character',
          })
        }
      }
    }
  }

  getTreeItem(element: TreeNode): TreeItem {
    return element
  }

  getChildren(element?: TreeNode): TreeNode[] {
    if (!element) {
      if (this.items.length === 0) {
        return []
      }
      const groups = new Map<string, InvisibleLeaf[]>()
      for (const item of this.items) {
        const key = item.name
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key)!.push(new InvisibleLeaf(item))
      }
      return Array.from(groups.entries())
        .sort(([, a], [, b]) => b.length - a.length)
        .map(([name, items]) => new InvisibleGroup(name, items))
    }
    if (element instanceof InvisibleGroup) {
      return element.items
    }
    return []
  }

  getItems(): InvisibleCharItem[] {
    return this.items
  }

  async removeItem(item: InvisibleCharItem) {
    const editor = window.activeTextEditor
    if (!editor) return
    const range = new Range(new Position(item.line, item.col), new Position(item.line, item.col + 1))
    const success = await editor.edit(editBuilder => {
      editBuilder.delete(range)
    })
    if (success) {
      this.refresh()
    }
  }

  async removeAll() {
    const editor = window.activeTextEditor
    if (!editor) return
    const text = editor.document.getText()
    let cleaned = text
    for (const { code } of INVISIBLE_CHARS) {
      cleaned = cleaned.replace(new RegExp(String.fromCharCode(code), 'g'), '')
    }
    cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000E-\u001F\u007F]/g, '')
    if (cleaned === text) {
      window.showInformationMessage('No invisible characters found.')
      return
    }
    const fullRange = new Range(
      editor.document.positionAt(0),
      editor.document.positionAt(text.length),
    )
    const success = await editor.edit(editBuilder => {
      editBuilder.replace(fullRange, cleaned)
    })
    if (success) {
      const diff = text.length - cleaned.length
      window.showInformationMessage(`Removed ${diff} invisible character(s).`)
      this.refresh()
    }
  }
}

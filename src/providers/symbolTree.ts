import { TreeItem, TreeItemCollapsibleState, Command, ThemeIcon, ThemeColor } from 'vscode'
import { HighlightStore } from '@/core/store'
import { SymbolIssue } from '@/core/types'
import { BaseTreeProvider, PlaceholderNode, RootNode, GroupNode, ItemNode, createPlaceholderTreeItem, createRootTreeItem, groupBy, sortMapEntries } from '@/utils'
import * as path from 'path'

type SymbolNode = PlaceholderNode | RootNode | GroupNode | ItemNode<SymbolIssue>

export class SymbolTreeProvider extends BaseTreeProvider<SymbolNode> {
  private store: HighlightStore

  constructor(store: HighlightStore) {
    super()
    this.store = store
  }

  getTreeItem(element: SymbolNode): TreeItem {
    if (element instanceof PlaceholderNode) return createPlaceholderTreeItem(element)
    if (element instanceof RootNode) {
      const stats = this.store.getSymbolStats()
      return createRootTreeItem(element, `${stats.total} issues`)
    }
    if (element instanceof GroupNode) {
      const item = new TreeItem(element.key.replace(/-/g, ' '), TreeItemCollapsibleState.Expanded)
      item.iconPath = new ThemeIcon('warning', new ThemeColor('errorForeground'))
      item.description = `${element.count}`
      return item
    }
    if (element instanceof ItemNode) {
      const issue = element.item
      const filename = path.basename(issue.file)
      const item = new TreeItem(`${issue.symbol} in ${filename}`, TreeItemCollapsibleState.None)
      item.iconPath = new ThemeIcon('close', new ThemeColor('errorForeground'))
      item.description = `L${issue.line + 1}`
      item.tooltip = `${issue.type}: ${issue.symbol}${issue.expected ? `, expected: ${issue.expected}` : ''}\n${issue.file}:${issue.line + 1}`
      item.command = { command: 'highlightPreview.symbol.fixCurrent', title: 'Fix Symbol' } as Command
      return item
    }
    return new TreeItem('')
  }

  getChildren(element?: SymbolNode): SymbolNode[] {
    const issues = this.store.symbolIssues
    if (issues.length === 0 && !element) return [new PlaceholderNode('✅ No symbol issues')]
    if (!element) return [new RootNode('Symbol Issues', 'symbol-misc')]
    if (element instanceof RootNode) {
      const byType = groupBy(issues, i => i.type)
      return sortMapEntries(byType).map(([type, items]) => new GroupNode(type, items.length))
    }
    if (element instanceof GroupNode) {
      return issues
        .filter(i => i.type === element.key)
        .sort((a, b) => a.line - b.line)
        .map(i => new ItemNode(i))
    }
    return []
  }
}

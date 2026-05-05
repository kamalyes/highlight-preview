import { TreeItem, TreeItemCollapsibleState, Command, ThemeIcon, ThemeColor, Uri } from 'vscode'
import { HighlightStore } from '@/core/store'
import { ColorItem } from '@/core/types'
import { BaseTreeProvider, PlaceholderNode, RootNode, GroupNode, FileNode, ItemNode, createPlaceholderTreeItem, createRootTreeItem, createGroupTreeItem, createFileTreeItem, groupBy, sortMapEntries } from '@/utils'

type ColorNode = PlaceholderNode | RootNode | GroupNode | FileNode | ItemNode<ColorItem>

function createColorIcon(color: string): Uri {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
  <rect x="1" y="1" width="14" height="14" rx="3" ry="3" fill="${color}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
</svg>`
  return Uri.parse(`data:image/svg+xml,${encodeURIComponent(svg)}`)
}

export class ColorTreeProvider extends BaseTreeProvider<ColorNode> {
  private store: HighlightStore

  constructor(store: HighlightStore) {
    super()
    this.store = store
  }

  getTreeItem(element: ColorNode): TreeItem {
    if (element instanceof PlaceholderNode) return createPlaceholderTreeItem(element)
    if (element instanceof RootNode) {
      const stats = this.store.getColorStats()
      return createRootTreeItem(element, `${stats.uniqueColors} colors`)
    }
    if (element instanceof GroupNode) {
      const item = createGroupTreeItem(element)
      item.label = element.key.toUpperCase()
      item.iconPath = new ThemeIcon('symbol-color')
      return item
    }
    if (element instanceof FileNode) return createFileTreeItem(element)
    if (element instanceof ItemNode) {
      const colorItem = element.item
      const item = new TreeItem(colorItem.color, TreeItemCollapsibleState.None)
      item.iconPath = createColorIcon(colorItem.color)
      item.description = `L${colorItem.line + 1}`
      item.tooltip = `🎨 ${colorItem.color}\nFormat: ${colorItem.format}\n${colorItem.file}:${colorItem.line + 1}`
      item.command = {
        command: 'highlightPreview.todo.goto',
        title: 'Go to Color',
        arguments: [colorItem],
      } as Command
      return item
    }
    return new TreeItem('')
  }

  getChildren(element?: ColorNode): ColorNode[] {
    const colors = this.store.colors
    if (colors.length === 0 && !element) return [new PlaceholderNode('No colors found')]
    if (!element) return [new RootNode('Colors', 'palette')]
    if (element instanceof RootNode) {
      const byFormat = groupBy(colors, c => c.format)
      return sortMapEntries(byFormat).map(([format, items]) => new GroupNode(format, items.length))
    }
    if (element instanceof GroupNode) {
      const formatColors = colors.filter(c => c.format === element.key)
      const byFile = groupBy(formatColors, c => c.file)
      return sortMapEntries(byFile).map(([filepath]) => new FileNode(filepath, element.key))
    }
    if (element instanceof FileNode) {
      return colors
        .filter(c => c.file === element.filepath && c.format === element.parentKey)
        .sort((a, b) => a.line - b.line)
        .map(c => new ItemNode(c))
    }
    return []
  }
}

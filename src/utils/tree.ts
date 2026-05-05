import {
  TreeDataProvider, TreeItem, TreeItemCollapsibleState, Command,
  EventEmitter, Event, ThemeIcon, ThemeColor,
} from 'vscode'
import * as path from 'path'

export class PlaceholderNode {
  constructor(public label: string) {}
}

export class RootNode {
  constructor(public label: string, public icon: string = 'checklist') {}
}

export class GroupNode {
  constructor(public key: string, public count: number, public icon?: string, public iconColor?: string) {}
}

export class FileNode {
  constructor(public filepath: string, public parentKey: string) {}
}

export class ItemNode<T> {
  constructor(public item: T) {}
}

export type TreeNode<T> = PlaceholderNode | RootNode | GroupNode | FileNode | ItemNode<T>

export function createPlaceholderTreeItem(element: PlaceholderNode): TreeItem {
  const item = new TreeItem(element.label, TreeItemCollapsibleState.None)
  item.iconPath = new ThemeIcon('info')
  return item
}

export function createRootTreeItem(element: RootNode, description?: string): TreeItem {
  const item = new TreeItem(element.label, TreeItemCollapsibleState.Expanded)
  item.iconPath = new ThemeIcon(element.icon)
  if (description) item.description = description
  return item
}

export function createGroupTreeItem(element: GroupNode): TreeItem {
  const item = new TreeItem(element.key, TreeItemCollapsibleState.Expanded)
  item.iconPath = element.icon
    ? new ThemeIcon(element.icon, element.iconColor ? new ThemeColor(element.iconColor) : undefined)
    : new ThemeIcon('tag', new ThemeColor('editorWarning.foreground'))
  item.description = `${element.count}`
  return item
}

export function createFileTreeItem(element: FileNode): TreeItem {
  const filename = path.basename(element.filepath)
  const item = new TreeItem(filename, TreeItemCollapsibleState.Collapsed)
  item.iconPath = ThemeIcon.File
  item.tooltip = element.filepath
  item.description = path.dirname(element.filepath).split(path.sep).slice(-2).join(path.sep)
  return item
}

export function groupBy<T>(items: T[], keyFn: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>()
  for (const item of items) {
    const key = keyFn(item)
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(item)
  }
  return map
}

export function sortMapEntries<K, V>(map: Map<string, V>): [string, V][] {
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export abstract class BaseTreeProvider<T> implements TreeDataProvider<T> {
  private _onDidChangeTreeData = new EventEmitter<T | undefined>()
  readonly onDidChangeTreeData: Event<T | undefined> = this._onDidChangeTreeData.event

  refresh() {
    this._onDidChangeTreeData.fire(undefined)
  }

  abstract getTreeItem(element: T): TreeItem
  abstract getChildren(element?: T): T[]
}

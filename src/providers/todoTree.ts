import { TreeItem, TreeItemCollapsibleState, Command, ThemeIcon, ThemeColor } from 'vscode'
import { HighlightStore } from '@/core/store'
import { TodoItem } from '@/core/types'
import { BaseTreeProvider, PlaceholderNode, RootNode, GroupNode, FileNode, ItemNode, createPlaceholderTreeItem, createRootTreeItem, createGroupTreeItem, createFileTreeItem, groupBy, sortMapEntries } from '@/utils'

type TodoNode = PlaceholderNode | RootNode | GroupNode | FileNode | ItemNode<TodoItem>

export class TodoTreeProvider extends BaseTreeProvider<TodoNode> {
  private store: HighlightStore

  constructor(store: HighlightStore) {
    super()
    this.store = store
  }

  getTreeItem(element: TodoNode): TreeItem {
    if (element instanceof PlaceholderNode) return createPlaceholderTreeItem(element)
    if (element instanceof RootNode) {
      const stats = this.store.getTodoStats()
      return createRootTreeItem(element, `${stats.total} items`)
    }
    if (element instanceof GroupNode) return createGroupTreeItem(element)
    if (element instanceof FileNode) return createFileTreeItem(element)
    if (element instanceof ItemNode) {
      const todo = element.item
      const item = new TreeItem(todo.text || todo.keyword, TreeItemCollapsibleState.None)
      item.iconPath = new ThemeIcon('warning')
      item.description = `L${todo.line + 1}`
      item.tooltip = `${todo.keyword}: ${todo.text}\n${todo.file}:${todo.line + 1}`
      item.command = { command: 'highlightPreview.todo.goto', title: 'Go to TODO', arguments: [todo] } as Command
      item.contextValue = 'todoItem'
      return item
    }
    return new TreeItem('')
  }

  getChildren(element?: TodoNode): TodoNode[] {
    const todos = this.store.todos
    if (todos.length === 0 && !element) return [new PlaceholderNode('No TODOs found')]
    if (!element) return [new RootNode('TODOs', 'checklist')]
    if (element instanceof RootNode) {
      const byKeyword = groupBy(todos, t => t.keyword)
      return sortMapEntries(byKeyword).map(([keyword, items]) => new GroupNode(keyword, items.length))
    }
    if (element instanceof GroupNode) {
      const keywordTodos = todos.filter(t => t.keyword === element.key)
      const byFile = groupBy(keywordTodos, t => t.file)
      return sortMapEntries(byFile).map(([filepath]) => new FileNode(filepath, element.key))
    }
    if (element instanceof FileNode) {
      return todos
        .filter(t => t.file === element.filepath && t.keyword === element.parentKey)
        .sort((a, b) => a.line - b.line)
        .map(t => new ItemNode(t))
    }
    return []
  }
}

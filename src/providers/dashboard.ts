import { window, ViewColumn, Uri, commands } from 'vscode'
import { HighlightStore } from '@/core/store'

export class DashboardPanel {
  private store: HighlightStore
  private panel: import('vscode').WebviewPanel | null = null

  constructor(store: HighlightStore) {
    this.store = store
  }

  show() {
    if (this.panel) {
      this.panel.reveal()
      this.update()
      return
    }

    this.panel = window.createWebviewPanel(
      'highlightPreview.dashboard',
      '🎨 Highlight Preview Dashboard',
      ViewColumn.One,
      { enableScripts: true, retainContextWhenHidden: true },
    )

    this.panel.onDidDispose(() => { this.panel = null })
    this.panel.webview.onDidReceiveMessage(async (msg: { type: string }) => {
      if (msg.type === 'refresh') {
        await commands.executeCommand('highlightPreview.refresh')
        this.update()
      }
    })

    this.update()
  }

  refresh() {
    this.update()
  }

  private update() {
    if (!this.panel) return

    const todoStats = this.store.getTodoStats()
    const colorStats = this.store.getColorStats()
    const symbolStats = this.store.getSymbolStats()

    const todoKeywordBars = Object.entries(todoStats.byKeyword)
      .sort(([, a], [, b]) => b - a)
      .map(([keyword, count]) => {
        const maxCount = Math.max(...Object.values(todoStats.byKeyword), 1)
        const pct = Math.round((count / maxCount) * 100)
        const colors: Record<string, string> = {
          TODO: '#4caf50', FIXME: '#f44336', HACK: '#ffeb3b', XXX: '#ff9800',
          NOTE: '#2196f3', BUG: '#e91e63', WARN: '#ff5722', PERF: '#9c27b0',
        }
        const color = colors[keyword] || '#607d8b'
        return `<div class="bar-row">
          <div class="bar-label">${keyword}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
          <div class="bar-count">${count}</div>
        </div>`
      }).join('')

    const colorFormatBars = Object.entries(colorStats.byFormat)
      .sort(([, a], [, b]) => b - a)
      .map(([format, count]) => {
        const maxCount = Math.max(...Object.values(colorStats.byFormat), 1)
        const pct = Math.round((count / maxCount) * 100)
        return `<div class="bar-row">
          <div class="bar-label">${format.toUpperCase()}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:#4fc3f7"></div></div>
          <div class="bar-count">${count}</div>
        </div>`
      }).join('')

    const symbolTypeBars = Object.entries(symbolStats.byType)
      .sort(([, a], [, b]) => b - a)
      .map(([type, count]) => {
        const maxCount = Math.max(...Object.values(symbolStats.byType), 1)
        const pct = Math.round((count / maxCount) * 100)
        const colors: Record<string, string> = {
          'unmatched-open': '#ff9800', 'unmatched-close': '#f44336', 'mismatched': '#e91e63',
        }
        const color = colors[type] || '#607d8b'
        return `<div class="bar-row">
          <div class="bar-label">${type.replace(/-/g, ' ')}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
          <div class="bar-count">${count}</div>
        </div>`
      }).join('')

    const todoDonut = this.generateDonut(todoStats.total, Object.values(todoStats.byKeyword).reduce((a, b) => a + b, 0))

    this.panel.webview.html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Highlight Preview Dashboard</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #1e1e1e; color: #d4d4d4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 20px; }
    .dashboard { max-width: 1200px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .header h1 { color: #4fc3f7; font-size: 22px; }
    .header .subtitle { color: #888; font-size: 13px; }
    .btn { padding: 6px 14px; background: #2d2d2d; border: 1px solid #4fc3f7; border-radius: 4px; color: #4fc3f7; cursor: pointer; font-size: 13px; transition: all 0.15s; }
    .btn:hover { background: #4fc3f7; color: #1e1e1e; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 20px; }
    .card { background: #252526; border: 1px solid #333; border-radius: 8px; padding: 20px; }
    .card-title { font-size: 14px; color: #888; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 1px; }
    .stat-big { text-align: center; }
    .stat-big .num { font-size: 48px; font-weight: bold; }
    .stat-big .label { font-size: 13px; color: #888; margin-top: 4px; }
    .bar-row { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
    .bar-label { width: 100px; font-size: 12px; color: #9cdcfe; font-family: monospace; flex-shrink: 0; }
    .bar-track { flex: 1; height: 8px; background: #333; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 4px; transition: width 0.5s ease; }
    .bar-count { width: 40px; text-align: right; font-size: 13px; font-weight: bold; flex-shrink: 0; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .donut-wrap { display: flex; flex-direction: column; align-items: center; }
    .donut-svg { width: 160px; height: 160px; }
    .summary-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 16px; }
    .summary-stat { text-align: center; padding: 8px; background: #2d2d2d; border-radius: 6px; }
    .summary-stat .num { font-size: 20px; font-weight: bold; }
    .summary-stat .label { font-size: 11px; color: #888; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="dashboard">
    <div class="header">
      <div>
        <h1>🎨 Highlight Preview Dashboard</h1>
        <div class="subtitle">All-in-one highlight & preview statistics</div>
      </div>
      <button class="btn" onclick="refresh()">🔄 Refresh</button>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-title">📋 TODOs</div>
        <div class="stat-big">
          <div class="num" style="color:#4caf50">${todoStats.total}</div>
          <div class="label">Total TODO Items</div>
        </div>
        <div class="summary-stats">
          <div class="summary-stat"><div class="num" style="color:#f44336">${todoStats.byKeyword['FIXME'] || 0}</div><div class="label">FIXME</div></div>
          <div class="summary-stat"><div class="num" style="color:#ff9800">${todoStats.byKeyword['HACK'] || 0}</div><div class="label">HACK</div></div>
          <div class="summary-stat"><div class="num" style="color:#e91e63">${todoStats.byKeyword['BUG'] || 0}</div><div class="label">BUG</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">🎨 Colors</div>
        <div class="stat-big">
          <div class="num" style="color:#4fc3f7">${colorStats.uniqueColors}</div>
          <div class="label">Unique Colors</div>
        </div>
        <div class="summary-stats">
          <div class="summary-stat"><div class="num" style="color:#4fc3f7">${colorStats.total}</div><div class="label">Total</div></div>
          <div class="summary-stat"><div class="num" style="color:#81c784">${colorStats.byFormat['hex'] || 0}</div><div class="label">HEX</div></div>
          <div class="summary-stat"><div class="num" style="color:#ffb74d">${colorStats.byFormat['rgb'] || 0}</div><div class="label">RGB</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">🔧 Symbol Issues</div>
        <div class="stat-big">
          <div class="num" style="color:${symbolStats.total > 0 ? '#f44336' : '#4caf50'}">${symbolStats.total}</div>
          <div class="label">${symbolStats.total > 0 ? 'Issues Found' : 'All Clean!'}</div>
        </div>
        <div class="summary-stats">
          <div class="summary-stat"><div class="num" style="color:#ff9800">${symbolStats.byType['unmatched-open'] || 0}</div><div class="label">Unmatched Open</div></div>
          <div class="summary-stat"><div class="num" style="color:#f44336">${symbolStats.byType['unmatched-close'] || 0}</div><div class="label">Unmatched Close</div></div>
          <div class="summary-stat"><div class="num" style="color:#e91e63">${symbolStats.byType['mismatched'] || 0}</div><div class="label">Mismatched</div></div>
        </div>
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-title">TODO by Keyword</div>
        ${todoKeywordBars || '<div style="color:#4caf50;font-size:13px">✅ No TODOs found</div>'}
      </div>
      <div class="card">
        <div class="card-title">Color by Format</div>
        ${colorFormatBars || '<div style="color:#888;font-size:13px">No colors found</div>'}
      </div>
    </div>

    <div class="card" style="margin-top:20px">
      <div class="card-title">Symbol Issues by Type</div>
      ${symbolTypeBars || '<div style="color:#4caf50;font-size:13px">✅ No symbol issues found</div>'}
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    function refresh() { vscode.postMessage({ type: 'refresh' }); }
  </script>
</body>
</html>`
  }

  private generateDonut(total: number, filled: number): string {
    if (total === 0) {
      return `<svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="60" fill="none" stroke="#333" stroke-width="16"/><text x="80" y="88" text-anchor="middle" fill="#4caf50" font-size="22" font-weight="bold">✓</text></svg>`
    }
    const pct = Math.round((filled / total) * 100)
    const circumference = 2 * Math.PI * 60
    const filledLen = (filled / total) * circumference
    return `<svg viewBox="0 0 160 160">
      <circle cx="80" cy="80" r="60" fill="none" stroke="#333" stroke-width="16"/>
      <circle cx="80" cy="80" r="60" fill="none" stroke="#4caf50" stroke-width="16"
        stroke-dasharray="${filledLen} ${circumference - filledLen}"
        transform="rotate(-90 80 80)"/>
      <text x="80" y="88" text-anchor="middle" fill="#d4d4d4" font-size="22" font-weight="bold">${pct}%</text>
    </svg>`
  }
}

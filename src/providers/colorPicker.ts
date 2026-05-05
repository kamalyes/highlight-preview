import { window, ViewColumn, workspace, Range, Position, env, commands } from 'vscode'
import { ColorItem, ColorFormat } from '@/core/types'
import { rgbToHex, hslToRgb, rgbToHsl, hexToRgb, parseColor, convertColor } from '@/utils'
import { ColorScanner } from '@/features/color/scanner'

export class ColorPickerPanel {
  private panel: import('vscode').WebviewPanel | null = null
  private currentItem: ColorItem | null = null
  private currentEditor: import('vscode').TextEditor | null = null

  show(editor: import('vscode').TextEditor, item: ColorItem) {
    this.currentItem = item
    this.currentEditor = editor

    if (this.panel) {
      this.panel.reveal()
      this.update()
      return
    }

    this.panel = window.createWebviewPanel(
      'highlightPreview.colorPicker',
      '🎨 Color Picker',
      ViewColumn.Beside,
      { enableScripts: true, retainContextWhenHidden: true },
    )

    this.panel.onDidDispose(() => { this.panel = null })
    this.panel.webview.onDidReceiveMessage(async (msg: any) => {
      await this.handleMessage(msg)
    })

    this.update()
  }

  private async handleMessage(msg: any) {
    if (!this.currentItem || !this.currentEditor) return

    if (msg.type === 'apply') {
      const newColor = msg.color as string
      const item = this.currentItem
      const editor = this.currentEditor

      const freshItems = new ColorScanner().scanDocument(editor.document)
      const fresh = freshItems.find(i =>
        i.line === item.line && i.column === item.column && i.color === item.color
      )

      const target = fresh || item
      const range = new Range(
        new Position(target.line, target.column),
        new Position(target.line, target.endColumn),
      )

      const success = await editor.edit(editBuilder => {
        editBuilder.replace(range, newColor)
      })

      if (success) {
        window.showInformationMessage(`Applied: ${target.color} → ${newColor}`)
        this.currentItem = {
          ...target,
          color: newColor,
          endColumn: target.column + newColor.length,
        }
        const parsed = parseColor(newColor)
        if (parsed) {
          this.currentItem.format = parsed.format
          this.currentItem.rgb = parsed.rgb
          this.currentItem.hsl = parsed.hsl
        }
        this.update()
        setTimeout(() => commands.executeCommand('highlightPreview.refresh'), 100)
      }
    }

    if (msg.type === 'copy') {
      await env.clipboard.writeText(msg.color as string)
      window.showInformationMessage(`Copied: ${msg.color}`)
    }
  }

  private update() {
    if (!this.panel || !this.currentItem) return
    this.panel.webview.html = this.getHtml(this.currentItem)
  }

  private getHtml(item: ColorItem): string {
    const r = item.rgb?.r ?? 0
    const g = item.rgb?.g ?? 0
    const b = item.rgb?.b ?? 0
    const a = item.rgb?.a ?? 1
    const h = item.hsl?.h ?? 0
    const s = item.hsl?.s ?? 0
    const l = item.hsl?.l ?? 0
    const hex = rgbToHex(r, g, b, a)

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Color Picker</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: var(--vscode-font-family);
    color: var(--vscode-foreground);
    background: var(--vscode-editor-background);
    padding: 16px;
    overflow-x: hidden;
  }
  .preview-row {
    display: flex; gap: 12px; align-items: center; margin-bottom: 16px;
  }
  .color-swatch {
    width: 80px; height: 80px; border-radius: 8px;
    border: 2px solid var(--vscode-panel-border);
    flex-shrink: 0;
  }
  .color-info { flex: 1; }
  .color-info h3 { margin-bottom: 6px; font-size: 16px; }
  .color-info .original { opacity: 0.7; font-size: 12px; }

  .picker-section { margin-bottom: 16px; }
  .picker-section h4 { margin-bottom: 8px; font-size: 13px; opacity: 0.8; }

  .spectrum-container {
    position: relative; width: 100%; height: 180px;
    border-radius: 6px; cursor: crosshair; margin-bottom: 8px;
  }
  .spectrum-container canvas { width: 100%; height: 100%; border-radius: 6px; display: block; }
  .spectrum-marker {
    position: absolute; width: 14px; height: 14px;
    border: 2px solid #c43636; border-radius: 50%;
    box-shadow: 0 0 3px rgba(0,0,0,0.5);
    pointer-events: none; transform: translate(-50%, -50%);
  }

  .hue-bar {
    position: relative; width: 100%; height: 20px;
    border-radius: 4px; cursor: pointer; margin-bottom: 8px;
  }
  .hue-bar canvas { width: 100%; height: 100%; border-radius: 4px; display: block; }
  .hue-marker {
    position: absolute; top: -2px; width: 6px; height: 24px;
    border: 2px solid white; border-radius: 3px;
    box-shadow: 0 0 3px rgba(0,0,0,0.5);
    pointer-events: none; transform: translateX(-50%);
  }

  .alpha-bar {
    position: relative; width: 100%; height: 20px;
    border-radius: 4px; cursor: pointer; margin-bottom: 12px;
    background: repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 50%/12px 12px;
  }
  .alpha-bar canvas { width: 100%; height: 100%; border-radius: 4px; display: block; position: relative; z-index: 1; }
  .alpha-marker {
    position: absolute; top: -2px; width: 6px; height: 24px;
    border: 2px solid white; border-radius: 3px;
    box-shadow: 0 0 3px rgba(0,0,0,0.5);
    pointer-events: none; transform: translateX(-50%); z-index: 2;
  }

  .slider-row {
    display: flex; align-items: center; gap: 8px; margin-bottom: 6px;
  }
  .slider-row label { width: 20px; font-size: 12px; font-weight: bold; opacity: 0.7; }
  .slider-row input[type="range"] { flex: 1; }
  .slider-row .val { width: 36px; font-size: 12px; text-align: right; }

  .format-group { margin-bottom: 8px; }
  .format-row {
    display: flex; align-items: center; gap: 6px; margin-bottom: 4px;
  }
  .format-row label { width: 40px; font-size: 11px; opacity: 0.6; }
  .format-row input[type="text"] {
    flex: 1; background: var(--vscode-input-background);
    border: 1px solid var(--vscode-input-border);
    color: var(--vscode-input-foreground);
    padding: 4px 8px; border-radius: 3px; font-size: 13px;
    font-family: var(--vscode-editor-font-family);
  }
  .format-row input[type="text"]:focus {
    outline: 1px solid var(--vscode-focusBorder);
  }
  .format-row .copy-btn {
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
    border: none; padding: 3px 8px; border-radius: 3px; cursor: pointer; font-size: 11px;
  }
  .format-row .copy-btn:hover {
    background: var(--vscode-button-secondaryHoverBackground);
  }

  .actions {
    display: flex; gap: 8px; margin-top: 16px;
  }
  .actions button {
    flex: 1; padding: 8px 16px; border-radius: 4px; border: none;
    cursor: pointer; font-size: 13px; font-weight: 600;
  }
  .btn-primary {
    background: var(--vscode-button-background);
    color: var(--vscode-button-foreground);
  }
  .btn-primary:hover { background: var(--vscode-button-hoverBackground); }
  .btn-secondary {
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
  }
  .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
</style>
</head>
<body>
<div class="preview-row">
  <div class="color-swatch" id="swatch"></div>
  <div class="color-info">
    <h3 id="currentColor">${item.color}</h3>
    <div class="original">Original: ${item.color}</div>
  </div>
</div>

<div class="picker-section">
  <h4>Spectrum</h4>
  <div class="spectrum-container" id="spectrum">
    <canvas id="spectrumCanvas"></canvas>
    <div class="spectrum-marker" id="spectrumMarker"></div>
  </div>
  <div class="hue-bar" id="hueBar">
    <canvas id="hueCanvas"></canvas>
    <div class="hue-marker" id="hueMarker"></div>
  </div>
  <div class="alpha-bar" id="alphaBar">
    <canvas id="alphaCanvas"></canvas>
    <div class="alpha-marker" id="alphaMarker"></div>
  </div>
</div>

<div class="picker-section">
  <h4>RGB</h4>
  <div class="slider-row"><label>R</label><input type="range" id="rSlider" min="0" max="255" value="${r}"><span class="val" id="rVal">${r}</span></div>
  <div class="slider-row"><label>G</label><input type="range" id="gSlider" min="0" max="255" value="${g}"><span class="val" id="gVal">${g}</span></div>
  <div class="slider-row"><label>B</label><input type="range" id="bSlider" min="0" max="255" value="${b}"><span class="val" id="bVal">${b}</span></div>
  <div class="slider-row"><label>A</label><input type="range" id="aSlider" min="0" max="100" value="${Math.round(a * 100)}"><span class="val" id="aVal">${Math.round(a * 100)}%</span></div>
</div>

<div class="picker-section">
  <h4>Formats</h4>
  <div class="format-group">
    <div class="format-row"><label>HEX</label><input type="text" id="hexInput" value="${hex}"><button class="copy-btn" onclick="copyValue('hexInput')">Copy</button></div>
    <div class="format-row"><label>RGB</label><input type="text" id="rgbInput" value="rgb(${r}, ${g}, ${b})"><button class="copy-btn" onclick="copyValue('rgbInput')">Copy</button></div>
    <div class="format-row"><label>RGBA</label><input type="text" id="rgbaInput" value="rgba(${r}, ${g}, ${b}, ${a})"><button class="copy-btn" onclick="copyValue('rgbaInput')">Copy</button></div>
    <div class="format-row"><label>HSL</label><input type="text" id="hslInput" value="hsl(${h}, ${s}%, ${l}%)"><button class="copy-btn" onclick="copyValue('hslInput')">Copy</button></div>
    <div class="format-row"><label>HSLA</label><input type="text" id="hslaInput" value="hsla(${h}, ${s}%, ${l}%, ${a})"><button class="copy-btn" onclick="copyValue('hslaInput')">Copy</button></div>
  </div>
</div>

<div class="actions">
  <button class="btn-primary" onclick="applyColor()">✅ Apply to Code</button>
  <button class="btn-secondary" onclick="applyFormat('hex')">HEX</button>
  <button class="btn-secondary" onclick="applyFormat('rgb')">RGB</button>
  <button class="btn-secondary" onclick="applyFormat('hsl')">HSL</button>
</div>

<script>
const vscode = acquireVsCodeApi();
let H = ${h}, S = ${s}, L = ${l}, R = ${r}, G = ${g}, B = ${b}, A = ${a};

function hslToRgb(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => { if(t<0)t+=1; if(t>1)t-=1; if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q; if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; };
    const q = l < 0.5 ? l*(1+s) : l+s-l*s, p = 2*l-q;
    r = hue2rgb(p, q, h+1/3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h-1/3);
  }
  return { r: Math.round(r*255), g: Math.round(g*255), b: Math.round(b*255) };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b);
  let h, s, l = (max+min)/2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d/(2-max-min) : d/(max+min);
    switch(max) {
      case r: h = ((g-b)/d + (g<b?6:0))/6; break;
      case g: h = ((b-r)/d + 2)/6; break;
      case b: h = ((r-g)/d + 4)/6; break;
    }
  }
  return { h: Math.round(h*360), s: Math.round(s*100), l: Math.round(l*100) };
}

function rgbToHex(r, g, b, a) {
  const toH = n => Math.round(Math.min(255,Math.max(0,n))).toString(16).padStart(2,'0');
  if (a !== undefined && a < 1) return '#' + toH(r) + toH(g) + toH(b) + toH(Math.round(a*255));
  return '#' + toH(r) + toH(g) + toH(b);
}

function updateFromHSL() {
  const rgb = hslToRgb(H, S, L);
  R = rgb.r; G = rgb.g; B = rgb.b;
  syncUI();
}

function updateFromRGB() {
  const hsl = rgbToHsl(R, G, B);
  H = hsl.h; S = hsl.s; L = hsl.l;
  syncUI();
}

function syncUI() {
  const hex = rgbToHex(R, G, B, A);
  document.getElementById('swatch').style.background = A < 1
    ? \`rgba(\${R},\${G},\${B},\${A})\`
    : hex;
  document.getElementById('currentColor').textContent = hex;
  document.getElementById('rSlider').value = R; document.getElementById('rVal').textContent = R;
  document.getElementById('gSlider').value = G; document.getElementById('gVal').textContent = G;
  document.getElementById('bSlider').value = B; document.getElementById('bVal').textContent = B;
  document.getElementById('aSlider').value = Math.round(A * 100); document.getElementById('aVal').textContent = Math.round(A * 100) + '%';
  document.getElementById('hexInput').value = hex;
  document.getElementById('rgbInput').value = \`rgb(\${R}, \${G}, \${B})\`;
  document.getElementById('rgbaInput').value = \`rgba(\${R}, \${G}, \${B}, \${A})\`;
  document.getElementById('hslInput').value = \`hsl(\${H}, \${S}%, \${L}%)\`;
  document.getElementById('hslaInput').value = \`hsla(\${H}, \${S}%, \${L}%, \${A})\`;
  drawSpectrum();
  drawHueBar();
  drawAlphaBar();
}

function drawSpectrum() {
  const canvas = document.getElementById('spectrumCanvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width; canvas.height = rect.height;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const baseColor = hslToRgb(H, 100, 50);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, \`rgb(\${baseColor.r},\${baseColor.g},\${baseColor.b})\`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const grad2 = ctx.createLinearGradient(0, 0, 0, h);
  grad2.addColorStop(0, 'rgba(0,0,0,0)');
  grad2.addColorStop(1, '#000000');
  ctx.fillStyle = grad2; ctx.fillRect(0, 0, w, h);
  const marker = document.getElementById('spectrumMarker');
  const sx = (S / 100) * w;
  const sy = (1 - L / 100) * h;
  marker.style.left = sx + 'px'; marker.style.top = sy + 'px';
}

function drawHueBar() {
  const canvas = document.getElementById('hueCanvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width; canvas.height = rect.height;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 360; i += 30) {
    const c = hslToRgb(i, 100, 50);
    grad.addColorStop(i / 360, \`rgb(\${c.r},\${c.g},\${c.b})\`);
  }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const marker = document.getElementById('hueMarker');
  marker.style.left = (H / 360) * w + 'px';
}

function drawAlphaBar() {
  const canvas = document.getElementById('alphaCanvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width; canvas.height = rect.height;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, \`rgba(\${R},\${G},\${B},0)\`);
  grad.addColorStop(1, \`rgba(\${R},\${G},\${B},1)\`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const marker = document.getElementById('alphaMarker');
  marker.style.left = A * w + 'px';
}

// Spectrum drag
let spectrumDragging = false;
const spectrumEl = document.getElementById('spectrum');
function handleSpectrum(e) {
  const rect = spectrumEl.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  S = Math.round(x * 100);
  L = Math.round((1 - y) * 100);
  updateFromHSL();
}
spectrumEl.addEventListener('mousedown', e => { spectrumDragging = true; handleSpectrum(e); });
document.addEventListener('mousemove', e => { if (spectrumDragging) handleSpectrum(e); });
document.addEventListener('mouseup', () => { spectrumDragging = false; });

// Hue bar drag
let hueDragging = false;
const hueEl = document.getElementById('hueBar');
function handleHue(e) {
  const rect = hueEl.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  H = Math.round(x * 360);
  updateFromHSL();
}
hueEl.addEventListener('mousedown', e => { hueDragging = true; handleHue(e); });
document.addEventListener('mousemove', e => { if (hueDragging) handleHue(e); });
document.addEventListener('mouseup', () => { hueDragging = false; });

// Alpha bar drag
let alphaDragging = false;
const alphaEl = document.getElementById('alphaBar');
function handleAlpha(e) {
  const rect = alphaEl.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  A = Math.round(x * 100) / 100;
  updateFromHSL();
}
alphaEl.addEventListener('mousedown', e => { alphaDragging = true; handleAlpha(e); });
document.addEventListener('mousemove', e => { if (alphaDragging) handleAlpha(e); });
document.addEventListener('mouseup', () => { alphaDragging = false; });

// Sliders
document.getElementById('rSlider').addEventListener('input', e => { R = +e.target.value; updateFromRGB(); });
document.getElementById('gSlider').addEventListener('input', e => { G = +e.target.value; updateFromRGB(); });
document.getElementById('bSlider').addEventListener('input', e => { B = +e.target.value; updateFromRGB(); });
document.getElementById('aSlider').addEventListener('input', e => { A = +e.target.value / 100; updateFromRGB(); });

// Input field enter
['hexInput','rgbInput','rgbaInput','hslInput','hslaInput'].forEach(id => {
  document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const val = e.target.value;
      const m = val.match(/^#([0-9a-fA-F]{3,8})$/);
      if (m) {
        const hex = val.replace('#','');
        if (hex.length === 3) { R=parseInt(hex[0]+hex[0],16); G=parseInt(hex[1]+hex[1],16); B=parseInt(hex[2]+hex[2],16); A=1; }
        else if (hex.length === 4) { R=parseInt(hex[0]+hex[0],16); G=parseInt(hex[1]+hex[1],16); B=parseInt(hex[2]+hex[2],16); A=parseInt(hex[3]+hex[3],16)/255; }
        else if (hex.length === 6) { R=parseInt(hex.substring(0,2),16); G=parseInt(hex.substring(2,4),16); B=parseInt(hex.substring(4,6),16); A=1; }
        else if (hex.length === 8) { R=parseInt(hex.substring(0,2),16); G=parseInt(hex.substring(2,4),16); B=parseInt(hex.substring(4,6),16); A=parseInt(hex.substring(6,8),16)/255; }
        updateFromRGB(); return;
      }
      const rgbM = val.match(/^rgba?\\s*\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)\\s*(?:,\\s*([\\d.]+)\\s*)?\\)$/);
      if (rgbM) { R=+rgbM[1]; G=+rgbM[2]; B=+rgbM[3]; A=rgbM[4]!==undefined?+rgbM[4]:1; updateFromRGB(); return; }
      const hslM = val.match(/^hsla?\\s*\\(\\s*(\\d+)\\s*,\\s*(\\d+)%?\\s*,\\s*(\\d+)%?\\s*(?:,\\s*([\\d.]+)\\s*)?\\)$/);
      if (hslM) { H=+hslM[1]; S=+hslM[2]; L=+hslM[3]; A=hslM[4]!==undefined?+hslM[4]:1; updateFromHSL(); return; }
    }
  });
});

function applyColor() {
  const hex = rgbToHex(R, G, B, A);
  vscode.postMessage({ type: 'apply', color: hex });
}

function applyFormat(fmt) {
  let color;
  if (fmt === 'hex') color = rgbToHex(R, G, B, A < 1 ? A : undefined);
  else if (fmt === 'rgb') color = A < 1 ? \`rgba(\${R}, \${G}, \${B}, \${A})\` : \`rgb(\${R}, \${G}, \${B})\`;
  else if (fmt === 'hsl') color = A < 1 ? \`hsla(\${H}, \${S}%, \${L}%, \${A})\` : \`hsl(\${H}, \${S}%, \${L}%)\`;
  vscode.postMessage({ type: 'apply', color: color });
}

function copyValue(inputId) {
  const val = document.getElementById(inputId).value;
  vscode.postMessage({ type: 'copy', color: val });
}

syncUI();
</script>
</body>
</html>`
  }
}

import { ColorFormat } from '@/core/types'

export interface RgbColor {
  r: number
  g: number
  b: number
  a?: number
}

export interface HslColor {
  h: number
  s: number
  l: number
  a?: number
}

export interface ParsedColor {
  format: ColorFormat
  rgb?: RgbColor
  hsl?: HslColor
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.replace('#', '')
  if (clean.length === 6) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
    }
  }
  if (clean.length === 8) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
      a: parseInt(clean.substring(6, 8), 16) / 255,
    }
  }
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    }
  }
  if (clean.length === 4) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
      a: parseInt(clean[3] + clean[3], 16) / 255,
    }
  }
  return null
}

export function rgbToHex(r: number, g: number, b: number, a?: number): string {
  const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')
  if (a !== undefined && a < 1) {
    return `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(Math.round(a * 255))}`
  }
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function rgbToHsl(r: number, g: number, b: number, a?: number): HslColor {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break
      case g: h = ((b - r) / d + 2) / 6; break
      case b: h = ((r - g) / d + 4) / 6; break
    }
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100), a }
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  h /= 360; s /= 100; l /= 100
  let r: number, g: number, b: number

  if (s === 0) {
    r = g = b = l
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }

  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) }
}

export function parseColor(color: string): ParsedColor | null {
  const hexMatch = color.match(/^#([0-9a-fA-F]{3,4}){1,2}$/)
  if (hexMatch) {
    const hex = color.slice(1)
    const rgb = hexToRgb(color)
    const format = hex.length === 3 ? 'hex' : hex.length === 4 ? 'hexa' : hex.length === 6 ? 'hex' : 'hexa'
    return { format, rgb: rgb ? { ...rgb, a: hex.length === 4 || hex.length === 8 ? (rgb.a ?? 1) : 1 } : undefined }
  }

  const rgbMatch = color.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/)
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1])
    const g = parseInt(rgbMatch[2])
    const b = parseInt(rgbMatch[3])
    const a = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1
    const format = rgbMatch[4] !== undefined ? 'rgba' : 'rgb'
    return { format, rgb: { r, g, b, a }, hsl: rgbToHsl(r, g, b, a) }
  }

  const hslMatch = color.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?\s*(?:,\s*([\d.]+)\s*)?\)$/)
  if (hslMatch) {
    const h = parseInt(hslMatch[1])
    const s = parseInt(hslMatch[2])
    const l = parseInt(hslMatch[3])
    const a = hslMatch[4] !== undefined ? parseFloat(hslMatch[4]) : 1
    const format = hslMatch[4] !== undefined ? 'hsla' : 'hsl'
    const rgb = hslToRgb(h, s, l)
    return { format, rgb: { ...rgb, a }, hsl: { h, s, l, a } }
  }

  return null
}

export function convertColor(color: string, targetFormat: ColorFormat): string {
  const parsed = parseColor(color)
  if (!parsed || !parsed.rgb) return color

  const { r, g, b, a } = parsed.rgb
  switch (targetFormat) {
    case 'hex': return rgbToHex(r, g, b)
    case 'hexa': return rgbToHex(r, g, b, a ?? 1)
    case 'rgb': return `rgb(${r}, ${g}, ${b})`
    case 'rgba': return `rgba(${r}, ${g}, ${b}, ${a ?? 1})`
    case 'hsl': {
      const hsl = rgbToHsl(r, g, b)
      return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
    }
    case 'hsla': {
      const hsl = rgbToHsl(r, g, b, a ?? 1)
      return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a ?? 1})`
    }
    default: return color
  }
}

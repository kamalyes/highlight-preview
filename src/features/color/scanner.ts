import { TextDocument } from 'vscode'
import { ColorItem, ColorFormat } from '@/core/types'
import { COLOR_REGEX, NAMED_COLORS } from '@/core/constants'
import { scanLines, hexToRgb, parseColor, convertColor, rgbToHex } from '@/utils'

export class ColorScanner {
  scanDocument(document: TextDocument): ColorItem[] {
    const text = document.getText()
    const items: ColorItem[] = []

    const matches = scanLines(text, COLOR_REGEX)
    for (const m of matches) {
      const colorStr = m.match
      const parsed = parseColor(colorStr)
      if (parsed) {
        items.push({
          color: colorStr,
          format: parsed.format,
          file: document.uri.fsPath,
          line: m.line,
          column: m.column,
          endColumn: m.endColumn,
          rgb: parsed.rgb,
          hsl: parsed.hsl,
        })
      }
    }

    const namedColorRegex = /\b(aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen)\b/gi
    const namedMatches = scanLines(text, namedColorRegex)
    for (const m of namedMatches) {
      const name = m.match.toLowerCase()
      const hex = NAMED_COLORS[name]
      if (hex) {
        const rgb = hexToRgb(hex)
        items.push({
          color: name,
          format: 'named',
          file: document.uri.fsPath,
          line: m.line,
          column: m.column,
          endColumn: m.endColumn,
          rgb: rgb ? { ...rgb, a: 1 } : undefined,
        })
      }
    }

    return items
  }

  convertColor(color: string, targetFormat: ColorFormat): string {
    return convertColor(color, targetFormat)
  }

  rgbToHex(r: number, g: number, b: number, a?: number): string {
    return rgbToHex(r, g, b, a)
  }
}

/* Minimal YAML stringify/parse — flat values, one/two levels of nesting,
   arrays of scalars or flat objects. Not a full YAML implementation, just
   enough for tile-config shapes (see components.ts's DEFAULT_CONFIG). */

function yamlScalar(v: any): string {
  if (typeof v === 'string') {
    if (v === '' || /[:#[\]{}\n]/.test(v) || /^\s|\s$/.test(v)) return JSON.stringify(v)
    return v
  }
  return String(v)
}

export function yamlStringify(val: any, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (Array.isArray(val)) {
    if (val.length === 0) return pad + '[]\n'
    return val.map((item) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const entries = Object.entries(item)
        return entries.map(([k, v], i) => {
          const prefix = i === 0 ? pad + '- ' : pad + '  '
          if (v && typeof v === 'object') return prefix + k + ':\n' + yamlStringify(v, indent + 2)
          return prefix + k + ': ' + yamlScalar(v)
        }).join('\n')
      }
      return pad + '- ' + yamlScalar(item)
    }).join('\n') + '\n'
  }
  return Object.entries(val).map(([k, v]) => {
    if (v && typeof v === 'object') return pad + k + ':\n' + yamlStringify(v, indent + 1)
    return pad + k + ': ' + yamlScalar(v)
  }).join('\n') + '\n'
}

function yamlParseScalar(s: string): any {
  if (s === '') return ''
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === '[]') return []
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
  if (s.startsWith('"') && s.endsWith('"')) { try { return JSON.parse(s) } catch { return s.slice(1, -1) } }
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1)
  return s
}

export function yamlParse(text: string): any {
  const rawLines = text.split('\n')
  const lines: string[] = []
  rawLines.forEach((l) => { if (l.trim() !== '' && !l.trim().startsWith('#')) lines.push(l.replace(/\t/g, '  ')) })
  let idx = 0
  const indentOf = (l: string) => l.match(/^ */)![0].length
  function parseBlock(indent: number): any {
    if (idx >= lines.length || indentOf(lines[idx]) < indent) return {}
    const isList = lines[idx].trim().startsWith('-')
    if (isList) {
      const arr: any[] = []
      while (idx < lines.length && indentOf(lines[idx]) === indent && lines[idx].trim().startsWith('-')) {
        const content = lines[idx].trim().slice(1).trim()
        if (content === '') { idx++; arr.push(parseBlock(indent + 2)); continue }
        const kvMatch = content.match(/^([\w.-]+):\s*(.*)$/)
        if (kvMatch) {
          const itemIndent = indent + 2
          const obj: Record<string, any> = {}
          obj[kvMatch[1]] = kvMatch[2] === '' ? null : yamlParseScalar(kvMatch[2])
          idx++
          if (obj[kvMatch[1]] === null) obj[kvMatch[1]] = parseBlock(itemIndent + 2)
          while (idx < lines.length && indentOf(lines[idx]) === itemIndent && !lines[idx].trim().startsWith('- ') && lines[idx].trim() !== '-') {
            const line = lines[idx].trim()
            const m = line.match(/^([\w.-]+):\s*(.*)$/)
            if (m) {
              if (m[2] === '') { idx++; obj[m[1]] = parseBlock(itemIndent + 2); continue }
              obj[m[1]] = yamlParseScalar(m[2])
            }
            idx++
          }
          arr.push(obj)
        } else {
          arr.push(yamlParseScalar(content))
          idx++
        }
      }
      return arr
    }
    const obj: Record<string, any> = {}
    while (idx < lines.length && indentOf(lines[idx]) === indent) {
      const line = lines[idx].trim()
      const m = line.match(/^([\w.-]+):\s*(.*)$/)
      if (!m) { idx++; continue }
      const key = m[1], rest = m[2]
      idx++
      obj[key] = rest === '' ? parseBlock(indent + 2) : yamlParseScalar(rest)
    }
    return obj
  }
  const result = parseBlock(0)
  if (typeof result !== 'object' || result === null) throw new Error('YAML muss ein Objekt (key: value) ergeben.')
  return result
}

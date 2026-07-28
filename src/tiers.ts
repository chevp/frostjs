import type { LinkT, NodeT, Side } from './types'
import type { Point, Rect } from './geometry'
import { sideNormal } from './geometry'

export function trueRootOf(nodes: NodeT[], n: NodeT): NodeT {
  let cur = n
  while (cur.parent) {
    const p = nodes.find((x) => x.id === cur.parent)
    if (!p) break
    cur = p
  }
  return cur
}

export function groupIdOf(nodes: NodeT[], n: NodeT): string {
  const root = trueRootOf(nodes, n)
  if (n.id === root.id) return root.id
  let cur = n
  while (cur.parent !== root.id) cur = nodes.find((x) => x.id === cur.parent)!
  return cur.id
}

export function computeGroups(nodes: NodeT[]): Record<string, { ids: string[]; repNode: NodeT }> {
  const groups: Record<string, { ids: string[]; repNode: NodeT }> = {}
  nodes.forEach((n) => {
    const gid = groupIdOf(nodes, n)
    if (!groups[gid]) groups[gid] = { ids: [], repNode: nodes.find((x) => x.id === gid)! }
    groups[gid].ids.push(n.id)
  })
  return groups
}

export function groupRect(nodes: NodeT[], ids: string[], pad: number): Rect {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
  ids.forEach((id) => {
    const n = nodes.find((x) => x.id === id)!
    x1 = Math.min(x1, n.x); y1 = Math.min(y1, n.y)
    x2 = Math.max(x2, n.x + 186); y2 = Math.max(y2, n.y + 132)
  })
  return { x1: x1 - pad, y1: y1 - pad, x2: x2 + pad, y2: y2 + pad }
}

export function rectSideCenter(r: Rect, side: Side): Point {
  switch (side) {
    case 'top': return { x: (r.x1 + r.x2) / 2, y: r.y1 }
    case 'bottom': return { x: (r.x1 + r.x2) / 2, y: r.y2 }
    case 'left': return { x: r.x1, y: (r.y1 + r.y2) / 2 }
    case 'right': return { x: r.x2, y: (r.y1 + r.y2) / 2 }
  }
}

export interface RectSideMatch { outSide: Side; inSide: Side; dist: number }

export function bestSidesRect(ra: Rect, rb: Rect): RectSideMatch {
  const SIDES: Side[] = ['top', 'right', 'bottom', 'left']
  let best: RectSideMatch | null = null
  SIDES.forEach((outSide) => {
    const outC = rectSideCenter(ra, outSide), outN = sideNormal(outSide)
    SIDES.forEach((inSide) => {
      const inC = rectSideCenter(rb, inSide), inN = sideNormal(inSide)
      const toB = { x: inC.x - outC.x, y: inC.y - outC.y }
      const dOut = outN.x * toB.x + outN.y * toB.y
      const dIn = inN.x * -toB.x + inN.y * -toB.y
      if (dOut <= 0 || dIn <= 0) return
      const dist = Math.hypot(toB.x, toB.y)
      if (!best || dist < best.dist) best = { outSide, inSide, dist }
    })
  })
  if (!best) {
    SIDES.forEach((outSide) => SIDES.forEach((inSide) => {
      const outC = rectSideCenter(ra, outSide), inC = rectSideCenter(rb, inSide)
      const dist = Math.hypot(inC.x - outC.x, inC.y - outC.y)
      if (!best || dist < (best as RectSideMatch).dist) best = { outSide, inSide, dist }
    }))
  }
  return best!
}

export function groupEdgeCounts(nodes: NodeT[], links: LinkT[]): Record<string, number> {
  const edgeMap: Record<string, number> = {}
  links.forEach((l) => {
    const a = nodes.find((x) => x.id === l.from), b = nodes.find((x) => x.id === l.to)
    if (!a || !b) return
    const ga = groupIdOf(nodes, a), gb = groupIdOf(nodes, b)
    if (ga === gb) return
    const key = ga + '→' + gb
    edgeMap[key] = (edgeMap[key] || 0) + 1
  })
  return edgeMap
}

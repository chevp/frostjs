import type { Dir, LinkT, NodeT, Side } from './types'
import { maxOutOf } from './components'

export const NODE_W = 186
export const NODE_H = 132
export const SIDES: Side[] = ['top', 'right', 'bottom', 'left']
export const PORT_PITCH = 15

export interface Point { x: number; y: number }

export function sideNormal(side: Side): Point {
  return { top: { x: 0, y: -1 }, right: { x: 1, y: 0 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 } }[side]
}

export function sideCenter(side: Side): Point {
  switch (side) {
    case 'top': return { x: NODE_W / 2, y: 0 }
    case 'bottom': return { x: NODE_W / 2, y: NODE_H }
    case 'left': return { x: 0, y: NODE_H / 2 }
    case 'right': return { x: NODE_W, y: NODE_H / 2 }
  }
}

export function localPortPos(side: Side, idx: number, total: number): Point {
  const c = sideCenter(side)
  const off = (idx - (total - 1) / 2) * PORT_PITCH
  return side === 'top' || side === 'bottom' ? { x: c.x + off, y: c.y } : { x: c.x, y: c.y + off }
}

export interface Rect { x1: number; y1: number; x2: number; y2: number }

export function rectOf(n: NodeT): Rect {
  return { x1: n.x, y1: n.y, x2: n.x + NODE_W, y2: n.y + NODE_H }
}

export interface SideMatch { outSide: Side; inSide: Side; dist: number }

export function bestSides(a: NodeT, b: NodeT): SideMatch {
  let best: SideMatch | null = null
  SIDES.forEach((outSide) => {
    const outC = { x: a.x + sideCenter(outSide).x, y: a.y + sideCenter(outSide).y }
    const outN = sideNormal(outSide)
    SIDES.forEach((inSide) => {
      const inC = { x: b.x + sideCenter(inSide).x, y: b.y + sideCenter(inSide).y }
      const inN = sideNormal(inSide)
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
      const outC = { x: a.x + sideCenter(outSide).x, y: a.y + sideCenter(outSide).y }
      const inC = { x: b.x + sideCenter(inSide).x, y: b.y + sideCenter(inSide).y }
      const dist = Math.hypot(inC.x - outC.x, inC.y - outC.y)
      if (!best || dist < (best as SideMatch).dist) best = { outSide, inSide, dist }
    }))
  }
  return best!
}

export type PortMap = Record<string, Record<Side, Record<Dir, LinkT[]>>>

export interface LinkSide { link: LinkT; outSide: Side; inSide: Side }

export function computePorts(nodes: NodeT[], links: LinkT[]): { map: PortMap; linkSides: LinkSide[] } {
  const map: PortMap = {}
  nodes.forEach((n) => {
    map[n.id] = {} as Record<Side, Record<Dir, LinkT[]>>
    SIDES.forEach((s) => (map[n.id][s] = { in: [], out: [] }))
  })
  const linkSides: LinkSide[] = links.map((l) => {
    const a = nodes.find((x) => x.id === l.from), b = nodes.find((x) => x.id === l.to)
    if (!a || !b) return null
    const s = bestSides(a, b)
    return { link: l, outSide: s.outSide, inSide: s.inSide }
  }).filter((x): x is LinkSide => x !== null)
  linkSides.forEach((ls) => {
    map[ls.link.from][ls.outSide].out.push(ls.link)
    map[ls.link.to][ls.inSide].in.push(ls.link)
  })
  Object.keys(map).forEach((id) => {
    SIDES.forEach((side) => (['in', 'out'] as Dir[]).forEach((dir) => {
      const arr = map[id][side][dir]
      const key = side === 'top' || side === 'bottom' ? 'x' : 'y'
      arr.sort((l1, l2) => {
        const o1 = nodes.find((x) => x.id === (dir === 'out' ? l1.to : l1.from))!
        const o2 = nodes.find((x) => x.id === (dir === 'out' ? l2.to : l2.from))!
        return (o1 as any)[key] - (o2 as any)[key]
      })
    }))
  })
  return { map, linkSides }
}

export interface SlotInfo { arr: LinkT[]; total: number }

export function sideSlotInfo(node: NodeT, side: Side, dir: Dir, map: PortMap): SlotInfo {
  const arr = map[node.id][side][dir]
  if (dir === 'in') return { arr, total: arr.length + 1 }
  const maxOut = maxOutOf(node)
  if (maxOut === 0) return { arr, total: 0 }
  const capped = arr.length >= maxOut
  return { arr, total: capped ? arr.length : arr.length + 1 }
}

export function portSlotLocal(node: NodeT, side: Side, dir: Dir, idxWithinDir: number, map: PortMap): Point {
  const inInfo = sideSlotInfo(node, side, 'in', map)
  const outInfo = sideSlotInfo(node, side, 'out', map)
  const total = inInfo.total + outInfo.total
  const idx = dir === 'in' ? idxWithinDir : inInfo.total + idxWithinDir
  return localPortPos(side, idx, total)
}

export function portSlotWorld(node: NodeT, side: Side, dir: Dir, idxWithinDir: number, map: PortMap): Point {
  const p = portSlotLocal(node, side, dir, idxWithinDir, map)
  return { x: node.x + p.x, y: node.y + p.y }
}

export function bowAmt(dist: number): number {
  return Math.max(26, Math.min(85, dist * 0.5))
}

export function directPath(a: Point, na: Point, b: Point, nb: Point): { c1: Point; c2: Point } {
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  const bow = bowAmt(dist)
  const c1 = { x: a.x + na.x * bow, y: a.y + na.y * bow }
  const c2 = { x: b.x + nb.x * bow, y: b.y + nb.y * bow }
  return { c1, c2 }
}

export function cubicPoint(a: Point, c1: Point, c2: Point, b: Point, t: number): Point {
  const mt = 1 - t
  const x = mt * mt * mt * a.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * b.x
  const y = mt * mt * mt * a.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * b.y
  return { x, y }
}

function pointInRect(p: Point, r: Rect, pad: number): boolean {
  return p.x > r.x1 - pad && p.x < r.x2 + pad && p.y > r.y1 - pad && p.y < r.y2 + pad
}

function findBlockingNode(nodes: NodeT[], a: Point, c1: Point, c2: Point, b: Point, excludeIds: string[]): NodeT | null {
  for (let t = 0.14; t <= 0.86; t += 0.08) {
    const p = cubicPoint(a, c1, c2, b, t)
    for (const n of nodes) {
      if (excludeIds.includes(n.id)) continue
      if (pointInRect(p, rectOf(n), 4)) return n
    }
  }
  return null
}

function bentPath(a: Point, na: Point, b: Point, nb: Point, blocker: NodeT): string {
  const bow = bowAmt(Math.hypot(b.x - a.x, b.y - a.y)) * 0.6
  const c1a = { x: a.x + na.x * bow, y: a.y + na.y * bow }
  const c2b = { x: b.x + nb.x * bow, y: b.y + nb.y * bow }
  const dx = b.x - a.x, dy = b.y - a.y, M = 16
  const R = rectOf(blocker)
  let W: Point
  if (Math.abs(dy) >= Math.abs(dx)) {
    const leftX = R.x1 - M, rightX = R.x2 + M, avgX = (a.x + b.x) / 2
    W = { x: Math.abs(avgX - leftX) < Math.abs(avgX - rightX) ? leftX : rightX, y: (a.y + b.y) / 2 }
  } else {
    const topY = R.y1 - M, botY = R.y2 + M, avgY = (a.y + b.y) / 2
    W = { x: (a.x + b.x) / 2, y: Math.abs(avgY - topY) < Math.abs(avgY - botY) ? topY : botY }
  }
  const c1w = { x: W.x - dx * 0.12, y: W.y - dy * 0.12 }
  const c2w = { x: W.x + dx * 0.12, y: W.y + dy * 0.12 }
  return `M ${a.x} ${a.y} C ${c1a.x} ${c1a.y}, ${c1w.x} ${c1w.y}, ${W.x} ${W.y} ` +
         `C ${c2w.x} ${c2w.y}, ${c2b.x} ${c2b.y}, ${b.x} ${b.y}`
}

export function buildPath(nodes: NodeT[], a: Point, na: Point, b: Point, nb: Point, excludeIds: string[]): string {
  const { c1, c2 } = directPath(a, na, b, nb)
  const blocker = findBlockingNode(nodes, a, c1, c2, b, excludeIds)
  if (!blocker) return `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`
  return bentPath(a, na, b, nb, blocker)
}

export function wouldCycle(links: LinkT[], fromId: string, toId: string): boolean {
  const seen = new Set([toId]); const stack = [toId]
  while (stack.length) {
    const cur = stack.pop()!
    if (cur === fromId) return true
    links.filter((l) => l.from === cur).forEach((l) => { if (!seen.has(l.to)) { seen.add(l.to); stack.push(l.to) } })
  }
  return false
}

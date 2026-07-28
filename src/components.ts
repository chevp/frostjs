import type { CompDef, NodeT } from './types'

export const COMPONENTS: CompDef[] = [
  { kind: 'text',    name: 'Text',       icon: 'T',  gradient: 'linear-gradient(135deg,#60a5fa,#3b82f6)' },
  { kind: 'heading', name: 'Heading',    icon: 'H',  gradient: 'linear-gradient(135deg,#818cf8,#6366f1)' },
  { kind: 'image',   name: 'Bild',       icon: '🖼', gradient: 'linear-gradient(135deg,#f472b6,#ec4899)', maxOut: 0 },
  { kind: 'button',  name: 'Button',     icon: '▭',  gradient: 'linear-gradient(135deg,#fb923c,#f97316)', maxOut: 0 },
  { kind: 'chart',   name: 'Chart',      icon: '📈', gradient: 'linear-gradient(135deg,#4ade80,#22c55e)' },
  { kind: 'table',   name: 'Tabelle',    icon: '▦',  gradient: 'linear-gradient(135deg,#2dd4bf,#14b8a6)' },
  { kind: 'list',    name: 'Liste',      icon: '≡',  gradient: 'linear-gradient(135deg,#a78bfa,#8b5cf6)' },
  { kind: 'map',     name: 'Karte',      icon: '🗺', gradient: 'linear-gradient(135deg,#34d399,#10b981)' },
  { kind: 'form',    name: 'Formular',   icon: '📝', gradient: 'linear-gradient(135deg,#fbbf24,#f59e0b)' },
  { kind: 'video',   name: 'Video',      icon: '▶',  gradient: 'linear-gradient(135deg,#f87171,#ef4444)', maxOut: 0 },
  { kind: 'badge',   name: 'Badge',      icon: '●',  gradient: 'linear-gradient(135deg,#e879f9,#d946ef)', maxOut: 0 },
  { kind: 'nav',     name: 'Navigation', icon: '☰',  gradient: 'linear-gradient(135deg,#93c5fd,#60a5fa)' },
]

export function compByKind(k: string): CompDef | undefined {
  return COMPONENTS.find((c) => c.kind === k)
}

export function maxOutOf(node: NodeT): number {
  const c = node.comp ? compByKind(node.comp) : undefined
  return c && c.maxOut !== undefined ? c.maxOut : Infinity
}

export function isRootNode(n: NodeT): boolean {
  return n.parent === null
}

export function isLeafNode(nodes: NodeT[], n: NodeT): boolean {
  return !nodes.some((x) => x.parent === n.id)
}

const NODE_W = 186

export function mainAdapterNodes(nodes: NodeT[]): { inNodeId: string | null; outNodeId: string | null } {
  const rootCandidates = nodes.filter(isRootNode)
  const inNodeId = rootCandidates.length ? rootCandidates.reduce((a, b) => (a.x <= b.x ? a : b)).id : null
  const leafCandidates = nodes.filter((n) => isLeafNode(nodes, n) && maxOutOf(n) !== 0)
  const outNodeId = leafCandidates.length ? leafCandidates.reduce((a, b) => (a.x + NODE_W >= b.x + NODE_W ? a : b)).id : null
  return { inNodeId, outNodeId }
}

export const DEFAULT_CONFIG: Record<string, () => any> = {
  text:    () => ({ content: 'Lorem ipsum dolor sit amet.', align: 'left', size: 'md' }),
  heading: () => ({ text: 'Überschrift', level: 2, align: 'left' }),
  image:   () => ({ src: 'https://picsum.photos/600/400', alt: 'Platzhalterbild', fit: 'cover' }),
  button:  () => ({ label: 'Klicken', variant: 'primary', action: 'navigate:/' }),
  chart:   () => ({ type: 'line', dataSource: 'sales.csv', legend: true }),
  table:   () => ({ columns: ['Name', 'Wert'], pageSize: 10, sortable: true }),
  list:    () => ({ ordered: false, items: ['Punkt 1', 'Punkt 2', 'Punkt 3'] }),
  map:     () => ({ lat: 47.37, lng: 8.54, zoom: 12, marker: true }),
  form:    () => ({ submitLabel: 'Senden', fields: [{ name: 'email', type: 'email', required: true }, { name: 'message', type: 'textarea', required: false }] }),
  video:   () => ({ src: 'clip.mp4', autoplay: false, loop: false }),
  badge:   () => ({ text: 'Neu', color: 'teal' }),
  nav:     () => ({ orientation: 'vertical', items: ['Start', 'Produkte', 'Kontakt'] }),
}

export function defaultConfigFor(kind: string): any {
  const f = DEFAULT_CONFIG[kind]
  return f ? f() : {}
}

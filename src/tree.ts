import type { NodeT } from './types'

export function leafPath(nodes: NodeT[], id: string): string {
  const parts: string[] = []
  let n: NodeT | undefined = nodes.find((x) => x.id === id)
  while (n) {
    parts.unshift(n.name)
    n = n.parent ? nodes.find((x) => x.id === n!.parent) : undefined
  }
  return parts.join(' › ')
}

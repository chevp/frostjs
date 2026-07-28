export interface NodeT {
  id: string
  name: string
  x: number
  y: number
  parent: string | null
  comp: string | null
}

export interface LinkT {
  id: string
  from: string
  to: string
}

export interface CompDef {
  kind: string
  name: string
  icon: string
  gradient: string
  maxOut?: number
}

export type Side = 'top' | 'right' | 'bottom' | 'left'
export type Dir = 'in' | 'out'

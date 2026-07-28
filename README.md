# frostjs

Framework-agnostic core of the `frostjs-graph` tile-tree graph editor —
node/port/wire geometry, tier-2 (macro) grouping, the component palette
defaults, and a minimal YAML reader/writer for per-tile config. No DOM,
no Vue; pure functions over plain `NodeT[]` / `LinkT[]` data.

Used by [`frostjs-graph`](https://github.com/chevp/frostjs-graph), which
wraps this in a Vue 3 component.

## Install

```bash
npm install github:chevp/frostjs#v1.0.0
```

This installs directly from the tagged commit and builds `dist/`
automatically via a `prepare` script.

## Usage

```ts
import { computePorts, buildPath, yamlStringify, COMPONENTS } from '@frostjs/frostjs'

const { map, linkSides } = computePorts(nodes, links)
```

See `src/index.ts` for the full list of exports:

- `types` — `NodeT`, `LinkT`, `CompDef`, `Side`, `Dir`
- `components` — `COMPONENTS`, `compByKind`, `maxOutOf`, `defaultConfigFor`, `mainAdapterNodes`
- `yaml` — `yamlStringify`, `yamlParse`
- `geometry` — `computePorts`, `sideSlotInfo`, `portSlotLocal`/`portSlotWorld`, `buildPath`, `wouldCycle`
- `tiers` — `computeGroups`, `groupRect`, `bestSidesRect`, `groupEdgeCounts` (tier-2 macro view)
- `tree` — `leafPath`

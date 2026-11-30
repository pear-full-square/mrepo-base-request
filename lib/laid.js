// What a package's setup lays into an mrepo (its mrepo/ part), one rule for
// the deploy's lay (mrepo-base-boot) and the runtime's runtime/lay: the
// files of the layers it brings, as they are, its variants among them;
// its runtime config only from the package that defines the mrepo; and
// what is data converted to records as it crosses in (base-docs-avro,
// "base runs on data change records"):
//   isRuntimeConfig(path)  runtime config, laid from the last package of a
//                          list only: what it drops into the runtime layer
//                          (runtime/*), the link to the schema registry
//                          (avro/registry/*) and the links' index
//                          (links/*); a layer's own .layer.json not
//   laidRecord(path, bytes)
//                          a laid record, at any position: a JSON object, a
//                          record not yet in its topic (its topic a string,
//                          its offset null, its value's type named in its
//                          headers); else null
//   laying(files, clock)   [[path, bytes]] as they are laid: each laid
//                          record stamped with its offset (clock(): a
//                          tick-like function) and written under it in its
//                          topic's folder; the hook files (runtime/hooks/
//                          <transition>.haicc) one record of the hooks
//                          topic; the rest as they are. In path order, so a
//                          clock gives the same offsets every time
//                          (paths relative to mrepo/, no leading slash)
import { dirname } from 'bare-path'
import { nameOf } from 'mycelium-topic-folder'
import { hookFileOf, hooksRecord, HOOKS } from './hooks.js'

export const isRuntimeConfig = p => ['runtime/', 'avro/registry/', 'links/'].some(l => p.startsWith(l)) && !p.endsWith('/.layer.json') && !p.endsWith('README.md')

export function laidRecord (p, bytes) {
  if (!p.endsWith('.json')) return null
  let r
  // catch: not JSON: no record, a file as any other
  try { r = JSON.parse(bytes.toString()) } catch { return null }
  return r && typeof r === 'object' && !Array.isArray(r) && typeof r.topic === 'string' && r.offset === null && typeof r.headers?.valueType === 'string' ? r : null
}

const json = rec => Buffer.from(JSON.stringify(rec, null, 2) + '\n')

export function laying (files, clock) {
  const out = []
  const hooks = {}
  for (const [p, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const t = hookFileOf(p)
    if (t) { hooks[t] = bytes.toString(); continue }
    const r = laidRecord(p, bytes)
    if (r) { const offset = clock(); out.push([`${dirname(p)}/${nameOf(offset)}.json`, json({ ...r, offset })]); continue }
    out.push([p, bytes])
  }
  if (Object.keys(hooks).length) { const offset = clock(); out.push([`${HOOKS.slice(1)}/${nameOf(offset)}.json`, json(hooksRecord(hooks, offset))]) }
  return out
}

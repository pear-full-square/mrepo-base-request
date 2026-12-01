// Records in a layer of the repository (a git branch): one JSON document a
// record, <name>.json, its name its offset (13 digits). Read from the
// repository as it stands; each write one commit, by the store's single
// writer (the runtime).
// A streaming layer (the runtime's own streams, what only grows: the haicc
// plane's inbox and outbox, request/done, the XPath log) keeps its records
// in buckets, as a streaming folder does (mycelium-topic-folder):
// /<layer>/17953/179531/<name>.json, the levels [5, 6]; a record is named
// by its offset alone. Internal code: its storage hardcoded, its records
// type checked at build time; no config, no variant read (the human,
// 2026-12-01: "this is internal code that should watch the folder,
// doesn't need xpath - hardcoded"). The others (pending, execute: a
// handful of records) are flat, the same names.
import { json } from 'mycelium-value'
import { placeOf, isOffset, BUCKETS } from 'mycelium-topic-folder'

// (the boxes' layers: lib/boxes.js's INBOX_LAYER, OUTBOX_LAYER, written out
// here: boxes.js imports this file, so this one cannot import its names)
export const STREAMS = ['haicc/inbox', 'haicc/outbox', 'request/done']
// A streaming layer's config, as the runtime writes it where it makes the
// layer itself: its mode, what it is for; null for a layer that is none.
export const declarationOf = branch => (STREAMS.includes(branch)
  ? { mode: 'non-atomic', description: `The mrepo's ${branch}: its records, each under its offset.` }
  : null)

// A streaming layer's variant, as the runtime writes it where it makes the
// layer itself (the runtime package lays the same in every mrepo): what is
// at its position, a stream's record carrying a request; null for a layer
// that is none.
export const STREAM_TYPE = 'haiccing/base-package-runtime/request/stream/record'
export const variantOf = branch => (STREAMS.includes(branch) ? { type: STREAM_TYPE } : null)

export const AUTHOR = { name: 'mrepo', email: 'mrepo@localhost' }
// A layer's config (its mode, what it is for), committed with it when it is
// built from its structure: not one of its records.
export const CONFIG = '.layer'

// The names a layer's commits added, in the order of its commit chain (first
// parent, from its first commit to its head); within one commit, by name.
// Remembered per backend and layer: when the head moves, only the new commits
// are walked (back to the head walked last); the whole chain once, after a
// start.
const remembered = new WeakMap()
async function arrivals (backend, branch) {
  const head = Object.fromEntries(await backend.listBranches())[branch]
  if (!head) return []
  const memo = remembered.get(backend) ?? remembered.set(backend, new Map()).get(backend)
  const known = memo.get(branch)
  if (known?.head === head) return known.order
  const fresh = []
  let base = null
  for (let c = head; c;) {
    if (known && c === known.head) { base = known; break }
    const commit = await backend.readCommit(c)
    fresh.push(commit)
    c = commit.parents[0]
  }
  const namesOf = async tree => new Set((await backend.readTree(tree)).filter(e => e.type === 'blob' && e.name.endsWith('.json') && !e.name.startsWith('.')).map(e => e.name.slice(0, -'.json'.length)))
  const order = base ? [...base.order] : []
  let before = base ? base.names : new Set()
  for (const commit of fresh.reverse()) {
    const now = await namesOf(commit.tree)
    order.push(...[...now].filter(n => !before.has(n)).sort())
    before = now
  }
  memo.set(branch, { head, order, names: before })
  return order
}

// A layer's levels where it is one of the runtime's streams, null where it
// is not: hardcoded (STREAMED), the levels [5, 6]. (Their variants, laid by
// the runtime package and by ensure, are for code that does not know them:
// an XPath reading.)
export const STREAMED = [...STREAMS, 'xpath/log']
const levelsOf = (repo, branch) => (STREAMED.includes(branch) ? BUCKETS : null)

export function layer ({ repo, writer, backend }, branch) {
  // a record's document: in the layer (what a change writes), in the repository (what is read)
  const within = async name => { const levels = await levelsOf(repo, branch); return `/${levels ? placeOf(name, levels) : name}.json` }
  const pathOf = async name => `/${branch}${await within(name)}`
  const named = found => found.filter(([p, n]) => n.type === 'blob' && p.endsWith('.json'))
    .map(([p]) => p.slice(p.lastIndexOf('/') + 1, -'.json'.length)).filter(n => !n.startsWith('.'))
  const self = {
    branch,
    // (whether it streams: its records in folders by their offsets)
    streaming: async () => (await levelsOf(repo, branch)) !== null,
    pathOf,
    within,
    // The names it holds, in the order they arrived: a streaming layer's
    // natural order, its offsets ascending; another's, its commit chain.
    async arrived () {
      if (await self.streaming()) return self.list()
      const here = new Set(await self.list())
      return [...new Set((await arrivals(backend, branch)).filter(n => here.has(n)))]
    },
    // (after: a streaming layer's names greater than this one: past a pointer)
    async list ({ after = null } = {}) {
      const levels = await levelsOf(repo, branch)
      if (!levels) return named(await repo.select(`/${branch}/*`)).sort()
      const depth = levels.length
      // catch: a bucket that is none (no tree there): nothing in it
      if (after === null) return named(await repo.select(`/${branch}${'/*'.repeat(depth + 1)}`).catch(() => [])).filter(isOffset).sort()
      // past a pointer: only the folders from its own on are walked (a
      // folder named by the pointer's first digits, or after them)
      const walk = async (at, i) => {
        // catch: as above
        const found = await repo.select(`${at}/*`).catch(() => [])
        if (i === depth) return named(found).filter(isOffset).filter(n => n > after)
        const from = after.slice(0, levels[i])
        const folders = found.filter(([, n]) => n.type === 'tree').map(([f]) => f.slice(f.lastIndexOf('/') + 1)).filter(d => d >= from).sort()
        const out = []
        for (const d of folders) out.push(...await walk(`${at}/${d}`, i + 1))
        return out
      }
      return (await walk(`/${branch}`, 0)).sort()
    },
    has: async name => (await repo.find(await pathOf(name))) !== null,
    read: async name => json.decode(await repo.read(await pathOf(name))),
    // (also: other documents of the layer written in the same commit, by
    // their path in it: { '.pointer': value })
    async put (name, value, message = `${name}`, also = {}) {
      const c = await writer.change(branch)
      await c.put(await within(name), json.encode(value))
      for (const [n, v] of Object.entries(also)) await c.put(`/${n}.json`, json.encode(v))
      return c.commit(message, { author: AUTHOR })
    },
    async remove (name, message = `${name} out`) {
      const c = await writer.change(branch)
      c.remove(await within(name))
      return c.commit(message, { author: AUTHOR })
    }
  }
  return self
}

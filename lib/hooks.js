// Hooks: what an mrepo runs on a status transition, its defining package's
// .haicc files (mrepo/runtime/hooks/<transition>.haicc), a file a
// transition, converted to one record as they are laid in: the runtime
// layer's hooks topic (/runtime/hooks), its value the document of the
// mrepo's hooks by transition (the runtime package's type hooks, { hooks:
// { <transition>: hook/script } }), each { text }, its lines simple
// commands, run where the mrepo is (`.`):
//   boot                                 run by the runtime as it starts
//   commission                           run by the runtime as it starts,
//                                        after boot: once, its deploy
//                                        waiting for it (the runtime starts
//                                        at a deploy only)
//   initialise, start, stop, shutdown    run by the service, each as it
//                                        makes that transition
//   decommission                         run at a teardown's start, before
//                                        the runtime is stopped
// Run through the mrepo's own inbox (lines.js), each line its own request.
//   hookOf(reader, transition) -> its text, null when there is none: the
//       topic's latest record read (a tombstone: none), by what it is given
//       (lib/latest.js, readLatest): an execution through exec.xpath (a
//       service transition's), a repository hardcoded (the runtime's start)
//   hookFileOf(path) -> the transition of a package's hook file
//       (runtime/hooks/<transition>.haicc, from its mrepo/), or null
//   hooksRecord(hooks, offset) -> the hooks' record, given { <transition>:
//       text }, its offset and timestamp both the offset
import { record } from 'mycelium-topic-folder'
import { readLatest } from './latest.js'

export const TRANSITIONS = ['boot', 'commission', 'initialise', 'start', 'stop', 'shutdown', 'decommission']
export const HOOKS = '/runtime/hooks'
export const HOOKS_TYPE = 'haiccing/base-package-runtime/hooks'
const FILE = /^runtime\/hooks\/([a-z]+)\.haicc$/
export const hookFileOf = p => FILE.exec(p)?.[1] ?? null
// (its offset and timestamp the same time, as it is laid: the same record every
// time from the same clock)
export const hooksRecord = (hooks, offset) => ({ ...record(HOOKS, HOOKS_TYPE, { hooks: Object.fromEntries(Object.entries(hooks).map(([t, text]) => [t, { text }])) }, offset), timestamp: new Date(offset).toISOString() })

export async function hookOf (reader, transition) {
  if (!TRANSITIONS.includes(transition)) throw new Error(`not a transition: ${transition} (${TRANSITIONS.join(', ')})`)
  return (await readLatest(reader, HOOKS))?.value?.hooks?.[transition]?.text ?? null
}

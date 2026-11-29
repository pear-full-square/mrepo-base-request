// mrepo-base-request: the request protocol, base variant
//. One pass over its data states, given the runtime's
// context ({ work, name, backend, repo, writer, seen, types }: read
// access to the repository, the writer held by the runtime, the types
// the mrepo holds, its avro layer's, as the runtime read them). A stream holds records
// (lib/record.js), one level: the transport's envelope around a request
// (lib/request.js), self-contained; each hand-over is a new record around
// the same request.
//   new records in the inbox      (the haicc plane's, haicc/inbox: its head
//   layer                         moved since it last looked: the records
//                                 after its pointer) checked (the inbox is
//                                 the root's validation point): its
//                                 envelope a record and its value a request,
//                                 as their types say (the mrepo's own,
//                                 strict); its form understood from
//                                 its line; its URI canonical, its protocol
//                                 and action offered there; then queued, in
//                                 request/pending/default, given its number;
//                                 else refused: the request returned failed,
//                                 saying why, in request/done, and sent back.
//                                 A completed request whose parent is here:
//                                 that parent's continuation, queued
//   request/execute empty         the next pending request moved in, on its
//                                 own branch (by its number); a continuation
//                                 added to its parent's branch
//   a returned request in         (execute returned it) in request/done, then
//   request/execute               cleared from request/execute; sent back:
//                                 in the outbox (haicc/outbox), when it names
//                                 where its answer goes (reply); a
//                                 continuation kept in done
// A request keeps its name through its moves; a restart finishes a move half
// done (in both: the old place cleared). The boxes (lib/boxes.js) are layers.
import { post, checkpoint, ensure, inboxFolder, inboxOf, outboxOf, hasInbox, drop, completed, offsetOf, queueOf, keyed, streamOf, PLANE, INBOX_LAYER, OUTBOX_LAYER, INBOX, OUTBOX } from './lib/boxes.js'
import { record, stamp, tick, guid, continuationOf, CEILING, logger, LEVELS, ALWAYS, DETAIL } from './lib/record.js'
import { FLAGS, LAYER, NONE, typed, MODES, flagsOf, sorted, layerOf, modeOf, chained, rewrites } from './lib/flags.js'
import { layer, AUTHOR, STREAMS, declarationOf } from './lib/layer.js'
import { nameOf } from 'mycelium-container-document'
import { json } from 'mycelium-value'
import { query } from 'mrepo-base-xpath'
import { viewOf, gitdirOf, setting, isWork, SETTING, MREPOS, SCRIPTS } from './lib/view.js'
import { relative, from, within, slashed, unslashed, segmented, joined, positionOf } from 'mycelium-uri'
import { interpret, read, carrying, layerFor, problems, passesOn, ROOT, MAIN, STANDING } from './lib/command.js'
import { hookOf, hookAt, HOOKS, TRANSITIONS } from './lib/hooks.js'
import { words, lineOf, parse, send, run as runLines } from './lib/lines.js'

export { follow } from './lib/follow.js'
import { asked, filled, understood, unread, noted, measured, returned, isReturned, STATUS } from './lib/request.js'
import { wrapped, opened, handed, needed } from './lib/attachment.js'

export { asked, filled, understood, unread, noted, measured, returned, isReturned, STATUS, wrapped, opened, handed, needed }
export { read, carrying, lineOf, NONE, typed, MREPOS, SCRIPTS, post, checkpoint, ensure, inboxFolder, inboxOf, outboxOf, hasInbox, drop, completed, offsetOf, queueOf, keyed, streamOf, nameOf, STREAMS, declarationOf, PLANE, INBOX_LAYER, OUTBOX_LAYER, INBOX, OUTBOX, record, stamp, tick, guid, continuationOf, CEILING, logger, LEVELS, ALWAYS, DETAIL, FLAGS, LAYER, MODES, flagsOf, sorted, layerOf, modeOf, chained, rewrites, problems, passesOn, layerFor, layer, AUTHOR, viewOf, gitdirOf, setting, isWork, SETTING, interpret, relative, from, within, slashed, unslashed, segmented, joined, positionOf, ROOT, MAIN, STANDING, hookOf, hookAt, HOOKS, TRANSITIONS, words, parse, send, runLines }

export const PENDING = 'request/pending/default'
export const EXECUTE = 'request/execute'
export const DONE = 'request/done'
// The types the pass checks with, by their URIs (the runtime package's).
export const TYPES = { record: 'haiccing/base-package-runtime/record', request: 'haiccing/base-package-runtime/request' }

// The runtime's data the check reads: the service state (where the mrepo
// has a service), the protocols the runtime loaded, their configs by name
// (ctx.protocols: { <protocol>: { actions: { <action>: { uris, states } } } }),
// and the active ones: those with their file in the protocols layer
// (/protocols/<protocol>.json, written by protocol/activate), by name.
export async function runtimeData ({ repo, protocols = null }) {
  // a document that may not be there: null then; one that is there and is
  // no document is an error (said as the request's: runtime data: ...)
  const read = async p => {
    const bytes = await repo.find(p)
    if (bytes === null) return null
    try { return JSON.parse(bytes.toString()) } catch (err) { throw new Error(`not a document: ${p}`, { cause: err }) }
  }
  const active = {}
  for (const [p] of await repo.select('/protocols/*')) {
    const name = p.slice(p.lastIndexOf('/') + 1)
    if (name.endsWith('.json') && name !== '.layer.json') active[name.slice(0, -5)] = await read(p) ?? {}
  }
  return { service: await read('/runtime/service.json'), protocols, active }
}

// A URI against a pattern of an action's config. Both are written where
// the outside stands, at main: segments, <name> any one, ** the rest (none
// too): `.`, <name>, swarms/**, **.
export function matches (pattern, uri) {
  const segments = x => (x === ROOT ? [] : x.split('/').filter(Boolean))
  const p = segments(pattern)
  const u = segments(uri)
  for (let i = 0; i < p.length; i++) {
    if (p[i] === '**') return true
    if (i >= u.length) return false
    if (!/^<.+>$/.test(p[i]) && p[i] !== u[i]) return false
  }
  return p.length === u.length
}

// What an action's config asks for and the request does not give: null, or
// `missing argument: <name>`.
//   target    a target is needed: the URI as it was written (its last
//             segment) is not `.`, the position itself (the mrepo, which
//             one cannot deploy or tear down); left out, it is `.`
//   args      the arguments by name, in order; one ending in ? is optional
export function missing (cfg, uri, args = []) {
  if (!cfg) return null
  if (cfg.target && uri.at(-1) === ROOT) return 'missing argument: target'
  for (const [i, n] of (cfg.args || []).entries()) {
    if (n.endsWith('?')) continue
    if (args?.[i] === undefined || args[i] === '') return `missing argument: ${n}`
  }
  return null
}

// A request checked: null when allowed, else why not.
//   always             a form, its URI an array of segments, each a
//                      relative URI in its canonical form
//   from outside       (the inbox's) its protocol loaded and its action
//                      configured, said with what is there when not; what
//                      the action's config asks for given (missing); its URI
//                      the prefix of its layer (main by default; another
//                      by its flag, layer=<name>) and what is written behind it (one
//                      segment, or a position in main and the URI written
//                      there), together a URI the config names (its
//                      patterns are written at main); and
//                      now (state: true, as it
//                      executes): its protocol active (nothing is by
//                      default: protocol/activate, from a hook), and an
//                      action that names its states (the service's own) in
//                      one of them
//   internal           the mrepo's own (not from the inbox: a hook, an
//                      action's): not asked whether active; what its
//                      action's config asks for given; its states where the
//                      action names them
// At the inbox neither the activation nor the state is checked (state:
// false): the queue may hold requests that change them first.
export function check (value, { service, protocols, active }, { state = true, internal = false } = {}) {
  if (!value || typeof value !== 'object') return 'not a request'
  let uri
  try { uri = segmented(value.uri) } catch (err) { return err.message }
  const { protocol, action } = value
  const cfg = protocols?.[protocol]?.actions?.[action]
  const now = () => (state && cfg?.states && service && !cfg.states.includes(service.state)) ? `not now: ${protocol} ${action} (the service is ${service.state})` : null
  if (internal) return missing(cfg, uri, value.args) ?? now()
  if (!protocols?.[protocol]) return `no protocol: ${protocol} (${Object.keys(active ?? {}).sort().join(', ')})`
  if (!cfg) return `no action: ${protocol} ${action} (${Object.keys(protocols[protocol].actions ?? {}).sort().join(', ')})`
  // (before its URI is looked at: a target left out is the position itself
  // and would only be said not offered there)
  const lacks = missing(cfg, uri, value.args)
  if (lacks) return lacks
  // (the layer it stands at: main by default, another by its flag)
  const at = layerFor(value, protocols)
  const inLayer = uri.length >= 2 && uri[0] === at ? joined(uri.slice(1)) : null
  if (inLayer === null || !(cfg.uris || []).some(p => matches(p, inLayer))) return `not offered: ${protocol} ${action} at ${inLayer ?? joined(uri)}`
  if (!state) return null
  if (!active?.[protocol]) return `not now: ${protocol} ${action} (${protocol} is not active${service ? `; the service is ${service.state}` : ''})`
  return now()
}

// A request returned, sent back: in the outbox (haicc/outbox), a record
// around it, its topic the plane's outbox (/haicc/outbox), when it names
// where its answer goes.
async function sendBack (ctx, name, request) {
  if (!request.reply) return
  await ensure(ctx, OUTBOX_LAYER)
  const rec = record(OUTBOX, request, Number(name))
  await layer(ctx, OUTBOX_LAYER).put(name, rec, `Output ${name}`)
  // Then its working folder: the record, for a subscriber watching it (git
  // first: the folder follows the record). Written whole, renamed into
  // place; the folder made if missing.
  if (ctx.dir) outboxOf(ctx.dir).put(Number(name), rec)
}

const branches = async ctx => Object.fromEntries(await ctx.backend.listBranches())

// What is said of a request refused: the outcome first, then why, a fact
// a line.
export const refusal = (...why) => ['Refused, nothing run.', ...why].join('\n')
export const unrunLines = why => ['Not run: its flags.', ...why].join('\n')

// What is wrong with something given as a record around a request, by the
// declared types, strict: the envelope (the record without its value) and
// its value, each checked by the types the mrepo holds (ctx.types, its avro
// layer's). -> the lines; [] when nothing is. Its types not held: said, an
// mrepo takes nothing in without them.
export function wrong (ctx, rec) {
  const missing = Object.values(TYPES).filter(t => !ctx.types?.held.includes(t))
  if (missing.length) return [`its types are not held here: ${missing.join(', ')} (the mrepo's avro layer; nothing is taken in without them)`]
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return ['not a record']
  const { value, ...envelope } = rec
  const said = (what, type, v) => { const r = ctx.types.valid(type, v); return r.valid ? [] : r.problems.map(p => `not a ${what} (${type}): ${p.at || '.'}, expected ${p.expected}`) }
  return [...said('record', TYPES.record, envelope), ...said('request', TYPES.request, value)]
}

// A request refused: returned failed, saying why; in request/done, sent
// back; from the inbox, the pointer past it.
async function refuse (ctx, name, request, message, origin, label = 'Refused') {
  const refused = returned(request, 'failed', message)
  await layer(ctx, DONE).put(name, record(`/${DONE}`, refused, Number(name)), `${label} ${name}`)
  await sendBack(ctx, name, refused)
  if (origin === 'inbox') await point(ctx, name)
  return refused
}

// The way into pending, the one handler every request passes: its form
// understood from its line (its words: <protocol>/<action> <URI>
// <arguments>; its URI taken as written where it stands: the mrepo's
// main, whoever asks), validated by where it comes from, then queued; or
// refused (returned failed, in request/done, sent back).
//   origin 'inbox'      the external checks: the API, the state as known now
//   origin 'internal'   the mrepo's own (its runtime's, an action's):
//                       trusted: any layer (by the flag), not asked whether
//                       its protocol is active
// No mark on the request: internal is having no record in the inbox, which
// keeps its history (isInternal).
// Its name: its offset (13 digits): the one it arrived with at the inbox;
// the mrepo's own, given here by the mrepo's clock. Its name throughout.
// Queued, it is given its number (NEXT): the one the placeholder names,
// the placeholder renamed to the next in the same commit. A request
// refused takes no number.
// From the inbox, the pointer moves with it (POINTER): in the commit that
// queues it; after the one that keeps it in done when it is not queued.
// A completed request with a parent here (a subrequest's answer, back
// through the inbox; a job's output): that parent's continuation, queued
// for its branch, not understood, checked or numbered: it keeps its
// child's number. key: a job's output's, the offset its job reserved.
// -> { name, queued } or { name, refused: the message } (unrun: its flags)
export const POINTER = '.pointer'
const point = (ctx, name) => layer(ctx, PENDING).put(POINTER, { inbox: name }, `Inbox taken in to ${name}`)
// The number the next request admitted is given: kept by name, an empty
// placeholder file in request/pending/default, .next-<number>, read by its
// name (one listing; none there yet, a fresh mrepo: 1). The runtime's own,
// never in a package.
export const NEXT = '.next-'
// -> { number, placed: whether its placeholder is there }
async function placeholder (ctx) {
  for (const [p] of await ctx.repo.select(`/${PENDING}/*`)) {
    const n = p.slice(p.lastIndexOf('/') + 1)
    if (n.startsWith(NEXT) && /^\d+$/.test(n.slice(NEXT.length))) return { number: Number(n.slice(NEXT.length)), placed: true }
  }
  return { number: 1, placed: false }
}
export const numberOf = async ctx => (await placeholder(ctx)).number
export async function admit (ctx, request, { origin, name = null, at = null, key = null }) {
  name ??= nameOf(offsetOf(ctx))
  const taken = origin === 'inbox' ? { [POINTER]: { inbox: name } } : {}
  if (isReturned(request)) {
    await layer(ctx, PENDING).put(name, record(`/${PENDING}`, request, Number(name), key), `Continuation ${name}: for ${request.parent?.number}`, taken)
    return { name, queued: true }
  }
  // (what is wrong with the request itself is said as it is; anything else
  // that fails taking it in is the runtime's)
  let why = null
  // what its flags keep from being run: nothing of it is (strict)
  let unrun = []
  try { request = understood(request, ctx.protocols ?? {}, at ?? STANDING) } catch (err) { if (err.unrun) unrun = err.unrun; else why = err.message }
  if (unrun.length) {
    for (const reason of unrun) request = noted(request, 'warn', 'request.flag', reason)
    const message = unrunLines(unrun)
    await refuse(ctx, name, request, message, origin, 'Not run')
    return { name, refused: message, unrun }
  }
  if (!why) {
    try { why = check(request.form, await runtimeData(ctx), origin === 'internal' ? { internal: true } : { state: false }) } catch (err) { why = `runtime: ${err.message}` }
  }
  if (why) {
    const message = refusal(why)
    await refuse(ctx, name, request, message, origin)
    return { name, refused: message }
  }
  const { protocol, action, uri } = request.form
  // its number, and the placeholder renamed to the next, in the commit
  // that queues it (with the pointer, from the inbox)
  const { number, placed } = await placeholder(ctx)
  const pending = layer(ctx, PENDING)
  const c = await ctx.writer.change(PENDING)
  await c.put(await pending.within(name), json.encode(record(`/${PENDING}`, { ...request, number }, Number(name))))
  for (const [n, v] of Object.entries(taken)) await c.put(`/${n}.json`, json.encode(v))
  if (placed) c.remove(`/${NEXT}${number}`)
  await c.put(`/${NEXT}${number + 1}`, Buffer.alloc(0))
  await c.commit(`${origin === 'internal' ? 'Internal' : 'Request'} ${name} (${number}): ${protocol} ${action} ${joined(uri)}`, { author: AUTHOR })
  return { name, queued: true, number }
}

// The jobs' outputs admitted: each request returned that the runtime holds
// queued in memory (ctx.responses, { returned, key }: ctx.respond's, as a
// job's promise ends; mrepo-base-execute's park), in the order queued,
// through the handler as the mrepo's own, its parent's continuation, under
// the offset its job reserved (key: that offset). An output comes off the queue only once it
// is admitted: admit failing, that output and those after it stay queued
// for the next call. The one drain: the runtime's pass calls it.
export async function drain (ctx) {
  while (ctx.responses?.length) {
    const { returned, key } = ctx.responses[0]
    await admit(ctx, returned, { origin: 'internal', name: nameOf(Number(key)), key })
    ctx.responses.shift()
  }
}

// Whether a request is internal: no record of it in the inbox (the inbox
// keeps every record it was given; a preloaded request is internal too).
export async function isInternal (ctx, name) {
  if (!(await branches(ctx))[INBOX_LAYER]) return true
  return !(await layer(ctx, INBOX_LAYER).has(name))
}

// An internal request: the mrepo's own, submitted straight to the handler.
// command: a line as typed, or its words. It names nowhere for its answer:
// nobody waits for it. Written as anyone writes one: it stands at main
// (at: a position there, the parts before its URI). -> admit's result
export const internal = (ctx, command, name = nameOf(offsetOf(ctx)), { at = null } = {}) => admit(ctx, asked(Array.isArray(command) ? lineOf(command) : command, { from: ctx.uri ?? ctx.name, to: ctx.uri ?? ctx.name }), { origin: 'internal', name, at })

// The inbox's records not yet taken in, first come, first served: those
// after the pointer (the last one taken in, kept with the queue:
// request/pending/default/.pointer.json), in their natural order.
export async function arriving (ctx) {
  const b = await branches(ctx)
  if (!b[INBOX_LAYER]) return []
  // catch: no pointer yet: nothing taken in, all of them
  const pointer = b[PENDING] ? await ctx.repo.read(`/${PENDING}/${POINTER}.json`).then(x => JSON.parse(x.toString()).inbox, () => null) : null
  // read as a topic: its records after the pointer, ascending: an
  // XPathResult, iterated; only the folders from the pointer's on are
  // touched. Its layer declares its structure (its config); one that
  // declares none is a folder, no inbox: said.
  const topic = await query(reading(ctx), [INBOX_LAYER, pointer === null ? '*' : `*[@offset>${Number(pointer)}]`], { mode: 'logical', ascending: true })
  if (topic.metadata()?.logical.mode !== 'logical') throw new Error(`the inbox is a folder, no topic: its layer declares no structure (${INBOX_LAYER}/.layer.json, structure: offset-files)`)
  return (await topic.all()).map(ref => nameOf(Number(ref.at.match(/@offset=(\d+)\]$/)[1])))
}
// The mrepo as a query reads it, outside a request's execution: the
// runtime's own reads of its topics (nothing measured: no request's log).
const reading = ctx => ({
  id: null,
  node: uri => ctx.repo.node(slashed(uri)),
  children: node => ctx.repo.children(node),
  bytes: node => ctx.repo.bytes(node),
  find: path => ctx.repo.find(path),
  step: (event, data, fn) => fn()
})

// A request's own branch of request/execute, by its number:
// execute/<number>/request/execute. The request is processed there, never
// in request/execute itself, and the branch only ever adds: its principal,
// what it waits for, its continuation, its completion; then it is merged
// into request/execute and removed (no history kept in the execute
// branches: request/done has it). A record on it is under its name.
export const requestBranch = number => `execute/${number}/${EXECUTE}`

// Whether a request is a continuation for the parent of that number here:
// completed, its parent this mrepo's (its unique URI, its name where it has
// none) and that number.
const hereOf = ctx => ctx.uri ?? ctx.name
export const continues = (ctx, r, number) => isReturned(r) && r.parent?.mrepo === hereOf(ctx) && (number === undefined || r.parent.number === number)

// The request branches here, each with its principal (the request whose
// number names the branch): { number, name, branch, request, waiting
// (processing.waiting: { resume }, null when it waits for none),
// continuation (once added: the branch's completed record whose parent is
// this principal, by parent.number) }.
// A branch not being processed has a waiting principal: waiting, no continuation.
export async function principals (ctx) {
  const out = []
  for (const [b] of await ctx.backend.listBranches()) {
    const id = b.match(/^execute\/(\d+)\/request\/execute$/)?.[1]
    if (!id) continue
    const number = Number(id)
    let principal = null
    let continuation = null
    for (const [path, n] of await ctx.repo.select(`/${b}/*`)) {
      const name = n.type === 'blob' && path.endsWith('.json') ? path.slice(path.lastIndexOf('/') + 1, -'.json'.length) : null
      if (!name || name.startsWith('.')) continue
      const rec = await ctx.repo.read(`/${b}/${name}.json`).then(x => JSON.parse(x.toString()), () => null)
      if (continues(ctx, rec?.value, number)) continuation = rec.value
      else if (rec?.value?.number === number) principal = { name, request: rec.value }
    }
    if (!principal) continue
    const waiting = principal.request.processing?.waiting ?? null
    out.push({ number, name: principal.name, branch: b, request: principal.request, waiting, continuation: waiting ? continuation : null })
  }
  return out
}

// A request begun: its branch made from request/execute, by its number,
// its principal added, under its name.
export async function begin (ctx, name, request) {
  const branch = requestBranch(request.number)
  if (!(await branches(ctx))[branch]) await ctx.writer.createExecution(EXECUTE, String(request.number))
  const c = await ctx.writer.change(branch)
  await c.put(`/${name}.json`, Buffer.from(JSON.stringify(record(`/${EXECUTE}`, request, Number(name))) + '\n'))
  await c.commit(`Execute ${name}`, { author: AUTHOR })
}

export async function request (ctx) {
  ctx.seen ??= {}
  const pending = layer(ctx, PENDING)
  const execute = layer(ctx, EXECUTE)
  const done = layer(ctx, DONE)

  // The inbox taken in, when its head has moved, first come, first served:
  // each record after the pointer, in its natural order, through the handler
  // (admit), the pointer moved with it; not while the mrepo is not
  // operational yet (ctx.intake false: its own requests first, placed
  // straight; the records wait in the inbox, none taken ahead of another).
  const head = (await branches(ctx))[INBOX_LAYER]
  if (head && head !== ctx.seen.inbox && ctx.intake !== false) {
    const box = layer(ctx, INBOX_LAYER)
    for (const name of await arriving(ctx)) {
      let rec = null
      // catch: a record that does not read is none: refused below
      try { rec = await box.read(name) } catch {}
      // by its types, before its content is looked at: what is no record
      // around a request is returned as what stands for it (unread)
      const why = wrong(ctx, rec)
      if (why.length) { await refuse(ctx, name, unread({ reply: rec?.value?.reply }), refusal(...why), 'inbox'); continue }
      // (its topic not checked: a record's topic is its plane's position,
      // /haicc/inbox, and internal is trusted: base-docs-avro)
      // returned already: not something to run. A subrequest's answer for
      // a parent here (pushed on this inbox by the runtime, from the linked
      // mrepo's outbox): admitted as that parent's continuation, queued for
      // its branch; any other, a stray, kept in done
      if (isReturned(rec.value) && !continues(ctx, rec.value)) { await done.put(name, record(`/${DONE}`, rec.value, Number(name)), `Stray continuation ${name}`); await point(ctx, name); continue }
      await admit(ctx, rec.value, { origin: 'inbox', name })
    }
    ctx.seen.inbox = head
  }

  // A request returned: to done, then out of execute; sent back.
  for (const name of await execute.list()) {
    const rec = await execute.read(name)
    if (!isReturned(rec.value)) continue
    await done.put(name, record(`/${DONE}`, rec.value, Number(name), rec.key ?? null), `Done ${name}`)
    await execute.remove(name, `Done ${name}: out of execute`)
    // a continuation, merged in with its parent: kept in done, not sent
    // back (it came back to its parent here)
    if (!continues(ctx, rec.value)) await sendBack(ctx, name, rec.value)
  }

  // The next pending request begun on its own branch (a move half done
  // finished first). The queue in the order requests arrived in it: its
  // commit chain. One at a time: not while a request is being processed (a
  // branch whose principal is not waiting) or a returned one is still in
  // request/execute.
  const now = await principals(ctx)
  const queued = await pending.arrived()
  for (const name of queued.filter(n => now.some(p => p.name === n))) await pending.remove(name, `${name}: on its branch`)
  const busy = now.some(p => !p.waiting || p.continuation) || (await execute.list()).length > 0
  const next = queued.find(n => !now.some(p => p.name === n))
  if (!busy && next) {
    const rec = await pending.read(next)
    // A continuation (a completed request whose parent is here): not begun
    // as a request: added to its parent's branch, by parent.number, a
    // record of its own beside the principal; the execute protocol then
    // takes the parent up with it. A second, or one whose parent no longer
    // waits: a stray, kept in done.
    if (continues(ctx, rec.value)) {
      const number = rec.value.parent.number
      const p = now.find(x => x.number === number)
      if (p?.waiting && !p.continuation) {
        // (under the name it was given here: one name through this mrepo)
        const c = await ctx.writer.change(p.branch)
        await c.put(`/${next}.json`, Buffer.from(JSON.stringify(record(`/${EXECUTE}`, rec.value, Number(next), rec.key)) + '\n'))
        await c.commit(`${number}: its continuation, ${next}`, { author: AUTHOR })
      } else {
        await done.put(next, record(`/${DONE}`, rec.value, Number(next), rec.key ?? null), `Stray continuation ${next}`)
      }
      await pending.remove(next, `${next}: a continuation${p ? ` for ${number}` : ''}`)
      return
    }
    await begin(ctx, next, rec.value)
    await pending.remove(next, `${next}: on its branch`)
  }
}

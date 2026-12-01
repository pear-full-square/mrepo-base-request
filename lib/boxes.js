// A repository's boxes, as layers: the haicc plane's (the management
// plane: deploy, service, crud), `haicc/inbox` and `haicc/outbox`,
// non-atomic (git on disk), streaming: a record a document, its name its
// offset, kept in buckets; nothing removed (housekeeping later). What
// arrives in the inbox is a record: its topic the plane's inbox
// (/haicc/inbox), its value the request.
// The names, once: the plane (PLANE), its boxes' layers (INBOX_LAYER,
// OUTBOX_LAYER), their records' topics (INBOX, OUTBOX), their folders
// (inboxOf, outboxOf, inboxFolder; hasInbox: whether a folder has one).
// The boxes' folders are streaming folders (mycelium-topic-folder):
//   drop(dir, request)       THE way a request is dropped into an mrepo's
//                            inbox, by everyone: its offset given under the
//                            folder's lock (the time it arrives), on its
//                            record, the file written:
//                            -> its offset, the sender's confirmation
//   completed(dir, offset)    its completed form waited for in the mrepo's
//                            outbox folder, under the same offset
//   post(ctx)                the inbox folder's new records committed: the
//                            folder is the inbox layer's working tree
//                            (<work>/mrepos/<name>/haicc/inbox/: many inputs
//                            drop records, the runtime commits what came
//                            after the layer's last)
//   post(ctx, record)        a record committed into the inbox as it is (a
//                            store on git alone: no folder): its offset the
//                            record's, or given by the mrepo's clock
//   inboxFolder(work, name)  that folder (name: the setting's by default)
import { join } from 'bare-path'
import { existsSync, readFileSync, watch } from 'bare-fs'
import { documents } from 'mycelium-container-document'
import { stream, nameOf, BUCKETS, record, stamp, tick } from 'mycelium-topic-folder'
import { requestRecord } from './record.js'
import { json } from 'mycelium-value'
import { viewOf, setting } from './view.js'
import { layer, AUTHOR, CONFIG, declarationOf, variantOf } from './layer.js'

// The haicc plane, the management plane: its prefix, its boxes' layers
// (their folders the same paths in an mrepo's), their records' topics (a
// record's topic its plane's position): the plane named once, the others
// built from it.
export const PLANE = 'haicc'
export const INBOX_LAYER = `${PLANE}/inbox`
export const OUTBOX_LAYER = `${PLANE}/outbox`
export const INBOX = `/${INBOX_LAYER}`
export const OUTBOX = `/${OUTBOX_LAYER}`
// A box's folder: a streaming folder, its levels its layer's config's.
// (streamOf: any folder of an mrepo's that is one)
export const streamOf = folder => box(folder)
const box = folder => {
  let buckets = BUCKETS
  // catch: no config there, or none that reads: the default
  try { buckets = JSON.parse(readFileSync(join(folder, `${CONFIG}.json`), 'utf8')).structure?.levels ?? BUCKETS } catch {}
  return stream(folder, json, { buckets })
}
export const inboxFolder = (work, name = setting(work).name) => box(join(viewOf(work, name), INBOX_LAYER))
// An mrepo's own inbox folder, by its directory: <dir>/haicc/inbox.
export const inboxOf = dir => box(join(dir, INBOX_LAYER))
// Its outbox folder, <dir>/haicc/outbox: the outbox layer's records,
// written after each commit.
export const outboxOf = dir => box(join(dir, OUTBOX_LAYER))
// Whether a folder is an mrepo's with an inbox to drop into.
export const hasInbox = dir => existsSync(join(dir, INBOX_LAYER))

// A queue beside an mrepo (a component's side boxes): a folder of
// documents, each taken and removed, named by a key of the exchange's own;
// no stream: nothing stays, nothing is ordered.
//   queueOf(folder)            its documents (JSON)
//   keyed(topic, valueType, value, key)
//                              a record under that key, its value's type named
export const queueOf = folder => documents(folder, json)
export const keyed = (topic, valueType, value, key) => record(topic, valueType, value, null, key)

// The mrepo's clock: an offset given, never two the same there: its inbox
// folder's (the one lock every sender takes), the runtime's (ctx.offset).
export const offsetOf = ctx => ctx.offset ? ctx.offset() : tick()

export const drop = (dir, request) => inboxOf(dir).create(offset => requestRecord(INBOX, request, offset))

// -> the record as stored (its text), null when none came in time
export async function completed (dir, offset, { timeout = 120, every = 200 } = {}) {
  const out = outboxOf(dir)
  let arrived = () => {}
  let watcher = null
  // catch: a folder that cannot be watched is looked at instead: every `every`
  try { watcher = watch(out.folder, { recursive: true }, () => arrived()); watcher.on('error', () => {}) } catch {}
  try {
    for (const end = Date.now() + timeout * 1000; !out.has(offset);) {
      if (Date.now() >= end) return null
      await new Promise(resolve => { const t = setTimeout(resolve, Math.min(every, Math.max(0, end - Date.now()))); arrived = () => { clearTimeout(t); resolve() } })
    }
    return readFileSync(out.fileOf(offset), 'utf8')
  } finally { watcher?.close() }
}

// A layer made when first needed (an orphan branch, under the layer rules).
// A streaming one is made with its config (its structure, for how it is
// stored) and its variant (what is at its position, a stream's record: how
// XPath knows it is a topic, base-docs-xpath, "Structure at a medium
// transition"), into the avro layer, made where there is none.
export async function ensure ({ backend, writer }, branch) {
  const branches = (await backend.listBranches()).map(([b]) => b)
  if (branches.includes(branch)) return
  await writer.createLayer(branch, `Create ${branch}`, { author: AUTHOR })
  const config = declarationOf(branch)
  if (!config) return
  const c = await writer.change(branch)
  await c.put(`/${CONFIG}.json`, json.encode(config))
  await c.commit(`Declare ${branch}`, { author: AUTHOR })
  if (!branches.includes('avro')) await writer.createLayer('avro', 'Create avro', { author: AUTHOR })
  const v = await writer.change('avro')
  await v.put(`/variants/${branch}.json`, json.encode(variantOf(branch)))
  await v.commit(`Its variant: ${branch}`, { author: AUTHOR })
}

// A streaming layer's folder committed: its records that came after the
// layer's last, one commit: a checkpoint. The folder is the layer's working
// tree; records are written there as they are made (a file each, no
// commit), by whoever makes them; the runtime, the one writer of the
// repository, commits them. -> the names committed
export async function checkpoint (ctx, branch, folder = streamOf(join(ctx.dir ?? viewOf(ctx.work, ctx.name), branch))) {
  if (!existsSync(folder.folder)) return []
  const box = layer(ctx, branch)
  // a record is written under its folder's order, so none appears below one already there
  const last = (await box.list()).pop() ?? null
  const fresh = folder.list({ after: last === null ? null : Number(last), ascending: true }).map(o => [nameOf(o), folder.read(o)])
  // A commit lost to another writer of the layer (compare-and-swap) is made
  // again on the new head.
  for (let tries = 0; fresh.length; tries++) {
    try {
      const c = await ctx.writer.change(branch)
      for (const [n, r] of fresh) await c.put(await box.within(n), json.encode(r))
      await c.commit(`${branch}: ${fresh.length === 1 ? fresh[0][0] : `${fresh[0][0]} to ${fresh.at(-1)[0]} (${fresh.length})`}`, { author: AUTHOR })
      break
    } catch (err) {
      if (tries >= 5 || !/expected/.test(err.message)) throw err
    }
  }
  return fresh.map(([n]) => n)
}

export async function post (ctx, rec = null) {
  await ensure(ctx, INBOX_LAYER)
  // the inbox folder's new records: its checkpoint, at every pass
  if (!rec) return checkpoint(ctx, INBOX_LAYER, ctx.dir ? inboxOf(ctx.dir) : inboxFolder(ctx.work, ctx.name))
  const box = layer(ctx, INBOX_LAYER)
  const offset = rec.offset ?? offsetOf(ctx)
  const fresh = (await box.has(nameOf(offset))) ? [] : [[nameOf(offset), rec.offset == null ? stamp(rec, offset) : rec]]
  // A commit lost to another writer of the inbox (compare-and-swap) is made
  // again on the new head.
  for (let tries = 0; fresh.length; tries++) {
    try {
      const c = await ctx.writer.change(INBOX_LAYER)
      for (const [n, r] of fresh) await c.put(await box.within(n), json.encode(r))
      await c.commit(`Inbox: ${fresh.map(([n]) => n).join(', ')}`, { author: AUTHOR })
      break
    } catch (err) {
      if (tries >= 5 || !/expected/.test(err.message)) throw err
    }
  }
  return fresh.map(([n]) => n)
}

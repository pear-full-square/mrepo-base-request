import test from 'brittle'
import fs, { mkdtempSync, rmSync, writeFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { p2pgitBackend, nativeBackend, openRepo, writer } from 'mycelium-git'
import { post, inboxFolder, inboxOf, outboxOf, hasInbox, layer, requestRecord, setting, gitdirOf, isWork, arriving, drop, AUTHOR, PLANE, INBOX_LAYER, OUTBOX_LAYER, INBOX, OUTBOX, STREAMS } from '../../index.js'
import { nameOf } from 'mycelium-topic-folder'

async function ctxOn (work, backend) {
  await backend.init()
  return { work, name: 'host', backend, repo: openRepo(backend), writer: writer(backend) }
}

test('the setting: the p2p host by default; a repository on native git by mrepo.json', (t) => {
  const work = mkdtempSync(join(tmpdir(), 'setting-'))
  try {
    t.alike(setting(work), { storage: 'p2p', name: 'host' })
    t.absent(isWork(work), 'neither store/ nor mrepo.json: not a work folder')
    writeFileSync(join(work, 'mrepo.json'), JSON.stringify({ storage: 'git', name: 'pipeline' }))
    t.alike(setting(work), { storage: 'git', name: 'pipeline' })
    t.ok(isWork(work))
    t.is(gitdirOf(work, 'pipeline'), join(work, 'mrepos', 'pipeline', '.git'))
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('the haicc plane\'s boxes: their layers, their topics, their folders, named once', (t) => {
  t.alike([PLANE, INBOX_LAYER, OUTBOX_LAYER, INBOX, OUTBOX], ['haicc', 'haicc/inbox', 'haicc/outbox', '/haicc/inbox', '/haicc/outbox'])
  t.ok(STREAMS.includes(INBOX_LAYER) && STREAMS.includes(OUTBOX_LAYER), 'the boxes are streaming layers (STREAMS, written out in lib/layer.js)')
  const dir = mkdtempSync(join(tmpdir(), 'boxes-'))
  try {
    t.is(inboxOf(dir).folder, join(dir, 'haicc', 'inbox'), 'the inbox folder: <dir>/haicc/inbox')
    t.is(outboxOf(dir).folder, join(dir, 'haicc', 'outbox'), 'the outbox folder: <dir>/haicc/outbox')
    t.absent(hasInbox(dir), 'no inbox folder yet')
    drop(dir, { a: 1 })
    t.ok(hasInbox(dir) && existsSync(join(dir, 'haicc', 'inbox')), 'dropped: the folder made, the path made if missing')
    t.absent(existsSync(join(dir, 'inbox')), 'nothing at the top')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

for (const engine of ['p2p-git', 'native']) {
  test(`post on ${engine}: a record committed into the inbox layer under its offset; the folder's new records committed; nothing removed`, async (t) => {
    const work = mkdtempSync(join(tmpdir(), 'post-'))
    try {
      const gitdir = join(work, 'mrepos', 'host', '.git')
      const ctx = await ctxOn(work, engine === 'native' ? nativeBackend(gitdir) : p2pgitBackend(gitdir, { fs }))
      const box = () => layer(ctx, INBOX_LAYER)
      const a = 1795312345678
      t.alike(await post(ctx, requestRecord(INBOX, { a: 1 }, a)), [nameOf(a)], 'a record, its commit added, its name its offset')
      t.alike(await box().list(), ['1795312345678'])
      t.alike((await box().read(nameOf(a))).value, { a: 1 })
      t.ok(await ctx.repo.find('/haicc/inbox/17953/179531/1795312345678.json'), 'a streaming layer: in its buckets')
      t.alike(await post(ctx, requestRecord(INBOX, { a: 1 }, a)), [], 'the same offset again: nothing')
      const [given] = await post(ctx, requestRecord(INBOX, { n: 0 }))
      t.is((await box().read(given)).offset, Number(given), 'a record with no offset: given one, stamped on it')
      // dropped as everyone drops a record: its offset given as it arrives
      const f = drop(join(work, 'mrepos', 'host'), { b: 2 })
      const g = drop(join(work, 'mrepos', 'host'), { c: 3 })
      t.ok(g > f && f > Number(given), 'offsets only grow, the order they arrived')
      const dropped = inboxFolder(work).read(f)
      t.alike([dropped.topic, dropped.key, dropped.offset, dropped.value], ['/haicc/inbox', null, f, { b: 2 }], 'a record around what was dropped, its topic the plane\'s inbox, its offset on it')
      t.alike(await post(ctx), [nameOf(f), nameOf(g)], 'the folder\'s new records, one commit')
      t.alike(await post(ctx), [], 'nothing new: nothing')
      t.alike(await box().list(), [nameOf(a), given, nameOf(f), nameOf(g)])
      t.alike(inboxFolder(work).list({ ascending: true }), [f, g], 'the folder kept (housekeeping later)')
      // made by the runtime: its variant laid as it is made (for code that does not know it); its config says no storage
      t.alike(JSON.parse((await ctx.repo.read('/avro/variants/haicc/inbox.json')).toString()), { type: 'haiccing/base-package-runtime/request/stream/record' }, 'the inbox, made when first needed: its variant, a stream\'s record')
      t.is(JSON.parse((await ctx.repo.read('/haicc/inbox/.layer.json')).toString()).structure, undefined, 'its config: its mode, what it is for; no structure')
      t.alike(await arriving(ctx), [nameOf(a), given, nameOf(f), nameOf(g)], 'none taken in yet: first come, first served; in their natural order')
      // internal code: the runtime's own streams kept by storage hardcoded, no variant read
      await ctx.writer.createLayer(OUTBOX_LAYER, `Create ${OUTBOX_LAYER}`, { author: AUTHOR })
      t.is(await layer(ctx, OUTBOX_LAYER).streaming(), true, 'a box made without its variant: a stream all the same, its storage the runtime\'s own')
      t.is(await layer(ctx, 'request/pending/default').streaming(), false, 'a layer that is none of its streams: a folder')
      t.alike(await box().list({ after: given }), [nameOf(f), nameOf(g)], 'past a pointer: only the folders from its on walked')
      t.alike(await box().list({ after: nameOf(g) }), [], 'past the last: nothing')
      t.alike(await box().list({ after: '0000000000000' }), [nameOf(a), given, nameOf(f), nameOf(g)], 'past one before all: all')
      t.is(await box().has(nameOf(g)), true)
      t.is(await box().has('1795312345679'), false)
    } finally { rmSync(work, { recursive: true, force: true }) }
  })
}


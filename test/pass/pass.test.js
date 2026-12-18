import test from 'brittle'
import fs, { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { p2pgitBackend, openRepo, writer } from 'mycelium-git'
import { request, admit, drain, internal, ensure, AUTHOR, INBOX_LAYER, principals, begin, refusal, drop, post, layer, requestRecord, asked, returned, noted, isReturned, isInternal, outboxOf, numberOf, requestBranch, NEXT, PENDING, EXECUTE, DONE, NONE } from '../../index.js'
import { nameOf } from 'mycelium-topic-folder'

// No types in the context: the pass checks none (internal is trusted; what
// the module writes is checked against the runtime package's types in its
// test, at build time).
const protocols = {
  crud: { actions: { read: { uris: ['**'] }, create: { uris: ['<name>/**'], args: ['document'] } } },
  help: { default: 'annotate', actions: { annotate: { uris: ['**'] } } },
  haici: { default: 'feedback', actions: { feedback: { uris: ['**'] } } }
}
async function mrepo (t, more = {}) {
  const work = mkdtempSync(join(tmpdir(), 'pass-'))
  t.teardown(() => rmSync(work, { recursive: true, force: true }))
  const dir = join(work, 'mrepos', 'local', 'x')
  const backend = p2pgitBackend(join(dir, '.git'), { fs })
  await backend.init()
  const ctx = { work, dir, name: 'x', uri: 'local/x', backend, repo: openRepo(backend), writer: writer(backend), protocols, ...more }
  for (const b of [PENDING, EXECUTE, DONE]) await ensure(ctx, b)
  return ctx
}
const pass = async ctx => { await post(ctx); await request(ctx) }
const from = { from: 'terminal', reply: '/terminal' }
const read = (ctx, branch, name) => layer(ctx, branch).read(name)

test('a request from the inbox: taken in with no type check, understood from its line, queued, begun on its branch; returned: in done, sent back', async (t) => {
  const ctx = await mrepo(t)
  const o = drop(ctx.dir, asked('crud/read notes/hello --flags log=debug', from))
  await pass(ctx)
  t.absent('types' in ctx, 'no types held in the context: none needed to take it in')
  const [p] = await principals(ctx)
  t.alike([p.name, p.number, p.branch, p.request.number, p.waiting, p.continuation], [nameOf(o), 1, requestBranch(1), 1, null, null], 'given its number as it was queued; begun on its own branch, by its number, under its name, its offset')
  t.alike([p.request.command, p.request.form, p.request.returned], ['crud/read notes/hello --flags log=debug', { protocol: 'crud', action: 'read', uri: ['main', 'notes/hello'], args: [], flags: { ...NONE, log: 'debug' } }, null], 'its line as typed; its form understood where the outside stands, its flags each its type')
  t.alike(await layer(ctx, PENDING).list(), [], 'out of the queue')
  t.is(await isInternal(ctx, nameOf(o)), false)
  // execute's part, stood in for: the request returned, in request/execute
  const done = returned(noted(p.request, 'info', 'crud.read', 'Read notes/hello.'), 'done', 'Read notes/hello.', [{ name: 'the document', type: 'haiccing/base-package-crud/document', at: 'main/notes/hello' }])
  const c = await ctx.writer.change(p.branch)
  await c.put(`/${p.name}.json`, Buffer.from(JSON.stringify(requestRecord(`/${EXECUTE}`, done, o))))
  await c.commit(`Returned ${p.name}`, { author: AUTHOR })
  await ctx.writer.merge(p.branch, EXECUTE, `Returned ${p.name}`, { author: AUTHOR })
  await ctx.writer.deleteBranch(p.branch, EXECUTE)
  await request(ctx)
  const kept = await read(ctx, DONE, p.name)
  t.alike([kept.topic, kept.offset, kept.value.returned.status], ['/request/done', o, 'done'], 'in done, a record around it, its offset its name')
  const out = outboxOf(ctx.dir).read(o)
  t.alike([out.topic, out.offset, out.value], ['/haicc/outbox', o, done], 'sent back: the same request, in its outbox (its topic the plane\'s outbox), under the offset it arrived with')
  t.ok(existsSync(join(ctx.dir, 'haicc', 'outbox')), 'its folder: <dir>/haicc/outbox')
  t.alike(await layer(ctx, EXECUTE).list(), [], 'out of execute')
})

test('--flags help at the door: the command rewritten to help/annotate at its URI before it, its line kept as typed; its protocol not here: not run, returned failed', async (t) => {
  const ctx = await mrepo(t)
  const o = drop(ctx.dir, asked('crud/create notes/a "x y" --flags help log=debug', from))
  await pass(ctx)
  const [p] = await principals(ctx)
  t.alike([p.name, p.request.command, p.request.form], [nameOf(o), 'crud/create notes/a "x y" --flags help log=debug', { protocol: 'help', action: 'annotate', uri: ['main', 'notes/a'], args: ['crud/create', 'x y'], flags: { ...NONE, log: 'debug' } }], 'begun as help/annotate at the command\'s URI, its arguments the command\'s <protocol>/<action> and its own; the help flag gone, the others kept; its line as typed')
  const without = await mrepo(t, { protocols: { crud: protocols.crud } })
  const n = drop(without.dir, asked('crud/read x --flags help', from))
  await pass(without)
  const r = (await read(without, DONE, nameOf(n))).value
  t.alike([r.returned.status, r.returned.message], ['failed', 'Not run: its flags.\nhelp: no protocol help here'], 'no help protocol here: the command not run, said why')
  t.alike(await principals(without), [], 'nothing begun')
})

test('--flags feedback at the door: the command rewritten to haici/feedback at its URI before it, its text every word after the flag, its line kept as typed', async (t) => {
  const ctx = await mrepo(t)
  const o = drop(ctx.dir, asked('crud/create notes/a "x y" --flags log=debug feedback the list -- is empty', from))
  await pass(ctx)
  const [p] = await principals(ctx)
  t.alike([p.name, p.request.command, p.request.form], [nameOf(o), 'crud/create notes/a "x y" --flags log=debug feedback the list -- is empty', { protocol: 'haici', action: 'feedback', uri: ['main', 'notes/a'], args: ['the list -- is empty', 'crud/create', 'x y'], flags: { ...NONE, log: 'debug' } }], 'begun as haici/feedback at the command\'s URI, its arguments the text (a -- in it too), then the command\'s <protocol>/<action> and its own; the flags before it kept; its line as typed')
})

test('refused at the inbox: returned failed, saying why in words; in done, sent back; the next one taken in', async (t) => {
  const ctx = await mrepo(t)
  const dropped = {
    empty: drop(ctx.dir, asked('crud/read x', from)),
    none: drop(ctx.dir, asked('nope/read x', from)),
    line: drop(ctx.dir, asked('crud/read "x', from)),
    lacks: drop(ctx.dir, asked('crud/create notes/a', from)),
    flag: drop(ctx.dir, asked('crud/read x --flags nope log=loud', from)),
    quiet: drop(ctx.dir, asked('nope/read x', { from: 'terminal' })),
    good: drop(ctx.dir, asked('help crud/read', from))
  }
  // another topic on a record: not checked (internal is trusted): taken in
  const other = drop(ctx.dir, asked('crud/read x', from))
  const fileOf = o => join(ctx.dir, 'haicc', 'inbox', String(o).slice(0, 5), String(o).slice(0, 6), `${o}.json`)
  const there = fileOf(other)
  writeFileSync(there, JSON.stringify({ ...JSON.parse(readFileSync(there, 'utf8')), topic: '/local/y/inbox' }))
  // a record that holds no request (no value)
  const { value, ...envelope } = JSON.parse(readFileSync(fileOf(dropped.empty), 'utf8'))
  writeFileSync(fileOf(dropped.empty), JSON.stringify(envelope))
  await pass(ctx)
  const said = async o => { const r = (await read(ctx, DONE, nameOf(o))).value; return [r.returned.status, r.returned.message] }
  t.alike(await said(dropped.empty), ['failed', 'Refused, nothing run.\nnot a record around a request: no value in it'], 'a record that holds no request: completed failed, the error inside')
  t.alike((await read(ctx, DONE, nameOf(dropped.empty))).value.command, null, 'what stands for it: nothing asked')
  t.alike(await said(dropped.none), ['failed', 'Refused, nothing run.\nno protocol: nope (crud, haici, help)'], 'the outcome first, then why, a fact a line: the protocols loaded said')
  t.alike(await said(dropped.line), ['failed', 'Refused, nothing run.\nnot a command: crud/read "x (a quote not closed)'])
  t.alike(await said(dropped.lacks), ['failed', 'Refused, nothing run.\nmissing argument: document'])
  t.alike(await said(dropped.flag), ['failed', 'Not run: its flags.\nno flag: nope (batch, feedback, help, layer, log, physical)\nlog=loud: not one of info, verbose, debug'], 'its flags: nothing of it run, each reason a line')
  t.alike((await read(ctx, DONE, nameOf(dropped.flag))).value.processing.log.map(e => [e.level, e.event, e.line]), [['warn', 'request.flag', 'no flag: nope (batch, feedback, help, layer, log, physical)'], ['warn', 'request.flag', 'log=loud: not one of info, verbose, debug']], 'and each a warning in its log')
  t.alike((await layer(ctx, PENDING).read(nameOf(other))).value.command, 'crud/read x', 'its topic not checked (internal is trusted): queued')
  const back = outboxOf(ctx.dir)
  t.alike([dropped.none, dropped.line, dropped.lacks, dropped.flag].map(o => back.has(o)), [true, true, true, true], 'each sent back, where it said its answer goes')
  t.absent(back.has(dropped.empty), 'one that holds no request: nowhere named for its answer, kept in done')
  t.alike(back.read(dropped.none).value.returned, (await read(ctx, DONE, nameOf(dropped.none))).value.returned, 'the same request as in done')
  t.absent(back.has(dropped.quiet), 'one that names nowhere for its answer: kept in done, not sent')
  t.alike((await said(dropped.quiet))[0], 'failed')
  const [p] = await principals(ctx)
  t.alike([p.name, p.request.form], [nameOf(dropped.good), { protocol: 'help', action: 'annotate', uri: ['main', 'crud/read'], args: [], flags: NONE }], 'the one that is right: begun, the refused ones past (its action the protocol\'s default)')
  t.is(refusal('a', 'b'), 'Refused, nothing run.\na\nb')
  // a record in the inbox layer that does not read at all (committed there
  // as it is, after the folder's checkpoint): completed failed, its reason inside
  const garbled = drop(ctx.dir, asked('crud/read x', from))
  await post(ctx)
  const c = await ctx.writer.change(INBOX_LAYER)
  await c.put(await layer(ctx, INBOX_LAYER).within(nameOf(garbled)), Buffer.from('{ not json'))
  await c.commit('Garbled', { author: AUTHOR })
  await request(ctx)
  const [status, message] = await said(garbled)
  t.alike([status, message.split('\n')[0], message.split('\n')[1].startsWith('not a record: ')], ['failed', 'Refused, nothing run.', true], 'one that does not read: completed failed, its reason inside')
})

test('no type check at the inbox: a record taken in as it is written (internal is trusted), a field its type does not name and all', async (t) => {
  const ctx = await mrepo(t)
  const o = drop(ctx.dir, { ...asked('crud/read x', from), extra: true })
  await pass(ctx)
  const [p] = await principals(ctx)
  t.alike([p.name, p.request.command, p.request.form.uri], [nameOf(o), 'crud/read x', ['main', 'x']], 'taken in, understood and begun: nothing checked by a type')
  t.absent(await layer(ctx, DONE).list().then(l => l.includes(nameOf(o))), 'not refused')
})

test('the mrepo\'s own: a line or its words, written as anyone writes one; trusted, its URI and its arguments still checked; nobody waits', async (t) => {
  const ctx = await mrepo(t)
  const a = await internal(ctx, ['crud/create', 'notes/a', '{"n": 1}'])
  t.ok(a.queued)
  const queued = (await read(ctx, PENDING, a.name)).value
  t.alike([queued.command, queued.from, queued.to, queued.reply, queued.form.uri, queued.form.args], ['crud/create notes/a "{\\"n\\": 1}"', 'local/x', 'local/x', null, ['main', 'notes/a'], ['{"n": 1}']], 'its words written as a line, read back the same; from and to itself, its answer nowhere')
  t.is(await isInternal(ctx, a.name), true, 'no record of it in the inbox')
  const b = await internal(ctx, 'nope/read x')
  t.ok(b.queued, 'a protocol not loaded: not asked, the mrepo\'s own')
  const c = await internal(ctx, 'crud/create notes/a')
  t.alike([c.refused, (await read(ctx, DONE, c.name)).value.returned.status], ['Refused, nothing run.\nmissing argument: document', 'failed'], 'what its action asks for and is not given: refused')
  const d = await internal(ctx, 'crud/read hooks --flags layer=runtime')
  t.alike((await read(ctx, PENDING, d.name)).value.form.uri, ['runtime', 'hooks'], 'another layer: by its flag, as anyone names one; allowed, the mrepo\'s own')
  const e = await internal(ctx, 'crud/read .', undefined, { at: ['main', 'swarms/swarm-1'] })
  t.alike((await read(ctx, PENDING, e.name)).value.form.uri, ['main', 'swarms/swarm-1', '.'], 'at a position: the parts before its URI')
  t.alike([a.number, b.number, c.number, d.number, e.number], [1, 2, undefined, 3, 4], 'each queued given its number, in turn; the one refused none')
  await request(ctx)
  t.alike((await principals(ctx)).map(p => p.name), [a.name], 'one at a time, first come, first served')
})

test('the number kept by name: a placeholder in the queue, .next-<number>, renamed in the commit that queues; after a restart the numbers go on from it', async (t) => {
  const ctx = await mrepo(t)
  t.is(await numberOf(ctx), 1, 'none there yet: the first number is 1')
  const placeholders = async () => (await ctx.repo.select(`/${PENDING}/*`)).map(([p]) => p.slice(p.lastIndexOf('/') + 1)).filter(n => n.startsWith(NEXT))
  t.alike(await placeholders(), [], 'none made before the first admission')
  const before = Object.fromEntries(await ctx.backend.listBranches())[PENDING]
  const a = await internal(ctx, 'crud/read a')
  const after = Object.fromEntries(await ctx.backend.listBranches())[PENDING]
  t.alike([a.number, await placeholders()], [1, [`${NEXT}2`]], 'made with the first admission, naming the next')
  t.alike((await ctx.backend.readCommit(after)).parents, [before], 'the request and the placeholder in one commit')
  t.is((await ctx.repo.read(`/${PENDING}/${NEXT}2`)).length, 0, 'an empty file: its name is its content')
  t.alike(await layer(ctx, PENDING).list(), [a.name], 'not one of the queue\'s records')
  const drop2 = drop(ctx.dir, asked('crud/read b', from))
  await pass(ctx)
  t.alike([(await principals(ctx))[0].number, (await read(ctx, PENDING, nameOf(drop2))).value.number, await placeholders()], [1, 2, [`${NEXT}3`]], 'from the inbox the same: the next number, the placeholder renamed')
  // a restart: a new runtime's context over the same repository, nothing in memory
  const again = { ...ctx, repo: openRepo(ctx.backend), writer: writer(ctx.backend), seen: {} }
  const b = await internal(again, 'crud/read c')
  t.alike([b.number, (await read(again, PENDING, b.name)).value.number], [3, 3], 'the numbers go on from the placeholder')
})

test('a subrequest\'s answer back through the inbox, no type checked: admitted as its parent\'s continuation, added to the parent\'s branch by parent.number; a second, or one for no parent here, a stray', async (t) => {
  const ctx = await mrepo(t)
  const { name, number } = await internal(ctx, 'crud/read y')
  await request(ctx)
  // execute's part, stood in for: sent on, what it waits for said on it
  const [p] = await principals(ctx)
  await begin(ctx, name, { ...p.request, sent: { at: 'y', mrepo: 'local/y', folder: 'mrepos/y', offset: 1795312345678 }, processing: { ...p.request.processing, waiting: { resume: false } } })
  t.alike((await principals(ctx)).map(x => [x.number, x.waiting, x.continuation]), [[number, { resume: false }, null]], 'waiting: how it continues, no continuation yet')
  // the runtime's part, stood in for: the child's completed request pushed on this mrepo's inbox
  const answer = { ...returned(asked('crud/read .', { from: 'local/x', to: 'local/y', reply: '/local/y/haicc/outbox', parent: { mrepo: 'local/x', number } }), 'done', 'Read.'), number: 7 }
  const back = drop(ctx.dir, answer)
  await pass(ctx)
  t.alike(await layer(ctx, PENDING).list(), [], 'admitted and, the parent waiting, added to its branch in the same pass')
  const [q] = await principals(ctx)
  t.alike([q.name, isReturned(q.continuation), q.continuation.returned.message, q.continuation.number], [name, true, 'Read.', 7], 'the continuation beside its parent, its child\'s number kept')
  t.alike((await ctx.repo.read(`/${q.branch}/${nameOf(back)}.json`).then(b => JSON.parse(b.toString()))).offset, back, 'under the name it was given here, its offset in this inbox')
  t.alike(await numberOf(ctx), 2, 'a continuation takes no number')
  // a second: its parent has its continuation already: a stray, kept in done
  const second = drop(ctx.dir, answer)
  // one whose parent is not here: a stray at the inbox
  const elsewhere = drop(ctx.dir, { ...answer, parent: { mrepo: 'local/z', number } })
  await pass(ctx)
  t.alike(await layer(ctx, PENDING).list(), [nameOf(second)], 'the second queued: the parent with its continuation is being processed, the queue waits')
  t.alike((await read(ctx, DONE, nameOf(elsewhere))).value.returned.message, 'Read.', 'one for no parent here: kept in done, at the inbox')
  t.absent(outboxOf(ctx.dir).has(elsewhere), 'not sent back')
  // the parent gone (returned, merged): the second finds none waiting
  const c = await ctx.writer.change(q.branch)
  await c.put(`/${q.name}.json`, Buffer.from(JSON.stringify(requestRecord(`/${EXECUTE}`, returned(q.request, 'done', 'Read.'), Number(q.name)))))
  await c.commit('Returned', { author: AUTHOR })
  await ctx.writer.merge(q.branch, EXECUTE, 'Returned', { author: AUTHOR })
  await ctx.writer.deleteBranch(q.branch, EXECUTE)
  await request(ctx)
  t.alike([(await read(ctx, DONE, nameOf(back))).value.returned.message, outboxOf(ctx.dir).has(back)], ['Read.', false], 'the continuation in done with its parent, not sent back')
  await request(ctx)
  t.alike([await layer(ctx, PENDING).list(), (await read(ctx, DONE, nameOf(second))).value.returned.message], [[], 'Read.'], 'the second: its parent no longer waits, a stray in done')
})

test('a job\'s request waiting: its output queued under its parent by the runtime, its continuation, added to the branch, no type checked', async (t) => {
  const ctx = await mrepo(t)
  const { name, number } = await internal(ctx, 'crud/read y')
  await request(ctx)
  // execute's part, stood in for: parked, what it waits for said on it
  const offset = 1795312345679
  const [p] = await principals(ctx)
  await begin(ctx, name, { ...p.request, processing: { ...p.request.processing, waiting: { resume: true } } })
  await request(ctx)
  t.alike(await layer(ctx, PENDING).list(), [], 'nothing yet: a job\'s output comes from the runtime')
  // the runtime's part, stood in for (ctx.respond's drain): admitted under the offset parked, its key that offset
  const output = returned(asked('crud/read y', { from: 'local/x', to: 'local/x', reply: `/local/x/execute/${name}`, parent: { mrepo: 'local/x', number } }), 'done', 'Read.')
  t.alike(await admit(ctx, output, { origin: 'internal', name: nameOf(offset), key: String(offset) }), { name: nameOf(offset), queued: true }, 'queued in pending, under its own offset')
  await request(ctx)
  const [q] = await principals(ctx)
  t.alike([q.waiting, isReturned(q.continuation), q.continuation.returned.message], [{ resume: true }, true, 'Read.'], 'its parent by parent.number: added to its branch, beside its principal')
  t.alike(await layer(ctx, PENDING).list(), [], 'out of the queue')
})

test('the jobs\' outputs drained: each admitted under the offset its job reserved; admit failing, the output and those after it stay queued for the next call', async (t) => {
  const ctx = await mrepo(t)
  const output = n => returned(asked('crud/read y', { from: 'local/x', to: 'local/x', reply: '/local/x/execute/1700000000000', parent: { mrepo: 'local/x', number: 1 } }), 'done', `Read ${n}.`)
  const offsets = [1795312345680, 1795312345681]
  // the runtime's ctx.respond, stood in for: queued in memory
  ctx.responses = offsets.map((o, i) => ({ returned: output(i), key: String(o) }))
  // the writer failing once, as the first output is admitted
  const real = ctx.writer
  let fail = true
  ctx.writer = { ...real, change: (...a) => { if (fail) { fail = false; throw new Error('the writer failed') } return real.change(...a) } }
  await t.exception(drain(ctx), /the writer failed/, 'admit failing: the drain fails with it')
  t.alike(ctx.responses.map(r => r.key), offsets.map(String), 'nothing taken off the queue: both still queued')
  t.alike(await layer(ctx, PENDING).list(), [], 'nothing in pending')
  await drain(ctx)
  t.alike(ctx.responses, [], 'the next call: the queue empty')
  t.alike(await layer(ctx, PENDING).list(), offsets.map(nameOf), 'each admitted, under the offset its job reserved')
  const recs = await Promise.all(offsets.map(o => read(ctx, PENDING, nameOf(o))))
  t.alike(recs.map(r => [r.key, r.value.returned.message]), [[String(offsets[0]), 'Read 0.'], [String(offsets[1]), 'Read 1.']], 'in the order queued, each its key that offset')
})

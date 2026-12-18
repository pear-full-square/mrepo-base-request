// A topic's latest record, read by what the reader is: an execution
// through exec.xpath (a stand-in answering as an XPathRequest does: no
// XPath imported here; the real query's cases are mrepo-base-execute's),
// the runtime's own hardcoded (a repository stand-in).
import test from 'brittle'
import { pathOf } from 'mycelium-topic-folder'
import { latestOf, readLatest, updateOf, manifestOf, hookOf, hooksRecord, HOOKS, MANIFEST } from '../../index.js'

// a topic's records by path; an execution's xpath over them (its latest
// first), a repository's select and read
const rec = (topic, offset, value) => ({ topic, key: null, offset, timestamp: new Date(offset).toISOString(), headers: { valueType: 'org/pkg/doc' }, value })
function stores (files, { topic = true } = {}) {
  const asked = []
  const xpath = async uri => {
    asked.push(uri)
    const at = `/${uri.slice(0, -2)}/`
    const names = Object.keys(files).filter(p => p.startsWith(at)).sort().reverse()
    return { metadata: () => ({ logical: { mode: topic ? 'logical' : 'physical' } }), take: async n => names.slice(0, n).map(p => ({ at: p, kind: 'file', content: async () => files[p] })) }
  }
  const repo = { select: async u => Object.keys(files).filter(p => p.startsWith(u.slice(0, -1))).map(p => [p]), read: async p => Buffer.from(JSON.stringify(files[p])) }
  return { exec: { xpath }, repo, asked }
}

test('latestOf: an action\'s read through exec.xpath, the latest taken; none; a tombstone as it is; a latest that is no record refused; no topic refused; no execution refused', async (t) => {
  const files = { [pathOf('/p', 1795400000001)]: rec('/p', 1795400000001, { n: 1 }), [pathOf('/p', 1795400000002)]: rec('/p', 1795400000002, { n: 2 }) }
  const { exec, asked } = stores(files)
  t.alike((await latestOf(exec, '/p')).value, { n: 2 }, 'its latest')
  t.alike(asked, ['p/*'], 'asked as a URI, its layer first')
  t.is(await latestOf(stores({}).exec, '/p'), null, 'no record: none')
  files[pathOf('/p', 1795400000003)] = rec('/p', 1795400000003, null)
  t.is((await latestOf(exec, '/p')).value, null, 'a tombstone: handed back as it is, its reader treats it as none')
  await t.exception(latestOf(stores({ [pathOf('/p', 1795400000001)]: 'not json' }).exec, '/p'), /not a record: \/p\/1795400000001\.json \(in \/p, its latest\)/, 'a latest that is no record: refused, saying where, never read as none')
  await t.exception(latestOf(stores(files, { topic: false }).exec, '/p'), /no topic: \/p \(no variant there\)/, 'no variant there: refused, never read as a folder')
  await t.exception(latestOf(stores(files).repo, '/p'), /not an execution: \/p is read through exec\.xpath/, 'a repository: refused, never read another way')
})

test('readLatest: by what it is given, an execution through exec.xpath, a repository hardcoded; hookOf and manifestOf on it', async (t) => {
  const files = { [pathOf(HOOKS, 1795400000001)]: hooksRecord({ boot: 'protocol/activate . info\n' }, 1795400000001), [pathOf(MANIFEST, 1795400000002)]: rec(MANIFEST, 1795400000002, { packages: [{ name: 'org/p' }] }) }
  const { exec, repo, asked } = stores(files)
  t.alike([(await readLatest(exec, HOOKS)).offset, (await readLatest(repo, HOOKS)).offset], [1795400000001, 1795400000001], 'the same record either way')
  t.is(await hookOf(exec, 'boot'), 'protocol/activate . info\n', 'hookOf, an execution: through exec.xpath')
  t.is(await hookOf(repo, 'boot'), 'protocol/activate . info\n', 'hookOf, a repository: hardcoded')
  t.alike([(await manifestOf(exec)).packages, (await manifestOf(repo)).packages], [[{ name: 'org/p' }], [{ name: 'org/p' }]], 'manifestOf, both ways')
  t.alike(asked, ['runtime/hooks/*', 'runtime/hooks/*', 'packages/manifest/*'], 'the execution\'s reads, each through exec.xpath')
})

test('updateOf: a document topic changed by an action, merged on its latest read through exec.xpath; the next record returned, nothing written', async (t) => {
  const files = { [pathOf('/p', 1795400000001)]: rec('/p', 1795400000001, { items: { a: 1, b: 2 } }) }
  const { exec, asked } = stores(files)
  const next = await updateOf(exec, '/p', 'org/pkg/doc', 'items', [{ key: 'a', value: null }, { key: 'c', value: 3 }])
  t.alike([next.topic, next.headers.valueType, next.value], ['/p', 'org/pkg/doc', { items: { b: 2, c: 3 } }], 'the next record, the changes on the latest')
  t.alike(asked, ['p/*'], 'its read through exec.xpath')
  t.is(Object.keys(files).length, 1, 'nothing written: the caller writes it')
  await t.exception(updateOf(stores(files).repo, '/p', 'org/pkg/doc', 'items', []), /not an execution/, 'a repository: refused')
})

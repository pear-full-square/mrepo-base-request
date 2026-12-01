// A topic's latest record, read as the rule says (base-docs-xpath, "XPath
// everywhere, logically", "Where it holds"): action code, what runs in an
// execution, through exec.xpath, logically; the runtime's own code, with
// no execution, on the storage it knows (mycelium-topic-folder's latest).
//   latestOf(exec, topic)   an action's read: exec.xpath('<topic>/*'), the
//       first taken (a topic's latest), its contents; null where the topic
//       has no record or its layer is absent. Refused: a position that is
//       no topic (no variant there), and a reader that is no execution (no
//       xpath): never read another way
//   readLatest(reader, topic)
//       a reader called from both: latestOf where it is given an execution
//       (it has xpath), latest where it is given the runtime's (a
//       repository)
//   updateOf(exec, topic, valueType, field, changes)
//       a document topic changed by an action: merged on latestOf, the
//       next record, for the caller to write (by its path: what an action
//       writes is addressed as stored)
// A tombstone is a record with no value, handed back as it is: its reader
// treats it as none. A latest whose contents are no record (no JSON
// object) is refused, saying where, as latest refuses it: never read as
// none, so a change (updateOf) never writes over what it could not read.
import { latest, merged } from 'mycelium-topic-folder'

// log: none (exec.xpath keeps its XPathRequest in the XPath log; the
// caller says what it read)
export async function latestOf (exec, topic) {
  if (typeof exec?.xpath !== 'function') throw new Error(`not an execution: ${topic} is read through exec.xpath`)
  const x = await exec.xpath(`${topic.replace(/^\//, '')}/*`)
  if (x.metadata()?.logical?.mode !== 'logical') throw new Error(`no topic: ${topic} (no variant there)`)
  const [ref] = await x.take(1)
  if (!ref) return null
  const rec = await ref.content()
  if (rec === null || typeof rec !== 'object' || Array.isArray(rec)) throw new Error(`not a record: ${ref.at} (in ${topic}, its latest)`)
  return rec
}

// log: none (reads only)
export const readLatest = (reader, topic) => (typeof reader?.xpath === 'function' ? latestOf(reader, topic) : latest(reader, topic))

// log: none (reads only; the caller writes the record and says what it did)
export const updateOf = async (exec, topic, valueType, field, changes) => merged(await latestOf(exec, topic), topic, valueType, field, changes)

// What the haicc command prints of a request returned, by default: its
// message, then each attachment a line, its value below it where it is
// one of AVRO's own types. One place says it: the haicc command prints
// it, the how-to runner checks a line's expects against it.
import { primitiveOf } from 'mycelium-avro'
import { opened } from './attachment.js'

// The types a reader holds that is no mrepo (the terminal, a how-to's
// check): AVRO's own (avro/<name>), no other.
export const OWN = { type: uri => { const t = primitiveOf(uri); if (!t) throw new Error(`type not held: ${uri}`); return t } }

// Attachments as such a reader is handed them: content of one of AVRO's
// own types its value; content of any other type the wrapper as it is.
export function openedOwn (attachments = []) {
  // catch: content that cannot be read: the list as it came, each shown by size
  try { return opened(OWN, attachments ?? []) } catch { return attachments ?? [] }
}

// A request's returned, { message, attachments } -> [line...]: its message
// (as it is, its own lines in it), then each attachment, `Attached:
// <name> (<type>)`, its size where its content is not read, where its
// value is (at); a value below its line, a text as it is, bytes in
// base64, anything else as JSON.
export function printed ({ message = '', attachments = [] } = {}) {
  const out = [message]
  for (const a of openedOwn(attachments)) {
    const carried = Object.keys(a).includes('value')
    const size = !carried && a.content != null ? Buffer.from(a.content, 'base64').length : null
    out.push(`Attached: ${a.name} (${a.type})${size !== null ? `, ${size} ${size === 1 ? 'byte' : 'bytes'}` : ''}${a.at ? `, at ${a.at}` : ''}`)
    if (carried) out.push(typeof a.value === 'string' ? a.value.replace(/\n$/, '') : a.value instanceof Uint8Array ? Buffer.from(a.value).toString('base64') : JSON.stringify(a.value))
  }
  return out
}

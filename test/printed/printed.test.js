// What the haicc command prints of a request returned: the message, then
// each attachment, opened by AVRO's own types only.
import test from 'brittle'
import { primitiveOf } from 'mycelium-avro'
import { printed, openedOwn } from '../../index.js'

const encoded = (type, value) => Buffer.from(primitiveOf(type).toBuffer(value)).toString('base64')

test('printed: the message, then each attachment a line, a value of AVRO\'s own types below it; a wrapper of a type not held by its size; a pointer by where it is', (t) => {
  t.alike(printed({ message: 'Done.\nTwo lines.', attachments: [] }), ['Done.\nTwo lines.'], 'a message alone, as it is')
  t.alike(printed({ message: 'Read.', attachments: [{ name: 'page', type: 'avro/string', content: encoded('avro/string', 'text\n') }] }), ['Read.', 'Attached: page (avro/string)', 'text'], 'a text: opened, below its line, its last newline off')
  t.alike(printed({ message: 'M.', attachments: [{ name: 'r', type: 'haiccing/x/record', value: { a: 1 } }] }), ['M.', 'Attached: r (haiccing/x/record)', '{"a":1}'], 'a value carried: as JSON')
  t.alike(printed({ message: 'M.', attachments: [{ name: 'r', type: 'haiccing/x/record', content: Buffer.from('abc').toString('base64'), at: 'main/x' }] }), ['M.', 'Attached: r (haiccing/x/record), 3 bytes, at main/x'], 'content of a type not held: its size, where it is, no value')
  t.alike(printed({ message: 'M.', attachments: [{ name: 'p', type: 'haiccing/x/record', at: 'main/y' }] }), ['M.', 'Attached: p (haiccing/x/record), at main/y'], 'a pointer: where its value is')
  t.alike(printed({ message: 'M.', attachments: [{ name: 'b', type: 'avro/bytes', content: encoded('avro/bytes', Buffer.from('xy')) }] }), ['M.', 'Attached: b (avro/bytes)', Buffer.from('xy').toString('base64')], 'bytes: in base64')
  const bad = [{ name: 'n', type: 'avro/long', content: Buffer.from([0xff]).toString('base64') }]
  t.alike(openedOwn(bad), bad, 'content that does not read: the list as it came')
})

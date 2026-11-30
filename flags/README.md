# flags/

The flags there are, a folder each: its declaration and its page.

A flag is written after a command's URI, after `--flags` (`lib/flags.js`
reads them, and names no flag). Each is a folder of its own, everything
it needs inside, so flags are added independently: `index.js` its
declaration, this folder's `index.js` the list (`FLAGS`, by name; the
module's test fails for a folder not listed).

## Links

- [log](log/)
- [layer](layer/)
- [physical](physical/)

`help`, `feedback` (rewrites) and `container` (an option on a deploy)
come back with the help, haici and container packages, when they are
brought over; none is here until then.

## A declaration

- `kind`: `modifier` (how the request is handled: its log), `option`
  (what an action is asked to do differently: a layer), `rewrite` (the
  command it is on becomes another before the door: the door checks the
  rewritten one; none here now).
- `scope`: `chain` (holds down a chain until changed: a command sent on
  takes it with it), `step` (the step it is written on), `last` (the
  last command of a chain only: a rewrite).
- `values`: a list, a pattern its value is written to, or `null` (it
  stands alone).
- In a request's form: a field of its flags' record, by its `values`: a
  boolean where it stands alone, a text where it takes a value. A flag
  added is a field added to the request's type, the runtime package's
  (`haiccing/base-package-runtime`, `types/request.avsc`,
  `requestFlags`), with its default: its test fails for a flag with no
  field.
- `tail`: every word after it, to the end of the command, is its value,
  joined by spaces (a `--` among them too): the last flag written. On a
  command that passes its words on, its `--` still closes it.
- A rewrite: `protocol`, the protocol its command becomes a request of,
  and `rewrite(form, value)`, the form it becomes.

## Strict

A flag that is not one, a value its flag does not take (a tail flag
with no text after it), a rewrite on a command that is not the last, a
rewrite whose protocol is not here, more than one rewrite:
nothing of the command is executed. The request is returned `failed`:
`Not run: its flags.`, then the reasons, a line each, each a warning in
its log too (`request.flag`).

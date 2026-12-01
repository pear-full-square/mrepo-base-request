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
- [batch](batch/)

`help`, `feedback` (rewrites) and `container` (an option on a deploy)
come back with the help, haici and container packages, when they are
brought over; none is here until then, and nor is what only they use:
the rewrite (a kind, its scope `last`, its declaration's `protocol` and
`rewrite`, its checks) and the tail (a flag's value every word after
it, `feedback`'s).

## A declaration

- `kind`: `modifier` (how the request is handled: its log), `option`
  (what an action is asked to do differently: a layer).
- `scope`: `chain` (holds down a chain until changed: a command sent on
  takes it with it), `step` (the step it is written on).
- `values`: a list, a pattern its value is written to, or `null` (it
  stands alone).
- In a request's form: a field of its flags' record, by its `values`: a
  boolean where it stands alone, a text where it takes a value. A flag
  added is a field added to the request's type, the runtime package's
  (`haiccing/base-package-runtime`, `types/request.avsc`,
  `requestFlags`), with its default: its test fails for a flag with no
  field.

## Strict

A flag that is not one, or a value its flag does not take: nothing of
the command is executed. The request is returned `failed`:
`Not run: its flags.`, then the reasons, a line each, each a warning in
its log too (`request.flag`).

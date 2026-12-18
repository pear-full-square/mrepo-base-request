# flags/

The flags there are, a folder each: its declaration and its page.

## Links

- [log](log/)
- [layer](layer/)
- [physical](physical/)
- [batch](batch/)
- [help](help/)
- [feedback](feedback/)

## The unit

- **Written**: a flag is written after a command's URI, after `--flags`; `lib/flags.js` reads them, and names no flag.
- **A folder each**: each flag is a folder of its own, everything it needs inside, so flags are added independently.
- **index.js**: in a flag's folder its declaration; this folder's `index.js` the list, `FLAGS`, by name.
- **Listed**: the module's test fails for a folder not listed.
- **feedback**: a rewrite, a tail, is back with the haici package; the human, 2026-12-03: "Go ahead"; "Put it in it's own package".
- **The tail**: back with it, a flag's value every word after it, kept as settled, 2026-11-20: "all text after it is the feedback text".
- **Agreed**: the human, 2026-12-03, on the opening review: "agreed, go ahead".
- **container**: an option on a deploy, comes back with the container package, when it is brought over.

## A declaration

- **kind**: `modifier`, how the request is handled, its log; `option`, what an action is asked to do differently, a layer; `rewrite`, the command it is on becomes another before the door, the door checking the rewritten one, `help`, `feedback`.
- **scope**: `chain`, holds down a chain until changed, a command sent on taking it with it; `step`, the step it is written on; `last`, the last command of a chain only, a rewrite.
- **values**: a list, a pattern its value is written to, or `null`, it stands alone.
- **In a request's form**: a field of its flags' record, by its `values`: a boolean where it stands alone, a text where it takes a value.
- **A flag added**: a field added to the request's type, the runtime package's, `haiccing/base-package-runtime`, `types/request.avsc`, `requestFlags`, with its default.
- **No field**: the runtime package's test fails for a flag with no field.
- **A rewrite**: `protocol`, the protocol its command becomes a request of, and `rewrite(form, value)`, the form it becomes.
- **tail**: every word after it, to the end of the command, a `--` among them too, is its value, so it is the last flag written.
- **A tail after a passing URI**: after the URI of a command that passes its words on, to the `--` that closes that list; where it is not the last command, refused, `feedback`.

## Strict

- **Not executed**: a flag that is not one, a value its flag does not take, a tail flag written with no text after it, a rewrite on a command that is not the last, a rewrite whose protocol is not here, more than one rewrite: nothing of the command is executed.
- **Returned failed**: `Not run: its flags.`, then the reasons, a line each, each a warning in its log too, `request.flag`.

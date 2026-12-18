# test/pass/

The tests of `pass.test.js`: the pass, a request taken in, refused, the mrepo's own, numbered and continued.

## Tests

- **a request from the inbox**: taken in with no type check, understood from its line, queued, begun on its branch; returned: in done, sent back.
- **--flags help at the door**: the command rewritten to help/annotate at its URI before it, its line kept as typed; its protocol not here: not run, returned failed.
- **--flags feedback at the door**: the command rewritten to haici/feedback at its URI before it, its text every word after the flag, its line kept as typed.
- **refused at the inbox**: returned failed, saying why in words; in done, sent back; the next one taken in.
- **no type check at the inbox**: a record taken in as it is written (internal is trusted), a field its type does not name and all.
- **the mrepo's own**: a line or its words, written as anyone writes one; trusted, its URI and its arguments still checked; nobody waits.
- **the number kept by name**: a placeholder in the queue, .next-<number>, renamed in the commit that queues; after a restart the numbers go on from it.
- **a subrequest's answer back through the inbox, no type checked**: admitted as its parent's continuation, added to the parent's branch by parent.number; a second, or one for no parent here, a stray.
- **a job's request waiting**: its output queued under its parent by the runtime, its continuation, added to the branch, no type checked.
- **the jobs' outputs drained**: each admitted under the offset its job reserved; admit failing, the output and those after it stay queued for the next call.

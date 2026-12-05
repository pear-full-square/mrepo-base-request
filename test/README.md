# test/

The tests of mrepo-base-request, a section per file, each test by its name.

## `boxes.test.js`

- the setting: the p2p host by default; a repository on native git by mrepo.json
- the haicc plane's boxes: their layers, their topics, their folders, named once
- post on p2p-git and on native: a record committed into the inbox layer under its offset; the folder's new records committed; nothing removed

## `check.test.js`

- a URI in a request: where its writer stands; inside, an array of segments
- a command interpreted: its parts, the default action, the URI its segments
- missing: what an action's config asks for and the request does not give
- matches: a URI against a config's pattern
- offers: the door's rule for a URI, its layer, its patterns, a target where needed; uriAt, the URI behind its layer
- check: canonical, loaded, offered there
- check: nothing of activation, no gate for now: every protocol loaded can be requested from outside, its states where its action names them
- check: the service's own actions, each in its state
- check at the inbox: not the state (the queue may change it first)
- hooks: the hooks topic's latest record, a hook a transition, its lines simple commands; a script's lines, split as the shell splits them
- a line sent: a request, the mrepo's own; its offset given back beside the request returned
- a line sent with neither the runtime's calls nor its own: dropped into the inbox folder, the completed request waited for in the outbox folder; none in time, said
- a script's command: its URI where its lines run, then the lines, one argument
- flags: written after a command's URI, that step's; -- says where what follows starts
- the flag unit: a folder a flag, each listed, its declaration; what holds down a chain; strict: what keeps a command from being run
- a command sent on: the flags in force written into its line, those that hold down a chain
- the log: three levels of detail, info without asking; an error and a warning always
- a record: a data container, its value's type in its headers; around a request, requestRecord; a continuation
- laid: one rule, a package's setup as it crosses in: runtime config from the last package only; a laid record at any position stamped by the clock; the hook files one record; the rest as they are
- the runtime layer's topics; the identity; the packages manifest; the runtime's data reads the service state's latest (mycelium-topic-folder's latest)
- check: an internal request, the mrepo's own: any layer, an action its config does not name; an action that names its states still by them
- a command as its writer would type it: its URI at its layer, its arguments, its flags as written, a word quoted as the shell reads it back

## `pass.test.js`

- a request from the inbox: taken in with no type check, understood from its line, queued, begun on its branch; returned: in done, sent back
- --flags help at the door: the command rewritten to help/annotate at its URI before it, its line kept as typed; its protocol not here: not run, returned failed
- --flags feedback at the door: the command rewritten to haici/feedback at its URI before it, its text every word after the flag, its line kept as typed
- refused at the inbox: returned failed, saying why in words; in done, sent back; the next one taken in
- no type check at the inbox: a record taken in as it is written (internal is trusted), a field its type does not name and all
- the mrepo's own: a line or its words, written as anyone writes one; trusted, its URI and its arguments still checked; nobody waits
- the number kept by name: a placeholder in the queue, .next-<number>, renamed in the commit that queues; after a restart the numbers go on from it
- a subrequest's answer back through the inbox, no type checked: admitted as its parent's continuation, added to the parent's branch by parent.number; a second, or one for no parent here, a stray
- a job's request waiting: its output queued under its parent by the runtime, its continuation, added to the branch, no type checked
- the jobs' outputs drained: each admitted under the offset its job reserved; admit failing, the output and those after it stay queued for the next call

## `printed.test.js`

- printed: the message, then each attachment a line, a value of AVRO's own types below it; a wrapper of a type not held by its size; a pointer by where it is

## `request.test.js`

- asked: a request as it arrives, the line as typed, who asked and where its answer goes its own
- understood: its form from its line, read by the one parser, where the writer stands; once
- filled: a request whose form came filled in, no line
- noted, measured: an entry a line, its metrics; a new request each, the one given unchanged
- returned: completed, done or failed, with what is said; its attachments by their base
- needed: the types a value attached needs written and not held, each once; a wrapper, a pointer, a value whose type is held: none
- attachments: a value into the wrapper and back; a pointer kept; a wrapper passed on unchanged; what cannot be written, a type not held: said; its form not checked

## `latest.test.js`

- latestOf: an action's read through exec.xpath, the latest taken; none; a tombstone as it is; a latest that is no record refused; no topic refused; no execution refused
- readLatest: by what it is given, an execution through exec.xpath, a repository hardcoded; hookOf and manifestOf on it
- updateOf: a document topic changed by an action, merged on its latest read through exec.xpath; the next record returned, nothing written

## `sources.test.js`

- the install's sources: the folders a manifest records; the packages they offer, each its bundle's file, the first folder winning

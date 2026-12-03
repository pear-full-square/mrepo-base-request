# mrepo-base-request

The mrepo request protocol: it takes requests in from the inbox and moves
them through pending, execute and done.

The inbox and the outbox are the `haicc` plane's, `haicc/inbox` and
`haicc/outbox`. A request arrives in a record. It is taken in at the inbox with no
type checked and checked against the mrepo's API, queued in `request/pending/default`, moved one at a time
into `request/execute`, then into `request/done`, and sent back through the
outbox (`haicc/outbox`). The module also holds the records, the boxes, logging, following,
and the mrepo's storage setting. The runtime runs it, one pass at a time.

## Links

- [flags](flags/)
- [lib](lib/)
- [test](test/)

## Design

The mrepo request protocol, base variant: a repository's inbox taken in,
each record
taken as it is written and validated against its API, placed in
`request/pending/default`; the next request moved into `request/execute`; a
returned one copied into `request/done` and answered. One pass at a time,
over data states, run by the repository's runtime (`mrepo-base-runtime`).
Also the records, the boxes and the local dispatcher, and the repository's
setting.

- **A record, a data container naming its content's type**
  (`mycelium-topic-folder`'s `record`, a topic implemented on a folder:
  `pathOf`, `next`, `latest`, `update`, imported from there, not
  offered here): around a request, one level, `requestRecord(topic,
  request, offset, key)` (`lib/record.js`), the request's type's URI in
  one place (`REQUEST`); each hand-over a new record, its topic the new
  place, around the same request. The runtime layer's topics, named
  here: `IDENTITY` (`/runtime/identity`, `{ uri }`, the mrepo's own
  unique URI, written at deploy by `identityRecord(uri, at)`, its offset
  and timestamp both `at`), `SERVICE_STATE` (`/runtime/service-state`,
  `{ state }`, where the mrepo has a service) and `HOOKS`
  (`/runtime/hooks`, below); `runtimeData` reads the service state's
  latest. The packages layer's, `MANIFEST` (`/packages/manifest`, a
  `package-manifest`, `MANIFEST_TYPE`, appended by the boot's `place`):
  `manifestOf(reader)`, its latest value, what every reader of it reads
  (by what it is given, `readLatest`, below). Their types are the runtime package's
  (`haiccing/base-package-runtime`, `types/`: `record`, `request`): the
  record and the request are made here by code made for them, with no
  schema at runtime; that they are their types' is checked at build
  time, in the runtime package's `types` test, by compatibility
  (`base-docs-avro`, "Build time and runtime apart").
- **What a package's setup lays, one rule** (`lib/laid.js`, the deploy's
  `lay` and `runtime/lay` alike): `isRuntimeConfig(path)`, what is laid
  from the package that defines the mrepo only (`runtime/*`,
  `avro/registry/*`, the links' index `links/*`; a layer's own
  `.layer.json` not); `laidRecord(path, bytes)`, a record not yet in its
  topic (a string `topic`, `offset` null, its value's type in its
  headers), at any position; `laying(files, clock)`, the files as they
  cross in, in path order: each laid record stamped with its offset by
  the clock (a tick-like function) and written under it in its topic's
  folder, the hook files one record of the hooks topic
  (`hooksRecord`), the rest as they are (`base-docs-avro`, "`base`
  runs on data change records").
- **A request is self-contained** (`lib/request.js`): its `command`, the
  line as typed; who asked and where its answer goes its own (`from`,
  `to`, `reply`), whatever carries it; its `number`, given as it is
  admitted; its `parent` (`{ mrepo, number }`), for a subrequest; its
  `sent`, where the subrequest it sent went (`{ at, mrepo, folder,
  offset }`); its `form`, the command as understood; its `processing`
  (log, metrics, whether it waits and how it continues);
  what is `returned`: `done` or `failed`, and a message, natural
  language, the outcome first, a fact a line. A function a step, each
  giving a new request: `asked`, `filled`, `understood`, `noted`,
  `measured`, `returned`, `isReturned`; `unread`, what stands for
  something that came in and is no request.
- **An answer's attachments, a value and its wrapper**
  (`lib/attachment.js`): the one place a value becomes the wrapper it is
  kept and sent as, and back, on `mycelium-value`'s `avro` handler by
  the types the mrepo holds. `wrapped(types, attachments)`, as an answer
  is written: a value (`{ name, type, value }`) the wrapper, its content
  the value's bytes by its type, base64; a pointer (`{ name, type, at }`)
  kept; a wrapper already built passed on as it is; nothing of its form
  checked (we fail on an inability to function, never on a check
  inside); a value that cannot be written, or of a type not held: `not
  attached: <name> (<type>)`, its cause why (as the library says it). `opened(types, attachments)`, as action code is handed an answer:
  each wrapper its value; one of a type not held the wrapper as it is,
  its `value` refused when asked for, said. `handed(types, returned)`:
  what was returned, so. `needed(types, attachments)`: the types the
  values attached need written and the mrepo does not hold, each once,
  for the runtime to request of the schema registry first. Told apart by
  their keys, never by content. A
  script's lines (`runLines`) hand them so when given the types.
- **A request's name is its offset** (`lib/record.js`): the
  milliseconds since the epoch when it arrived at the mrepo, a number,
  never two the same there: on every record around it (`offset`), and
  its name in every layer, 13 digits (`nameOf`); its identity
  throughout, `{ mrepo, layer, offset }` (the mrepo it went to, the
  plane's inbox it went into, the offset given there). One mrepo's: a
  request from another (a subrequest's answer, pushed on this inbox)
  gets its own here, on its record.
- **A request's number** (`admit`, `numberOf`, `NEXT`): given as it is
  admitted into pending, never two the same in the mrepo; it names the
  request's execution branch and is the parent id a subrequest carries.
  Kept by name (the human: "no need to scan ... if you put a placeholder
  file in pending with the last or next number you can resolve it with
  one read"; "not a document with the number within. A placeholder file
  with encoded filename"): an empty file in `request/pending/default`,
  `.next-<number>`, the next number; read by its name, one listing;
  renamed to the next in the commit that queues the request (as the
  pointer is written with it); none there yet (a fresh mrepo), the first
  is 1, the placeholder made with the first admission. No scan, no
  counter in memory: after a restart the numbers go on from it. A
  request refused takes none; a continuation keeps its child's.
- **The drop method** (`lib/boxes.js`): `drop(dir, request)`, the one
  way anyone drops a request into an mrepo's inbox: its offset given
  under the inbox folder's lock (a streaming folder,
  `mycelium-topic-folder`), on the record around it, its topic the
  plane's inbox (`/haicc/inbox`), the file written: its offset back, the
  sender's confirmation.
  `completed(dir, offset)` waits for its response in the outbox folder
  under the same offset. The mrepo's own requests take their offsets
  from the same lock (`offsetOf(ctx)`, the runtime's `ctx.offset`).
- **The boxes are layers**, the `haicc` plane's (the management plane),
  `haicc/inbox` and `haicc/outbox` (non-atomic), their names once in
  `lib/boxes.js`: the plane (`PLANE`), the layers (`INBOX_LAYER`,
  `OUTBOX_LAYER`), their records' topics, the plane's positions
  (`INBOX`, `/haicc/inbox`; `OUTBOX`, `/haicc/outbox`), their folders,
  `<dir>/haicc/inbox/` and `<dir>/haicc/outbox/` (`inboxOf(dir)`,
  `outboxOf(dir)`; `hasInbox(dir)`, whether there is one). Posting is a
  commit, `post(ctx, record)` (an input adding its commit: native git)
  or `post(ctx)` (the inbox folder's new records, the layer's working
  tree: what came after the layer's last); answers committed into
  `haicc/outbox`, then written into the outbox folder; nothing removed.
  A record's topic is not checked as it is taken in: internal is
  trusted (`base-docs-avro`, "Internal is trusted").
- **Streaming layers** (`lib/layer.js`, `STREAMED`): the runtime's own
  streams, `haicc/inbox`, `haicc/outbox`, `request/done` (`STREAMS`) and
  `xpath/log`, what only grows, keep a record in folders by its offset's
  digits (`/<layer>/17953/179531/<offset>.json`; the levels [5, 6]);
  pending and execute are flat, the same names. Internal code: their
  storage hardcoded, their records type checked at build time; no
  config, no variant read (the human, 2026-12-01: "this is internal code that should watch the folder, doesn't need xpath - hardcoded. Harcoded and type checked at build remains. Internal code may or may not use xpath"). Their variants (a stream's record,
  `<...>/stream/record`) are for code that does not know them: an XPath
  reading. A box the runtime makes itself is made with its config, its
  mode and what it is for (`ensure`, `declarationOf`), and its variant
  (`variantOf`). `layer(ctx, name)` reads and writes a record by
  its name alone.
- **First come, first served** (`arriving`, `POINTER`): the inbox is
  taken in past a pointer, the last record taken
  (`request/pending/default/.pointer.json`), moved in the commit that
  queues the record; none taken ahead of another. The inbox is read as
  it is kept, its records after the pointer in their natural order
  (`layer(ctx, name).list({ after })`): only the folders from the
  pointer's on are walked; no XPath, no variant.
- **A queue beside an mrepo** (`queueOf`, `keyed(topic, valueType,
  value, key)`): a component's side boxes, records taken and removed,
  under a key of the exchange's own: no stream.
- **Logs and following**: `logger(detail)` (`log(level, event, line)`: an
  entry the request type's, `time`, `level`, `event`, and what happened,
  a line;
  `error` and `warn` always kept, of `info`, `verbose`, `debug` as much
  as `detail` says, `info` by default; `level(to)` sets it from there on);
  `follow({ dir, name })` prints
  each record as it arrives in an mrepo's request layers and its children's
  in view, one compact line a record, its topic the full path; `settled()`:
  every request done (none pending or executing in any of them).
- **A request's form**: `{ protocol, action, uri, args, flags }`, the
  arguments a list of texts, unnamed, the flags a record, a field a flag. A request
  is asked as a command line, as it is typed: `<protocol>/<action> <URI>
  <argument>...`. Its line is read by the one parser (`words`, the
  shell's way; `lineOf`, words written as a line, the way back) and
  understood on its way into pending (`understood`: `read(words,
  protocols, at)`, `interpret`): the protocol alone takes its default
  action (its config's `default`). The line stays the request's
  `command`, beside its form.
- **A continuation** (`lib/record.js`: `continuationOf`, `CEILING`): a
  request's processing may hold a script
  for who asked to go on with: `{ at, script }`, shell text calling
  `haicc`, at most 64 KiB, and the position it is run for.
- **Flags** (`lib/flags.js`, the flags there are in `flags/`, a folder
  each): written after a command's URI, after
  `--flags`, space separated, a flag alone or `key=value`: that step's.
  The list runs to the end of the command, or to a `--` with its
  arguments after it. In the form a record, `flags`, a field each flag there is, each its
  own type (`typed`, `NONE`; the runtime package's `requestFlags`): one
  that stands alone a boolean, false when not written; one that takes a
  value a text, null when not written. Every function reads the map as
  written and the record the same (`chained`: those that hold down a
  chain; `carrying(words, flags, protocols)`: a command sent on, or run
  inside another, with them written into its words, at the head of its
  own list or in one of its own after its URI). After the URI of
  an action that passes its words on (its config: `command: true`) the
  list is that step's and the next command starts after the `--` that
  closes it. A list is closed by `--` or by the end of the command,
  nothing else: every word in between is a flag. The next command's
  words are left as written.
  `layer=<name>`: the layer the command's own URI is read at, `main`
  by default (`LAYER`, `layerOf`, `layerFor`); the URI of an action that
  passes on stays in `main`, a position.
  `FLAGS`: the flags there are, each its declaration (`flags/`): its
  kind, its scope, the values it takes (`log`: `info`, `verbose`,
  `debug`); `sorted(flags)`: those, and the others, each with why.
  **Strict** (`problems(form, protocols)`): a flag that is none, a
  value its flag does not take, a rewrite on a command that is not the
  last, a rewrite whose protocol is not here, more than one rewrite:
  nothing of the command is run; at the door the request is returned
  `failed`, `Not run: its flags.`, then each reason a line, each a
  warning in its log too.
  The flags there are now: `log`, `layer`, `physical`, `batch`, `help`
  (a rewrite, `rewrites(flags)`: the command it is on made
  `help/annotate` at the same URI before the door, which checks that
  one; in `read`), `feedback` (a rewrite to `haici/feedback`, a tail,
  its text every word after it: `split` reads it). `container` (a
  deploy into a container) comes back with the container package, when
  it is brought over.
- **A request's URI is relative**: no leading slash, as written where
  its writer stands. `.` is the position itself, and so is none given;
  `./x` is `x`. A leading slash is refused.
- **Inside, a URI is a chain of parts, one pattern for every request**
  (the human, 2026-11-26: "to avoid having to parse repeatedly"; "it
  always starts with the mrepo layer to begin with. That is then follow
  by URI local root positions, ending in a relative end URI"; "use one
  path"): the layer first, then the local root positions gone through,
  then the URI as written, the last; kept apart, so no boundary is
  parsed again. A request stands at `main` (`STANDING`) unless a
  position or a flag says another: `host` is `["main", "host"]`, no URI
  `["main", "."]`; a command executed at a position in `main`
  (`haicc`'s `goto`) stands there: `["main", "swarms/swarm-1", "."]`;
  another layer by its flag: `["runtime", "hooks"]`. What led to this
  mrepo is not in it: forward visibility only. The mrepo's own requests
  (a hook's line) are written the same way; they differ in what they
  are allowed (any layer), not in their URI; no request is asked
  whether a protocol is active for now (`base-docs-package`,
  `mrepo/protocols`, "Gate"). Read as one URI, for a query: its parts joined
  (`joined`). The URI functions are `mycelium-uri`'s, offered here too:
  `relative`, `segmented`, `joined`, `positionOf`, `slashed`.
- **No type checked at the inbox** (`base-docs-avro`, "Internal is
  trusted"): every writer into it is trusted, writing by the types, so
  a record is taken in as it is written; nothing is checked by a type
  where it is read, and no type is needed to take it in. What cannot be
  taken in at all, a record that does not read (`not a record: <why>`)
  or one that holds no request (`not a record around a request: no
  value in it`), is refused: returned failed as what stands for it
  (`unread`), the error inside, in `request/done` (`base-docs-hdlc`,
  "Single concern": an exception path never holds the work up).
- **One way into pending** (`admit(ctx, request, { origin })`): the
  inbox's requests and internal ones (`internal(ctx, command)`, the
  mrepo's own, a line or its words) pass the same handler, validated by
  where they come from; refused, the request returned `failed` in
  `request/done` (`refusal`: `Refused, nothing run.`, then why, a fact
  a line) and sent back where it names (`reply`). No mark: a request is
  internal when the inbox has no record of it (`isInternal(ctx, name)`).
  `ctx.intake === false`: the inbox not taken in yet.
- **A request begins on its own branch** (`begin`, `principals`,
  `requestBranch`): from pending straight onto
  `execute/<number>/request/execute`, its principal, under its name;
  never into `request/execute` itself, which only receives returned
  requests by merge, on their way to done. One at a time: the next
  begins when no branch is being processed.
- **Waiting principals and their continuations** (`principals`,
  `continues`): a branch not being processed has one, which waits
  (`processing.waiting`, `{ resume }`). Its subrequest's answer comes
  back as its continuation: a completed request whose `parent` is this
  mrepo and the principal's number. A command sent on: the child's
  completed request is picked up from the linked mrepo's outbox and
  pushed on this mrepo's inbox by the runtime (`mrepo-base-runtime`, the
  way back); the intake admits it as its parent's continuation, queued,
  the pointer moved with it, no type checked, as any record from the
  inbox, and not checked by an API, not numbered. A job's: its
  output queued into pending by the runtime as the job's promise ends
  (`mrepo-base-execute`'s `park`), under the offset it reserved, its key
  that offset. That queue (`ctx.responses`, in the runtime's memory) is
  admitted by one function, `drain(ctx)`, beside `admit`, which the
  runtime's pass calls: an output comes off the queue only once it is
  admitted; `admit` failing, it and those after it stay queued for the
  next call. Either way, at the front of the queue, it is added to its
  parent's branch, found by `parent.number`, as a record of its own;
  `principals` finds it there by `parent.number`. Merged in with its
  parent, it goes to `request/done` and is not sent back. A second, or
  one whose parent no longer waits, goes to `request/done`, a stray; so
  does a completed request at the inbox whose parent is not here.
  `settled()` counts any request branch as not done.
- **What is missing is said** (`missing(cfg, uri, args)`): an action's
  config names what it needs, a target (`target`: the URI as written, its
  last segment, is not `.`, the mrepo itself) and its arguments (`args`, by name, `?` optional). One not
  given: `missing argument: <name>`, with or without a service, before
  the URI is looked at.
- **Checked** (`check`): its URI canonical; from outside, against the
  protocols the runtime loaded (`ctx.protocols`): the protocol loaded
  (one that is not, said with those that are), the action configured,
  what its config asks for given (`missing`, the target first), the URI
  one its config offers (`offers`: the URI behind the layer it stands at,
  `uriAt`, a command that passes on in `main` only; one of its patterns,
  `matches`; a target where the action needs one; the door's rule for a
  URI, written once, help's `annotate` using it too); and, as it executes, an
  action that names its states in one of them. Nothing of activation:
  every protocol loaded can be requested, no gate for now
  (`base-docs-package`, `mrepo/protocols`, "Gate").
- **A topic's latest, by what reads it** (`lib/latest.js`; `base-docs-xpath`,
  "XPath everywhere, logically", "Where it holds"): `latestOf(exec,
  topic)`, an action's read through `exec.xpath` (`<topic>/*`, the first
  taken), none where the topic has no record or its layer is absent; a
  position that is no topic refused, a latest that is no record (never
  read as none, so `updateOf` never writes over what it could not read),
  and a reader that is no execution (never read another way); `readLatest(reader, topic)`, a reader called
  from both: `latestOf` where it is given an execution (it has `xpath`),
  `mycelium-topic-folder`'s `latest` where it is given the runtime's (a
  repository): `hookOf` and `manifestOf` read so; `updateOf(exec, topic,
  valueType, field, changes)`, a document topic changed by an action,
  `merged` on `latestOf`, the next record for the caller to write by its
  path.
- **Hooks** (`hookOf(reader, transition)`, `hookFileOf`, `hooksRecord`,
  `HOOKS`, `TRANSITIONS`, `lib/hooks.js`): the commands of a status
  transition, one record of the runtime layer's hooks topic
  (`/runtime/hooks`), its value the document of the mrepo's hooks by
  transition (`hooks`, the runtime package's type, each a
  `hook/script`, `{ text }`), made as it is laid from the defining
  package's `runtime/hooks/<transition>.haicc` files; `hookOf` reads
  the latest (a tombstone: none), by what it is given (`readLatest`); its lines simple commands run as the
  mrepo's own requests. The runtime fires `boot` as
  it starts, then `commission` (once: the runtime starts at a deploy
  only, the deploy waiting for it), and `decommission` when a teardown
  asks, before it is stopped; the service fires `initialise`, `start`,
  `stop`, `shutdown`.
- **The install's sources** (`sourcesOf(manifest)`, `available(folders)`,
  `lib/sources.js`): the folders a packages manifest records
  (`folder:<path>`), and every package they offer, `{ pkg, file }`, the
  first folder that holds one winning; what documents the sources reads
  them so (`mrepo-base-info`'s `extract`). The boot's own reading
  (`mrepo-base-boot`, `fetch`) and the registry's (`mrepo-base-avro-registry`,
  `internal/store`) stay theirs for now (`base-docs-hdlc`, `known-issues`).
- **A layer's records** (`layer(ctx, branch)`): one JSON document a
  record, `<name>.json`, listed in the order they arrived (the commit
  chain). A layer's config, `.layer.json` (committed with it when built from
  a structure), is not one of its records, nor is it posted from the inbox
  folder.
- **The setting** (`setting(work)`): `<work>/mrepo.json`,
  `{ "storage": "git" | "filesystem" | "p2p", "name" }` (native git;
  p2p-git with every layer on the filesystem, no Corestore; the p2p host
  over its Corestore and disk side); without it the p2p host.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): the inbox on p2p-git and native git, the pass (a request taken in, refused, the mrepo's own, its number kept by name and going on after a restart, a subrequest's answer back through the inbox as its parent's continuation, the jobs' outputs drained), a request's steps, a command interpreted, the check of a request (state, internal), hooks and a script's lines, what a setup lays, flags, the log, a record, the install's sources; each test by its name in [test/](test/).

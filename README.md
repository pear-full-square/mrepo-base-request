# mrepo-base-request

The mrepo request protocol: it takes requests in from the inbox and moves them through pending, execute and done.

## Links

- [flags](flags/)
- [lib](lib/)
- [test](test/)

## Protocol

- **The boxes**: the inbox and the outbox are the `haicc` plane's, `haicc/inbox` and `haicc/outbox`.
- **A request's way**: it arrives in a record, is taken in at the inbox with no type checked and checked against the mrepo's API, and is queued in `request/pending/default`.
- **Its execution**: it is moved one at a time into `request/execute`, then into `request/done`, and sent back through the outbox, `haicc/outbox`.
- **Also held**: the records, the boxes, logging, following, and the mrepo's storage setting.
- **Run**: the runtime runs it, one pass at a time.

## Design

- **The base variant**: a repository's inbox taken in, each record taken as it is written and validated against its API, placed in `request/pending/default`.
- **Execute and done**: the next request moved into `request/execute`; a returned one copied into `request/done` and answered.
- **Its runtime**: one pass at a time, over data states, run by the repository's runtime, `mrepo-base-runtime`.
- **Also run by it**: the records, the boxes and the local dispatcher, and the repository's setting.

## Records

- **A record**: a data container naming its content's type, `mycelium-topic-folder`'s `record`, a topic implemented on a folder.
- **Imported, not offered**: `pathOf`, `next`, `latest`, `update` are imported from there, not offered here.
- **Around a request**: one level, `requestRecord(topic, request, offset, key)`, `lib/record.js`, the request's type's URI in one place, `REQUEST`.
- **Each hand-over**: a new record, its topic the new place, around the same request.
- **IDENTITY**: the runtime layer's topic `/runtime/identity`, `{ uri }`, the mrepo's own unique URI, written at deploy by `identityRecord(uri, at)`, its offset and timestamp both `at`.
- **SERVICE_STATE**: the runtime layer's topic `/runtime/service-state`, `{ state }`, where the mrepo has a service; `runtimeData` reads its latest.
- **HOOKS**: the runtime layer's topic `/runtime/hooks`, under Hooks below.
- **MANIFEST**: the packages layer's topic `/packages/manifest`, a `package-manifest`, `MANIFEST_TYPE`, appended by the boot's `place`.
- **manifestOf**: `manifestOf(reader)`, its latest value, what every reader of it reads, by what it is given, `readLatest`.
- **Their types**: the runtime package's, `haiccing/base-package-runtime`, `types/`: `record`, `request`.
- **No schema at runtime**: the record and the request are made here by code made for them.
- **Checked at build time**: that they are their types' is checked in the runtime package's `types` test, by compatibility, `base-docs-avro`, "Build time and runtime apart".

## Laid

- **One rule**: what a package's setup lays, `lib/laid.js`, the deploy's `lay` and `runtime/lay` alike.
- **isRuntimeConfig**: `isRuntimeConfig(path)`: what is laid from the package that defines the mrepo only, `runtime/*`, `avro/registry/*`, the links' index `links/*`; a layer's own `.layer.json` not.
- **laidRecord**: `laidRecord(path, bytes)`: a record not yet in its topic, a string `topic`, `offset` null, its value's type in its headers, at any position.
- **laying**: `laying(files, clock)`: the files as they cross in, in path order.
- **Stamped**: each laid record stamped with its offset by the clock, a tick-like function, and written under it in its topic's folder.
- **The hook files**: one record of the hooks topic, `hooksRecord`; the rest as they are, `base-docs-avro`, "`base` runs on data change records".

## Requests

- **A request is self-contained**: `lib/request.js`; its `command`, the line as typed.
- **from, to, reply**: who asked and where its answer goes are its own, whatever carries it.
- **number**: given as it is admitted.
- **parent**: `{ mrepo, number }`, for a subrequest.
- **sent**: where the subrequest it sent went, `{ at, mrepo, folder, offset }`.
- **form**: the command as understood.
- **processing**: its log, metrics, whether it waits and how it continues.
- **returned**: `done` or `failed`, and a message, natural language, the outcome first, a fact a line.
- **A function a step**: each giving a new request: `asked`, `filled`, `understood`, `noted`, `measured`, `returned`, `isReturned`.
- **unread**: what stands for something that came in and is no request.

## Attachments

- **A value and its wrapper**: `lib/attachment.js`, the one place a value becomes the wrapper it is kept and sent as, and back, on `mycelium-value`'s `avro` handler by the types the mrepo holds.
- **wrapped**: `wrapped(types, attachments)`, as an answer is written: a value, `{ name, type, value }`, the wrapper, its content the value's bytes by its type, base64.
- **A pointer**: `{ name, type, at }`, kept; a wrapper already built passed on as it is.
- **Nothing of its form checked**: we fail on an inability to function, never on a check inside.
- **Not attached**: a value that cannot be written, or of a type not held: `not attached: <name> (<type>)`, its cause why, as the library says it.
- **opened**: `opened(types, attachments)`, as action code is handed an answer: each wrapper its value.
- **A type not held**: opened, the wrapper as it is, its `value` refused when asked for, said.
- **handed**: `handed(types, returned)`: what was returned, so.
- **needed**: `needed(types, attachments)`: the types the values attached need written and the mrepo does not hold, each once, for the runtime to request of the schema registry first.
- **Told apart**: by their keys, never by content.
- **A script's lines**: `runLines` hands them so when given the types.

## Names and numbers

- **A request's name is its offset**: `lib/record.js`: the milliseconds since the epoch when it arrived at the mrepo, a number, never two the same there.
- **Where**: on every record around it, `offset`, and its name in every layer, 13 digits, `nameOf`.
- **Its identity throughout**: `{ mrepo, layer, offset }`: the mrepo it went to, the plane's inbox it went into, the offset given there.
- **One mrepo's**: a request from another, a subrequest's answer pushed on this inbox, gets its own here, on its record.
- **A request's number**: `admit`, `numberOf`, `NEXT`: given as it is admitted into pending, never two the same in the mrepo.
- **What it names**: the request's execution branch, and it is the parent id a subrequest carries.
- **Kept by name, the human's words**: "no need to scan ... if you put a placeholder file in pending with the last or next number you can resolve it with one read".
- **Not a document**: "not a document with the number within. A placeholder file with encoded filename".
- **The placeholder**: an empty file in `request/pending/default`, `.next-<number>`, the next number, read by its name, one listing.
- **Renamed**: to the next in the commit that queues the request, as the pointer is written with it.
- **None there yet**: a fresh mrepo: the first is 1, the placeholder made with the first admission.
- **No scan**: no counter in memory; after a restart the numbers go on from it.
- **Refused or continued**: a request refused takes none; a continuation keeps its child's.

## Boxes

- **The drop method**: `lib/boxes.js`, `drop(dir, request)`, the one way anyone drops a request into an mrepo's inbox.
- **Its offset**: given under the inbox folder's lock, a streaming folder, `mycelium-topic-folder`, on the record around it, its topic the plane's inbox, `/haicc/inbox`.
- **The file written**: its offset back, the sender's confirmation.
- **completed**: `completed(dir, offset)` waits for its response in the outbox folder under the same offset.
- **The mrepo's own**: its requests take their offsets from the same lock, `offsetOf(ctx)`, the runtime's `ctx.offset`.
- **The boxes are layers**: the `haicc` plane's, the management plane, `haicc/inbox` and `haicc/outbox`, non-atomic.
- **Their names once**: in `lib/boxes.js`: the plane, `PLANE`, the layers, `INBOX_LAYER`, `OUTBOX_LAYER`, and their records' topics.
- **The plane's positions**: `INBOX`, `/haicc/inbox`; `OUTBOX`, `/haicc/outbox`.
- **Their folders**: `<dir>/haicc/inbox/` and `<dir>/haicc/outbox/`, `inboxOf(dir)`, `outboxOf(dir)`; `hasInbox(dir)`, whether there is one.
- **Posting is a commit**: `post(ctx, record)`, an input adding its commit, native git.
- **Posting the folder**: `post(ctx)`, the inbox folder's new records, the layer's working tree: what came after the layer's last.
- **Answers**: committed into `haicc/outbox`, then written into the outbox folder; nothing removed.
- **A record's topic**: not checked as it is taken in: internal is trusted, `base-docs-avro`, "Internal is trusted".

## Layers

- **Streaming layers**: `lib/layer.js`, `STREAMED`: the runtime's own streams, `haicc/inbox`, `haicc/outbox`, `request/done`, `STREAMS`, and `xpath/log`, what only grows.
- **Their folders**: a record kept in folders by its offset's digits, `/<layer>/17953/179531/<offset>.json`, the levels [5, 6].
- **Pending and execute**: flat, the same names.
- **Internal code**: their storage hardcoded, their records type checked at build time; no config, no variant read.
- **The human, 2026-12-01**: "this is internal code that should watch the folder, doesn't need xpath - hardcoded. Harcoded and type checked at build remains. Internal code may or may not use xpath".
- **Their variants**: a stream's record, `<...>/stream/record`, are for code that does not know them: an XPath reading.
- **A box the runtime makes**: made with its config, its mode and what it is for, `ensure`, `declarationOf`, and its variant, `variantOf`.
- **layer**: `layer(ctx, name)` reads and writes a record by its name alone.
- **A layer's records**: `layer(ctx, branch)`: one JSON document a record, `<name>.json`, listed in the order they arrived, the commit chain.
- **A layer's config**: `.layer.json`, committed with it when built from a structure, is not one of its records, nor is it posted from the inbox folder.

## Intake

- **First come, first served**: `arriving`, `POINTER`: the inbox is taken in past a pointer, the last record taken, `request/pending/default/.pointer.json`.
- **The pointer moved**: in the commit that queues the record; none taken ahead of another.
- **Read as kept**: the inbox's records after the pointer in their natural order, `layer(ctx, name).list({ after })`.
- **Only from the pointer**: only the folders from the pointer's on are walked; no XPath, no variant.
- **A queue beside an mrepo**: `queueOf`, `keyed(topic, valueType, value, key)`: a component's side boxes, records taken and removed, under a key of the exchange's own: no stream.
- **No type checked at the inbox**: `base-docs-avro`, "Internal is trusted": every writer into it is trusted, writing by the types, so a record is taken in as it is written.
- **No type needed**: nothing is checked by a type where it is read, and no type is needed to take it in.
- **What cannot be taken in**: a record that does not read, `not a record: <why>`, or one that holds no request, `not a record around a request: no value in it`.
- **Refused**: returned failed as what stands for it, `unread`, the error inside, in `request/done`, `base-docs-hdlc`, "Single concern": an exception path never holds the work up.
- **One way into pending**: `admit(ctx, request, { origin })`: the inbox's requests and internal ones, `internal(ctx, command)`, the mrepo's own, a line or its words, pass the same handler, validated by where they come from.
- **A refusal**: the request returned `failed` in `request/done`, `refusal`: `Refused, nothing run.`, then why, a fact a line, and sent back where it names, `reply`.
- **No mark**: a request is internal when the inbox has no record of it, `isInternal(ctx, name)`.
- **ctx.intake**: `false`: the inbox not taken in yet.

## Logs and following

- **logger**: `logger(detail)`, `log(level, event, line)`: an entry the request type's, `time`, `level`, `event`, and what happened, a line.
- **Levels**: `error` and `warn` always kept, of `info`, `verbose`, `debug` as much as `detail` says, `info` by default; `level(to)` sets it from there on.
- **follow**: `follow({ dir, name })` prints each record as it arrives in an mrepo's request layers and its children's in view, one compact line a record, its topic the full path.
- **settled**: `settled()`: every request done, none pending or executing in any of them.

## Commands

- **A request's form**: `{ protocol, action, uri, args, flags }`, the arguments a list of texts, unnamed, the flags a record, a field a flag.
- **Asked as a command line**: as it is typed: `<protocol>/<action> <URI> <argument>...`.
- **The one parser**: its line read by `words`, the shell's way; `lineOf`, words written as a line, the way back.
- **Understood**: on its way into pending, `understood`: `read(words, protocols, at)`, `interpret`.
- **The default action**: the protocol alone takes its default action, its config's `default`.
- **The line stays**: the request's `command`, beside its form.
- **A continuation**: `lib/record.js`: `continuationOf`, `CEILING`: a request's processing may hold a script for who asked to go on with.
- **Its form**: `{ at, script }`, shell text calling `haicc`, at most 64 KiB, and the position it is run for.

## Flags

- **Where**: `lib/flags.js`, the flags there are in `flags/`, a folder each.
- **Written**: after a command's URI, after `--flags`, space separated, a flag alone or `key=value`: that step's.
- **The list's end**: the list runs to the end of the command, or to a `--` with its arguments after it.
- **In the form**: a record, `flags`, a field each flag there is, each its own type, `typed`, `NONE`, the runtime package's `requestFlags`.
- **Their types**: one that stands alone a boolean, false when not written; one that takes a value a text, null when not written.
- **The map and the record**: every function reads the map as written and the record the same.
- **chained**: those that hold down a chain.
- **carrying**: `carrying(words, flags, protocols)`: a command sent on, or run inside another, with them written into its words, at the head of its own list or in one of its own after its URI.
- **An action that passes on**: after the URI of an action that passes its words on, its config `command: true`, the list is that step's and the next command starts after the `--` that closes it.
- **A list closed**: by `--` or by the end of the command, nothing else: every word in between is a flag.
- **The next command**: its words left as written.
- **layer**: `layer=<name>`: the layer the command's own URI is read at, `main` by default, `LAYER`, `layerOf`, `layerFor`.
- **Passing on**: the URI of an action that passes on stays in `main`, a position.
- **FLAGS**: the flags there are, each its declaration, `flags/`: its kind, its scope, the values it takes, `log`: `info`, `verbose`, `debug`.
- **sorted**: `sorted(flags)`: those, and the others, each with why.
- **Strict**: `problems(form, protocols)`: a flag that is none, a value its flag does not take, a rewrite on a command that is not the last, a rewrite whose protocol is not here, more than one rewrite.
- **Not run**: nothing of the command is run; at the door the request is returned `failed`, `Not run: its flags.`, then each reason a line, each a warning in its log too.
- **The flags now**: `log`, `layer`, `physical`, `batch`, `help`, `feedback`.
- **help**: a rewrite, `rewrites(flags)`: the command it is on made `help/annotate` at the same URI before the door, which checks that one; in `read`.
- **feedback**: a rewrite to `haici/feedback`, a tail, its text every word after it: `split` reads it.
- **container**: a deploy into a container, comes back with the container package, when it is brought over.

## URIs

- **A request's URI is relative**: no leading slash, as written where its writer stands.
- **The position**: `.` is the position itself, and so is none given; `./x` is `x`; a leading slash is refused.
- **Inside, a chain of parts**: one pattern for every request: the layer first, then the local root positions gone through, then the URI as written, the last.
- **The human, 2026-11-26**: "to avoid having to parse repeatedly"; "it always starts with the mrepo layer to begin with. That is then follow by URI local root positions, ending in a relative end URI"; "use one path".
- **Kept apart**: so no boundary is parsed again.
- **Standing**: a request stands at `main`, `STANDING`, unless a position or a flag says another.
- **Examples**: `host` is `["main", "host"]`, no URI `["main", "."]`; another layer by its flag: `["runtime", "hooks"]`.
- **At a position**: a command executed at a position in `main`, `haicc`'s `goto`, stands there: `["main", "swarms/swarm-1", "."]`.
- **Forward visibility only**: what led to this mrepo is not in it.
- **The mrepo's own requests**: a hook's line, written the same way; they differ in what they are allowed, any layer, not in their URI.
- **No gate**: no request is asked whether a protocol is active for now, `base-docs-package`, `mrepo/protocols`, "Gate".
- **Read as one URI**: for a query, its parts joined, `joined`.
- **The URI functions**: `mycelium-uri`'s, offered here too: `relative`, `segmented`, `joined`, `positionOf`, `slashed`.

## Execution

- **A request begins on its own branch**: `begin`, `principals`, `requestBranch`: from pending straight onto `execute/<number>/request/execute`, its principal, under its name.
- **Never into request/execute**: which only receives returned requests by merge, on their way to done.
- **One at a time**: the next begins when no branch is being processed.
- **Waiting principals**: `principals`, `continues`: a branch not being processed has one, which waits, `processing.waiting`, `{ resume }`.
- **Its continuation**: its subrequest's answer comes back as it: a completed request whose `parent` is this mrepo and the principal's number.
- **A command sent on**: the child's completed request is picked up from the linked mrepo's outbox and pushed on this mrepo's inbox by the runtime, `mrepo-base-runtime`, the way back.
- **Admitted**: the intake admits it as its parent's continuation, queued, the pointer moved with it, no type checked, as any record from the inbox, and not checked by an API, not numbered.
- **A job's**: its output queued into pending by the runtime as the job's promise ends, `mrepo-base-execute`'s `park`, under the offset it reserved, its key that offset.
- **drain**: that queue, `ctx.responses`, in the runtime's memory, is admitted by one function, `drain(ctx)`, beside `admit`, which the runtime's pass calls.
- **Off the queue**: an output comes off the queue only once it is admitted; `admit` failing, it and those after it stay queued for the next call.
- **Added to its parent's branch**: either way, at the front of the queue, as a record of its own, found by `parent.number`; `principals` finds it there by `parent.number`.
- **Merged in**: with its parent, it goes to `request/done` and is not sent back.
- **A stray**: a second, or one whose parent no longer waits, goes to `request/done`; so does a completed request at the inbox whose parent is not here.
- **settled**: `settled()` counts any request branch as not done.

## Checks

- **What is missing is said**: `missing(cfg, uri, args)`: an action's config names what it needs, a target and its arguments.
- **target**: the URI as written, its last segment, is not `.`, the mrepo itself.
- **args**: by name, `?` optional.
- **One not given**: `missing argument: <name>`, with or without a service, before the URI is looked at.
- **Checked**: `check`: its URI canonical; from outside, against the protocols the runtime loaded, `ctx.protocols`.
- **Loaded**: the protocol loaded, one that is not, said with those that are; the action configured.
- **Given**: what its config asks for given, `missing`, the target first.
- **Offered**: the URI one its config offers, `offers`: the URI behind the layer it stands at, `uriAt`, a command that passes on in `main` only.
- **Its patterns**: one of its patterns, `matches`; a target where the action needs one.
- **The door's rule for a URI**: written once, help's `annotate` using it too.
- **Its states**: as it executes, an action that names its states in one of them.
- **Nothing of activation**: every protocol loaded can be requested, no gate for now, `base-docs-package`, `mrepo/protocols`, "Gate".

## Latest and hooks

- **A topic's latest, by what reads it**: `lib/latest.js`; `base-docs-xpath`, "XPath everywhere, logically", "Where it holds".
- **latestOf**: `latestOf(exec, topic)`, an action's read through `exec.xpath`, `<topic>/*`, the first taken; none where the topic has no record or its layer is absent.
- **Refused by latestOf**: a position that is no topic, a latest that is no record, never read as none so `updateOf` never writes over what it could not read, and a reader that is no execution, never read another way.
- **readLatest**: `readLatest(reader, topic)`, a reader called from both: `latestOf` where it is given an execution, it has `xpath`, `mycelium-topic-folder`'s `latest` where it is given the runtime's, a repository.
- **Read so**: `hookOf` and `manifestOf`.
- **updateOf**: `updateOf(exec, topic, valueType, field, changes)`, a document topic changed by an action, `merged` on `latestOf`, the next record for the caller to write by its path.
- **Hooks**: `hookOf(reader, transition)`, `hookFileOf`, `hooksRecord`, `HOOKS`, `TRANSITIONS`, `lib/hooks.js`: the commands of a status transition.
- **One record**: of the runtime layer's hooks topic, `/runtime/hooks`, its value the document of the mrepo's hooks by transition, `hooks`, the runtime package's type, each a `hook/script`, `{ text }`.
- **Made as laid**: from the defining package's `runtime/hooks/<transition>.haicc` files.
- **hookOf**: reads the latest, a tombstone: none, by what it is given, `readLatest`; its lines simple commands run as the mrepo's own requests.
- **The runtime fires**: `boot` as it starts, then `commission`, once: the runtime starts at a deploy only, the deploy waiting for it, and `decommission` when a teardown asks, before it is stopped.
- **The service fires**: `initialise`, `start`, `stop`, `shutdown`.

## Sources and setting

- **The install's sources**: `sourcesOf(manifest)`, `available(folders)`, `lib/sources.js`: the folders a packages manifest records, `folder:<path>`.
- **What they offer**: every package they offer, `{ pkg, file }`, the first folder that holds one winning.
- **Its reader**: what documents the sources reads them so, `mrepo-base-info`'s `extract`.
- **Theirs for now**: the boot's own reading, `mrepo-base-boot`, `fetch`, and the registry's, `mrepo-base-avro-registry`, `internal/store`, `base-docs-hdlc`, `known-issues`.
- **The setting**: `setting(work)`: `<work>/mrepo.json`, `{ "storage": "git" | "filesystem" | "p2p", "name" }`.
- **Its storages**: native git; p2p-git with every layer on the filesystem, no Corestore; the p2p host over its Corestore and disk side.
- **Without it**: the p2p host.

## Tests

- **Run**: `brittle-bare test/*/*.test.js`, Bare installed.
- **The inbox and the pass**: the inbox on p2p-git and native git; the pass: a request taken in, refused, the mrepo's own, its number kept by name and going on after a restart.
- **Continuations**: a subrequest's answer back through the inbox as its parent's continuation, the jobs' outputs drained.
- **The rest**: a request's steps, a command interpreted, the check of a request, state and internal, hooks and a script's lines, what a setup lays, flags, the log, a record, the install's sources.
- **Each test by its name**: in `test/`.

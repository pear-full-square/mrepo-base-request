# lib/

The parts of mrepo-base-request, a file each, imported by its `index.js`.

## Parts

- **attachment.js**: an answer's attachments between a value and the wrapper it is kept and sent as: `wrapped`, `opened`, `handed`; `needed`, the types a value written asks for that are not held.
- **attachment.js, how**: on `mycelium-value`'s `avro` handler, by the types the mrepo holds; a wrapper handed to action code passed on as it came.
- **boxes.js**: a repository's boxes, as layers: the `haicc` plane's, `haicc/inbox` and `haicc/outbox`, their names once: the plane, the layers, the topics `/haicc/inbox` and `/haicc/outbox`, the folders.
- **boxes.js, storage**: non-atomic, git on disk, streaming: a record a document under its offset, in folders by its digits.
- **boxes.js, the drop method**: the one way a record is dropped into an inbox; nothing removed, housekeeping later.
- **command.js**: a command: a request as it is typed, its parts in order, `<protocol>/<action> <URI> <argument>...`, interpreted into the form the mrepo works with.
- **command.js, rewrites**: a rewrite flag applied, `help`, `feedback`: the command made `help/annotate`, `haici/feedback` before the door.
- **command.js, asWritten**: a command as its writer would type it, from its form: its URI at its layer, its flags as written.
- **flags.js**: a request's flags: what is asked of the way a request is handled, beside what it asks for; the flags there are, `flags/`, read, none named; a tail flag's text, every word after it, `split`.
- **follow.js**: the requests followed, as they move: each record arriving in an mrepo's request layers, pending, execute, done, and its children's in view, `<dir>/main/<name>/`, theirs too.
- **follow.js, printed**: as it is stored, one compact line a record, its envelope's topic the full path, `/boot/request/done`, `/boot/main/host/request/pending/default`.
- **hooks.js**: the commands an mrepo runs on a status transition, one record of the runtime layer's hooks topic, `/runtime/hooks`, the document of its hooks by transition.
- **hooks.js, made**: from its defining package's `.haicc` files as they are laid, `hooksRecord`; `hookOf` reads the latest.
- **latest.js**: a topic's latest record, by what reads it: an action's through `exec.xpath`, `latestOf`, refusing a position that is no topic, and a reader that is no execution.
- **latest.js, readers**: a reader called from both by what it is given, `readLatest`: `hookOf`, `manifestOf`; a document topic changed by an action, `updateOf`, `merged` on `latestOf`.
- **laid.js**: what a package's setup lays, one rule for the deploy's `lay` and `runtime/lay`: runtime config from the defining package only, `isRuntimeConfig`.
- **laid.js, records**: a laid record at any position stamped by a clock, `laidRecord`; the hook files one record, `laying`.
- **lines.js**: a script's lines: each split into its words as the shell splits them, `words`, `parse`.
- **lines.js, send**: sent through the mrepo's own inbox as its own, `send`: its completed form back, its request's offset beside it, to read its record after, its response waited for.
- **lines.js, run**: run one after the other, the first that fails ending them, `run`.
- **layer.js**: records in a layer of the repository, a git branch: one JSON document a record, its name its offset; a streaming layer's in folders by its digits.
- **printed.js**: what the `haicc` command prints of a request returned, by default, `printed`: its message, then each attachment a line, its value below it.
- **printed.js, opened**: its attachments opened by AVRO's own types only, `OWN`, `openedOwn`, as a reader that is no mrepo holds them.
- **printed.js, used**: the `haicc` command prints it; the how-to runner checks a line's expects against it.
- **record.js**: around a request, a record, `mycelium-topic-folder`'s, `requestRecord`; its offset the request's name.
- **record.js, the runtime layer**: its topics, `IDENTITY`, `SERVICE_STATE`, and the identity's record, `identityRecord`.
- **sources.js**: the install's sources, as an mrepo's packages manifest records them: the folders, `sourcesOf`, from a manifest, and the packages they offer, each with its bundle's file, `available`.
- **sources.js, read**: what documents the sources reads them here, `mrepo-base-info`'s `extract`.
- **request.js**: a request as the runtime package's types have it, `types/request.avsc`: made from a line as typed, `asked`, or a form filled in, `filled`.
- **request.js, its fields**: its number none until it is admitted, its parent where it is a subrequest, its form understood from its line, `understood`.
- **request.js, steps**: an entry added to its log, `noted`, its metrics, `measured`, completed with a status and what is said, `returned`.
- **request.js, pure**: each gives a new request.
- **view.js**: a repository's folder: `<work>/mrepos/<name>/`, its git on disk, `.git`, and a layer's files at the path of its URI, `/haicc/inbox` at `<work>/mrepos/<name>/haicc/inbox`.

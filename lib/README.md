# lib/

The parts of mrepo-base-request, a file each, imported by its `index.js`.

| file | |
|---|---|
| `attachment.js` | An answer's attachments between a value and the wrapper it is kept and sent as (`wrapped`, `opened`, `handed`; `needed`, the types a value written asks for that are not held): on `mycelium-value`'s `avro` handler, by the types the mrepo holds; a wrapper handed to action code passed on as it came. |
| `boxes.js` | A repository's boxes, as layers: the `haicc` plane's, `haicc/inbox` and `haicc/outbox`, their names once (the plane, the layers, the topics `/haicc/inbox` and `/haicc/outbox`, the folders), non-atomic (git on disk), streaming: a record a document under its offset, in folders by its digits; the drop method, the one way a record is dropped into an inbox; nothing removed (housekeeping later). |
| `command.js` | A command: a request as it is typed, its parts in order, `<protocol>/<action> <URI> <argument>...`, interpreted into the form the mrepo works with. |
| `flags.js` | A request's flags: what is asked of the way a request is handled, beside what it asks for; the flags there are, `flags/`, read, none named. |
| `follow.js` | The requests followed, as they move: each record arriving in an mrepo's request layers (pending, execute, done), and its children's in view `(<dir>/main/<name>/`, theirs too), printed as it is stored, one compact line a record, its envelope's topic the full path (/boot/request/done, /boot/main/host/request/pending/default). |
| `hooks.js` | Hooks: the commands an mrepo runs on a status transition, one record of the runtime layer's hooks topic (`/runtime/hooks`), the document of its hooks by transition, made from its defining package's `.haicc` files as they are laid (`hooksRecord`); `hookOf` reads the latest. |
| `latest.js` | A topic's latest record, by what reads it: an action's through `exec.xpath` (`latestOf`, refusing a position that is no topic, and a reader that is no execution), a reader called from both by what it is given (`readLatest`: `hookOf`, `manifestOf`), a document topic changed by an action (`updateOf`, `merged` on `latestOf`). |
| `laid.js` | What a package's setup lays, one rule for the deploy's `lay` and `runtime/lay`: runtime config from the defining package only (`isRuntimeConfig`), a laid record at any position stamped by a clock (`laidRecord`), the hook files one record (`laying`). |
| `lines.js` | A script's lines: each split into its words as the shell splits them (`words`, `parse`), sent through the mrepo's own inbox as its own (`send`: its completed form back, its request's offset beside it, to read its record after), its response waited for; run one after the other, the first that fails ending them (`run`). |
| `layer.js` | Records in a layer of the repository (a git branch): one JSON document a record, its name its offset; a streaming layer's in folders by its digits. |
| `record.js` | Around a request, a record (`mycelium-topic-folder`'s), `requestRecord`; its offset the request's name. The runtime layer's topics (`IDENTITY`, `SERVICE_STATE`) and the identity's record (`identityRecord`). |
| `request.js` | A request as the runtime package's types have it (`types/request.avsc`): made from a line as typed (`asked`) or a form filled in (`filled`), its number none until it is admitted, its parent where it is a subrequest, its form understood from its line (`understood`), an entry added to its log (`noted`), its metrics (`measured`), completed with a status and what is said (`returned`). Pure: each gives a new request. |
| `view.js` | A repository's folder: `<work>/mrepos/<name>/`, its git on disk (.git), and a layer's files at the path of its URI (/haicc/inbox at `<work>/mrepos/<name>/haicc/inbox).` |

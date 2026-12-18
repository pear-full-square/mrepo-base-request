# test/check/

The tests of `check.test.js`: URIs, commands, the check of a request, hooks, lines, flags, the log and records.

## Tests

- **a URI in a request**: where its writer stands; inside, an array of segments.
- **a command interpreted**: its parts, the default action, the URI its segments.
- **missing**: what an action's config asks for and the request does not give.
- **matches**: a URI against a config's pattern.
- **offers**: the door's rule for a URI, its layer, its patterns, a target where needed; uriAt, the URI behind its layer.
- **check**: canonical, loaded, offered there.
- **check**: nothing of activation, no gate for now: every protocol loaded can be requested from outside, its states where its action names them.
- **check**: the service's own actions, each in its state.
- **check at the inbox**: not the state (the queue may change it first).
- **hooks**: the hooks topic's latest record, a hook a transition, its lines simple commands; a script's lines, split as the shell splits them.
- **a line sent**: a request, the mrepo's own; its offset given back beside the request returned.
- **a line sent with neither the runtime's calls nor its own**: dropped into the inbox folder, the completed request waited for in the outbox folder; none in time, said.
- **a script's command**: its URI where its lines run, then the lines, one argument.
- **flags**: written after a command's URI, that step's; -- says where what follows starts.
- **the flag unit**: a folder a flag, each listed, its declaration; what holds down a chain; strict: what keeps a command from being run.
- **a command as its writer would type it**: its URI at its layer, its arguments, its flags as written, a word quoted as the shell reads it back.
- **a command sent on**: the flags in force written into its line, those that hold down a chain.
- **the log**: three levels of detail, info without asking; an error and a warning always.
- **a record**: a data container, its value's type in its headers; around a request, requestRecord; a continuation.
- **laid**: one rule, a package's setup as it crosses in: runtime config from the last package only; a laid record at any position stamped by the clock; the hook files one record; the rest as they are.
- **the runtime layer's topics**: the identity; the packages manifest; the runtime's data reads the service state's latest (mycelium-topic-folder's latest).
- **check**: an internal request, the mrepo's own: any layer, an action its config does not name; an action that names its states still by them.

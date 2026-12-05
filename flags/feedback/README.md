# feedback

Feedback on the command it is on, recorded, the command not executed: it becomes `haici/feedback` at the same URI.

`haicc rt service/stop --flags feedback stopping should say why` is
`haici/feedback` at `.`, its arguments the text, then `service/stop`
and the command's own. Nothing of the command is executed; the feedback
is recorded where the command would have run, by the `haici` protocol
(`haiccing/base-package-haici`), a `feedback` entry in its request's
log, read back with `haici/read`.

## Declaration

A `rewrite`, `last` (on the last command of a chain only); a `tail`:
every word after it, to the end of the command, is its text (a `--`
among them too), so it is the last flag written. Written with no text
after it, it is refused. Its protocol `haici`.

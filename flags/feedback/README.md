# feedback

Feedback on the command it is on, recorded, the command not executed: it becomes `haici/feedback` at the same URI.

## Use

- **Example**: `haicc rt service/stop --flags feedback stopping should say why` is `haici/feedback` at `.`, its arguments the text, then `service/stop` and the command's own.
- **Not executed**: nothing of the command is executed.
- **Recorded**: where the command would have run, by the `haici` protocol, `haiccing/base-package-haici`, a `feedback` entry in its request's log, read back with `haici/read`.

## Declaration

- **Declaration**: a `rewrite`, `last`, on the last command of a chain only; its protocol `haici`.
- **A tail**: every word after it, to the end of the command, a `--` among them too, is its text, so it is the last flag written.
- **No text**: written with no text after it, it is refused.

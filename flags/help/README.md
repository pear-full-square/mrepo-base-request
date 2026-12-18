# help

The command it is on answered with help, not executed: it becomes `help/annotate` at the same URI.

## Use

- **Example**: `haicc . boot/deploy rt haiccing/base-package-runtime --flags help` is `help/annotate` at `rt`, its arguments `boot/deploy` and the command's own.
- **The answer**: the command as understood, what it does, whether the door takes it here and now, its arguments against those its action names.
- **Where it stands**: where it stands and what is offered there, the command to run it, where to read more.
- **Not executed**: nothing of the command is executed.
- **Answered**: where the command would have run, by the `help` protocol, `haiccing/base-package-help`.

## Declaration

- **Declaration**: a `rewrite`, `last`, on the last command of a chain only; it takes no value; its protocol `help`.

# log

How much the request's log holds: `info` without the flag, `verbose`, `debug`.

## Use

- **verbose**: `--flags log=verbose` keeps an action's steps.
- **debug**: keeps its internals and the boundary's own steps too.
- **Always**: errors and warnings.

## Declaration

- **Declaration**: a `modifier`, `chain`, a command sent on keeping it until changed; values `info`, `verbose`, `debug`.

# batch

How many records a topic's physical query fetches as a reading goes on; without it, the topic's type's, 50.

## Use

- **Example**: `crud/read 'done/*' --flags layer=request batch=2` reads `request/done` logically, a slice of two records at a time.
- **Not how many are answered**: what a reader takes is its own: the batch is how the data layer fetches, `base-docs-xpath`, "The result".
- **For**: testing a reading across slices with a few records, and tuning.

## Declaration

- **Declaration**: a `modifier`, `chain`, a command sent on keeping it until changed; its value a number of records, 1 to 9999.

# batch

How many records a topic's physical query fetches as a reading goes on; without it, the topic's type's, 50.

`crud/read 'done/*' --flags layer=request batch=2` reads `request/done`
logically, a slice of two records at a time. What a reader takes is its
own: the batch is how the data layer fetches, not how many are answered
(`base-docs-xpath`, "The result"). For testing a reading across slices
with a few records, and for tuning.

## Declaration

A `modifier`, `chain` (a command sent on keeps it until changed); its
value a number of records, 1 to 9999.

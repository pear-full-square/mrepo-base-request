# test/latest/

The tests of `latest.test.js`: a topic's latest record, by what reads it, and a document topic changed.

## Tests

- **latestOf**: an action's read through exec.xpath, the latest taken; none; a tombstone as it is; a latest that is no record refused; no topic refused; no execution refused.
- **readLatest**: by what it is given, an execution through exec.xpath, a repository hardcoded; hookOf and manifestOf on it.
- **updateOf**: a document topic changed by an action, merged on its latest read through exec.xpath; the next record returned, nothing written.

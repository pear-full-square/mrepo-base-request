// batch: how many records a topic's physical query fetches (README.md
// beside it).
export default {
  kind: 'modifier',
  scope: 'chain',
  // a number of records, 1 to 9999
  values: /^[1-9][0-9]{0,3}$/
}

// flags: the flags there are, a folder each (README.md beside each), each
// its declaration by its name. A folder not listed here fails the
// module's test; lib/flags.js reads the declarations and names no flag.
// (container comes back with the container package, when it is brought
// over.)
import log from './log/index.js'
import layer from './layer/index.js'
import physical from './physical/index.js'
import batch from './batch/index.js'
import help from './help/index.js'
import feedback from './feedback/index.js'

export const FLAGS = { log, layer, physical, batch, help, feedback }

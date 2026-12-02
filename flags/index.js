// flags: the flags there are, a folder each (README.md beside each), each
// its declaration by its name. A folder not listed here fails the
// module's test; lib/flags.js reads the declarations and names no flag.
// (feedback and container come back with the haici and container
// packages, when they are brought over.)
import log from './log/index.js'
import layer from './layer/index.js'
import physical from './physical/index.js'
import batch from './batch/index.js'
import help from './help/index.js'

export const FLAGS = { log, layer, physical, batch, help }

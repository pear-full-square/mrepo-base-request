// The install's sources, as an mrepo's packages manifest records them: the
// folders, and the packages they offer, each with its bundle's file. What
// documents the sources reads them here (mrepo-base-info's extract).
import { readFileSync, readdirSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'

// The folders a packages manifest records as its sources (the boot writes
// them, every deploy passes them on), in order (folder:<path>). -> [path...]
export const sourcesOf = manifest => (manifest?.sources ?? []).filter(s => s.startsWith('folder:')).map(s => s.slice('folder:'.length))

// Every package the folders offer: in each, each organisation's folder
// holding a manifest.json, each package of that organisation it names
// whose bundle is there; the first folder that holds a package wins.
// -> [{ pkg, file }], sorted by package
// log: none (reads only)
export function available (folders) {
  const out = new Map()
  for (const folder of folders) {
    if (!existsSync(folder)) continue
    for (const org of readdirSync(folder).sort()) {
      const mf = join(folder, org, 'manifest.json')
      if (!existsSync(mf)) continue
      const packages = JSON.parse(readFileSync(mf, 'utf8')).packages ?? {}
      for (const [pkg, entry] of Object.entries(packages)) {
        const file = join(folder, entry.file)
        if (pkg.split('/')[0] === org && !out.has(pkg) && existsSync(file)) out.set(pkg, file)
      }
    }
  }
  return [...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([pkg, file]) => ({ pkg, file }))
}

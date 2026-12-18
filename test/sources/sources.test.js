// The install's sources, as a packages manifest records them: folders
// written here, each an organisation's manifest and its bundles.
import test from 'brittle'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { sourcesOf, available } from '../../index.js'

// a sources folder: its organisations, each { <package>: bundle there? }
function folder (orgs) {
  const dir = mkdtempSync(join(tmpdir(), 'sources-'))
  for (const [org, pkgs] of Object.entries(orgs)) {
    mkdirSync(join(dir, org), { recursive: true })
    const packages = {}
    for (const [name, there] of Object.entries(pkgs)) {
      packages[`${org}/${name}`] = { file: `${org}/${name}.bundle` }
      if (there) writeFileSync(join(dir, org, `${name}.bundle`), 'b')
    }
    writeFileSync(join(dir, org, 'manifest.json'), JSON.stringify({ packages }))
  }
  return dir
}

test('the install\'s sources: the folders a manifest records; the packages they offer, each its bundle\'s file, the first folder winning', (t) => {
  t.alike(sourcesOf({ sources: ['folder:/a', 'github:x', 'folder:/b'] }), ['/a', '/b'], 'the folders, in order; another kind of source not a folder')
  t.alike(sourcesOf(null), [], 'no manifest: none')
  const one = folder({ haiccing: { 'base-package-a': true, 'base-package-b': false }, splectral: { 'base-component-c': true } })
  const two = folder({ haiccing: { 'base-package-a': true, 'base-package-d': true } })
  try {
    t.alike(available([one, two, '/nowhere']), [
      { pkg: 'haiccing/base-package-a', file: join(one, 'haiccing', 'base-package-a.bundle') },
      { pkg: 'haiccing/base-package-d', file: join(two, 'haiccing', 'base-package-d.bundle') },
      { pkg: 'splectral/base-component-c', file: join(one, 'splectral', 'base-component-c.bundle') }
    ], 'each package once, the first folder\'s; one whose bundle is not there none; a folder not there skipped; sorted')
  } finally { for (const d of [one, two]) rmSync(d, { recursive: true, force: true }) }
})

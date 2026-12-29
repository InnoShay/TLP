// True when `out` really lies outside `root`, after following symlinks.
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const real = (p) => (existsSync(p) ? realpathSync(p) : join(real(dirname(p)), basename(p)));

export function outside(root, out) {
  const rel = relative(real(resolve(root)), real(resolve(out)));
  return rel === '..' || rel.startsWith(`..${sep}`);
}

import fs from 'node:fs';
import path from 'node:path';

const DROP_DIRS = new Set([
  '.vite',
  'lightningcss-linux-x64-musl',
  '@tailwindcss/oxide-linux-x64-musl',
  '@rollup/rollup-linux-x64-musl',
]);

function prune(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = full.replace(/\\/g, '/');
    const isFirebase =
      rel.includes('node_modules/firebase/') || rel.includes('node_modules/@firebase/');

    if (entry.isDirectory()) {
      if (
        DROP_DIRS.has(entry.name) ||
        DROP_DIRS.has(rel.replace(/^node_modules\//, '')) ||
        (isFirebase && entry.name === 'compat')
      ) {
        fs.rmSync(full, { recursive: true, force: true });
      } else {
        prune(full);
      }
    } else if (
      entry.name.endsWith('.map') ||
      (isFirebase &&
        (entry.name.endsWith('.rn.js') ||
          entry.name.includes('-compat.') ||
          entry.name.includes('-cordova.') ||
          entry.name === 'pipelines_extra_lib.txt'))
    ) {
      fs.rmSync(full, { force: true });
    }
  }
}

prune('node_modules');

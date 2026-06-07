import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('.');
const dist = resolve('dist');

if (existsSync(dist)) {
  rmSync(dist, { recursive: true, force: true });
}

mkdirSync(dist, { recursive: true });

for (const item of ['index.html', 'src', 'docs', 'PROMPT.md', 'README.md']) {
  cpSync(resolve(root, item), resolve(dist, item), { recursive: true });
}

console.log('Build completed: dist');
